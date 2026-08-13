import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const desktopPackagePath = path.join(repoRoot, 'apps/desktop/package.json');
const outputDirectory = path.join(repoRoot, 'apps/desktop/dist-package');

function parseVersion(value) {
  const match = /^([0-9]+)\.([0-9]+)\.([0-9]+)$/.exec(value);
  return match ? match.slice(1).map(Number) : null;
}

function compareVersions(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}

const desktopPackage = JSON.parse(fs.readFileSync(desktopPackagePath, 'utf8'));
const packageVersion = parseVersion(desktopPackage.version) || [1, 0, 0];
let latestVersion = packageVersion;

if (fs.existsSync(outputDirectory)) {
  for (const fileName of fs.readdirSync(outputDirectory)) {
    const match = /^QuantDesktop Setup (\d+\.\d+\.\d+)\.exe$/.exec(fileName);
    const fileVersion = match && parseVersion(match[1]);
    if (fileVersion && compareVersions(fileVersion, latestVersion) > 0) {
      latestVersion = fileVersion;
    }
  }
}

const nextVersion = [latestVersion[0], latestVersion[1], latestVersion[2] + 1];
desktopPackage.version = nextVersion.join('.');
fs.writeFileSync(desktopPackagePath, `${JSON.stringify(desktopPackage, null, 2)}\n`, 'utf8');
console.log(`Desktop version bumped: ${desktopPackage.version}`);
