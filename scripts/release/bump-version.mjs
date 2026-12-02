#!/usr/bin/env node
// Release version bump. appVersionSource is "local" in eas.json, so app.json is
// the only place the stores read the version and the build numbers from, and the
// stores reject a repeated one. This keeps app.json and package.json in sync.
//
//   npm run version:bump 1.1.0        # new version, both counters +1
//   npm run version:bump patch        # patch bump (also minor / major)
//   npm run version:bump 1.1.0 --no-bump-counters   # only the version string
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const appPath = path.join(root, 'app.json');
const pkgPath = path.join(root, 'package.json');

const args = process.argv.slice(2);
const bumpCounters = !args.includes('--no-bump-counters');
const target = args.find((a) => !a.startsWith('--'));

if (!target) {
  console.error('usage: npm run version:bump <x.y.z | patch | minor | major>');
  process.exit(1);
}

const app = JSON.parse(readFileSync(appPath, 'utf8'));
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const current = app.expo.version;

if (!/^\d+\.\d+\.\d+$/.test(current)) {
  console.error(`app.json version is not x.y.z: ${current}`);
  process.exit(1);
}

function nextVersion(version, spec) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (spec === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (spec === 'minor') return `${major}.${minor + 1}.0`;
  if (spec === 'major') return `${major + 1}.0.0`;
  if (/^\d+\.\d+\.\d+$/.test(spec)) return spec;
  console.error(`invalid version or bump: ${spec}`);
  process.exit(1);
}

const version = nextVersion(current, target);
if (version === current) {
  console.error(`version is already ${version}`);
  process.exit(1);
}

const androidBefore = app.expo.android?.versionCode;
const iosBefore = app.expo.ios?.buildNumber;
const androidCode = bumpCounters ? androidBefore + 1 : androidBefore;
const iosBuild = bumpCounters
  ? String(Number(iosBefore) + 1)
  : String(iosBefore);

app.expo.version = version;
app.expo.android.versionCode = androidCode;
app.expo.ios.buildNumber = iosBuild;
pkg.version = version;

const write = (file, value) =>
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
write(appPath, app);
write(pkgPath, pkg);

console.log(`${current} -> ${version}`);
console.log(`android.versionCode ${androidBefore} -> ${androidCode}`);
console.log(`ios.buildNumber ${iosBefore} -> ${iosBuild}`);
