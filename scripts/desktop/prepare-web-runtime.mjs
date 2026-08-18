import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sourceDirectory = path.join(repoRoot, 'apps/web/.next/standalone');
const outputDirectory = path.join(repoRoot, 'apps/web/.next/standalone-packaged');

if (!fs.existsSync(path.join(sourceDirectory, 'apps/web/server.js'))) {
  console.error(`Next standalone server is missing: ${sourceDirectory}/apps/web/server.js`);
  process.exit(1);
}

fs.rmSync(outputDirectory, { recursive: true, force: true });

function copyResolved(sourcePath, destinationPath, activePaths = new Set()) {
  const stats = fs.lstatSync(sourcePath);
  if (stats.isSymbolicLink()) {
    const resolvedPath = path.resolve(path.dirname(sourcePath), fs.readlinkSync(sourcePath));
    if (activePaths.has(resolvedPath)) {
      throw new Error(`Circular symlink in standalone runtime: ${sourcePath}`);
    }
    copyResolved(resolvedPath, destinationPath, new Set([...activePaths, resolvedPath]));
    return;
  }

  if (stats.isDirectory()) {
    fs.mkdirSync(destinationPath, { recursive: true });
    for (const entry of fs.readdirSync(sourcePath)) {
      copyResolved(path.join(sourcePath, entry), path.join(destinationPath, entry), activePaths);
    }
    return;
  }

  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.copyFileSync(sourcePath, destinationPath);
}

copyResolved(sourceDirectory, outputDirectory, new Set([sourceDirectory]));

// Next's standalone output intentionally omits these browser assets. They are
// required by the rendered HTML (including globals.css), so copy them beside
// the standalone server before electron-builder packages the web runtime.
const staticDirectory = path.join(sourceDirectory, '../static');
if (!fs.existsSync(staticDirectory)) {
  throw new Error(`Next static assets are missing: ${staticDirectory}`);
}
const standaloneAppDirectory = path.join(outputDirectory, 'apps/web');
copyResolved(staticDirectory, path.join(standaloneAppDirectory, '.next/static'), new Set([staticDirectory]));

const publicDirectory = path.join(repoRoot, 'apps/web/public');
if (fs.existsSync(publicDirectory)) {
  copyResolved(publicDirectory, path.join(standaloneAppDirectory, 'public'), new Set([publicDirectory]));
}

// Next's standalone output preserves pnpm's nested layout. Windows Node
// resolution does not walk pnpm's virtual store, so expose each package at
// the conventional root node_modules location as a real directory.
const virtualStore = path.join(outputDirectory, 'node_modules/.pnpm');
const rootNodeModules = path.join(outputDirectory, 'node_modules');
function flattenPackage(sourcePath, packageName) {
  const destinationPath = path.join(rootNodeModules, packageName);
  if (fs.existsSync(destinationPath)) return;
  copyResolved(sourcePath, destinationPath, new Set([sourcePath]));
}

for (const storeEntry of fs.readdirSync(virtualStore, { withFileTypes: true })) {
  if (!storeEntry.isDirectory()) continue;
  const packageModules = path.join(virtualStore, storeEntry.name, 'node_modules');
  if (!fs.existsSync(packageModules)) continue;
  for (const packageEntry of fs.readdirSync(packageModules, { withFileTypes: true })) {
    const packagePath = path.join(packageModules, packageEntry.name);
    if (packageEntry.name.startsWith('@') && packageEntry.isDirectory()) {
      for (const scopedEntry of fs.readdirSync(packagePath, { withFileTypes: true })) {
        flattenPackage(path.join(packagePath, scopedEntry.name), `${packageEntry.name}/${scopedEntry.name}`);
      }
    } else {
      flattenPackage(packagePath, packageEntry.name);
    }
  }
}

const remainingLinks = [];
function findLinks(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) remainingLinks.push(entryPath);
    else if (entry.isDirectory()) findLinks(entryPath);
  }
}
findLinks(outputDirectory);
if (remainingLinks.length > 0) {
  throw new Error(`Packaged web runtime still contains symlinks: ${remainingLinks.slice(0, 5).join(', ')}`);
}

console.log(`Prepared dereferenced Next runtime at ${outputDirectory}`);
