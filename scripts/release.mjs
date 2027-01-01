// Publishes every package whose version is not on npm yet. Used by .github/workflows/publish.yml.
//   node scripts/release.mjs                      show what would be published
//   node scripts/release.mjs --publish            publish it, then wait until npm serves it
//   node scripts/release.mjs --publish --dry-run  the same through `npm publish --dry-run`
//   node scripts/release.mjs --tag                tag published versions that have no tag yet (needs gh)
import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const REGISTRY = "https://registry.npmjs.org";
const WAIT_MS = 10 * 60_000; // npm can take minutes to serve a version it has accepted
const args = new Set(process.argv.slice(2));
const root = new URL("../", import.meta.url);

const fetchOk = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
};
const published = async ({ name, version }) =>
  (await fetchOk(`${REGISTRY}/${name}/${version}`))?.json() ?? null;

const isNewer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  const i = x.findIndex((part, n) => part !== y[n]);
  return i >= 0 && x[i] > y[i];
};

const packages = readdirSync(new URL("packages/", root)).map((dir) => {
  const read = (file) => readFileSync(new URL(`packages/${dir}/${file}`, root), "utf8");
  const { name, version } = JSON.parse(read("package.json"));
  return { name, version, notes: read("CHANGELOG.md").match(/^## (\S+)/m)?.[1] };
});

const pending = [];
const problems = [];
const lines = [];
for (const pkg of packages) {
  const { name, version, notes } = pkg;
  if (await published(pkg)) {
    lines.push(`- ${name} ${version}: already on npm`);
    continue;
  }
  pending.push(pkg);
  const latest = (await (await fetchOk(`${REGISTRY}/${name}/latest`))?.json())?.version;
  lines.push(`- **${name} ${version}**: to publish (npm has ${latest ?? "nothing"})`);
  if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`${name}: ${version} is not a plain X.Y.Z version`);
  else if (latest && !isNewer(version, latest)) problems.push(`${name}: ${version} is not newer than ${latest}`);
  if (notes !== version) problems.push(`${name}: CHANGELOG.md starts at ${notes}, not ${version}`);
}

console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Packages\n\n${lines.join("\n")}\n`);
}
if (problems.length) {
  console.error(`\n${problems.join("\n")}`);
  process.exit(1);
}

if (args.has("--publish")) {
  const dryRun = args.has("--dry-run");
  for (const { name } of pending) {
    // npm only says why it refused the workflow's identity ("oidc" lines) at the verbose level.
    const command = ["publish", `--workspace=${name}`, "--ignore-scripts", "--loglevel=verbose", ...(dryRun ? ["--dry-run"] : [])];
    console.log(`\nnpm ${command.join(" ")}`);
    // npm is a .cmd file on Windows, which only starts through a shell.
    execFileSync("npm", command, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
  }
  const deadline = Date.now() + WAIT_MS;
  for (const pkg of dryRun ? [] : pending) {
    for (;;) {
      const found = await published(pkg).catch(() => null);
      // The query keeps a cached "not found" from hiding a file that is there.
      const file = found && (await fetchOk(`${found.dist.tarball}?t=${Date.now()}`).catch(() => null));
      await file?.body?.cancel();
      if (file) break;
      if (Date.now() > deadline) {
        throw new Error(`npm accepted ${pkg.name} ${pkg.version} but is not serving it yet. Re-run this job later.`);
      }
      await sleep(10_000);
    }
    console.log(`${pkg.name} ${pkg.version} is live`);
  }
}

if (args.has("--tag")) {
  const git = (...command) => execFileSync("git", command, { cwd: root, encoding: "utf8" });
  const tags = new Set(git("ls-remote", "--tags", "origin").match(/(?<=refs\/tags\/)[^\s^]+/g));
  for (const pkg of packages) {
    const tag = `${pkg.name}@${pkg.version}`;
    if (tags.has(tag)) continue;
    // npm records the commit each version was published from, so a late re-run still tags the right one.
    const sha = (await published(pkg))?.gitHead;
    if (!sha) {
      console.error(`${tag}: not tagged, npm has no commit for it. Tag it by hand.`);
      process.exitCode = 1;
      continue;
    }
    if (!args.has("--dry-run")) {
      execFileSync("gh", ["api", `repos/${process.env.GITHUB_REPOSITORY}/git/refs`, "-f", `ref=refs/tags/${tag}`, "-f", `sha=${sha}`, "--silent"], { stdio: "inherit" });
    }
    console.log(`${tag} -> ${sha}`);
  }
}
