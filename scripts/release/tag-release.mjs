#!/usr/bin/env node
// Cuts the release tag that `.github/workflows/build-release.yml` listens to.
// Pushing `v<version>` is what starts the build, so this script only checks the
// repo is in a state worth releasing and pushes the tag.
//
//   npm run release:tag            # tag the current app.json version and push it
//   npm run release:tag -- --dry-run
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');

function git(...argv) {
  return execFileSync('git', argv, { encoding: 'utf8' }).trim();
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const app = JSON.parse(readFileSync('app.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = app.expo.version;

if (!/^\d+\.\d+\.\d+$/.test(version))
  fail(`app.json version is not x.y.z: ${version}`);
if (pkg.version !== version) {
  fail(`version mismatch: app.json=${version} package.json=${pkg.version}`);
}

const dirty = git('status', '--porcelain');
if (dirty)
  fail(
    `the working tree has uncommitted changes:\n${dirty}\nCommit them before tagging.`
  );

const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
if (!['main', 'master'].includes(branch)) {
  fail(`releases are cut from main, not ${branch}.`);
}

const tag = `v${version}`;
if (git('tag', '--list', tag))
  fail(`tag ${tag} already exists. Run npm run version:bump first.`);

const remoteTag = git('ls-remote', '--tags', 'origin', tag);
if (remoteTag)
  fail(`tag ${tag} already exists on origin. Run npm run version:bump first.`);

if (dryRun) {
  console.log(
    `would tag ${tag} on ${git('rev-parse', '--short', 'HEAD')} and push it`
  );
  process.exit(0);
}

git('tag', '-a', tag, '-m', `PinolRent ${tag}`);
git('push', 'origin', tag);
console.log(
  `pushed ${tag}: the production apk build is running on GitHub Actions.`
);
console.log(
  'Watch it with: gh run watch $(gh run list --workflow build-release.yml --limit 1 --json databaseId -q ".[0].databaseId")'
);
