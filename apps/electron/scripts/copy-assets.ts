/**
 * Cross-platform asset copy script.
 *
 * Copies the resources/ directory to dist/resources/.
 * All bundled assets (docs, themes, permissions, tool-icons) now live in resources/
 * which electron-builder handles natively via directories.buildResources.
 *
 * At Electron startup, setBundledAssetsRoot(__dirname) is called, and then
 * getBundledAssetsDir('docs') resolves to <__dirname>/resources/docs/, etc.
 *
 * Run: bun scripts/copy-assets.ts
 */

import { cpSync, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync } from 'fs';
import { join } from 'path';

// Copy all resources (icons, themes, docs, permissions, tool-icons, etc.)
cpSync('resources', 'dist/resources', { recursive: true });

console.log('✓ Copied resources/ → dist/resources/');

function copyBuiltServer(packageName: string): boolean {
  const src = join('..', '..', 'packages', packageName, 'dist', 'index.js');
  const destDir = join('dist', 'resources', packageName);
  const dest = join(destDir, 'index.js');

  if (!existsSync(src)) {
    console.log(`⚠ ${packageName} build output missing; skipping resource copy`);
    return false;
  }

  mkdirSync(destDir, { recursive: true });
  copyFileSync(src, dest);
  console.log(`✓ Copied ${packageName}/index.js → dist/resources/`);
  return true;
}

copyBuiltServer('session-mcp-server');

if (copyBuiltServer('pi-agent-server')) {
  const koffiSource = join('..', '..', 'node_modules', 'koffi');
  const koffiDest = join('dist', 'resources', 'pi-agent-server', 'node_modules', 'koffi');

  if (existsSync(koffiSource)) {
    mkdirSync(koffiDest, { recursive: true });
    for (const entry of ['package.json', 'index.js', 'indirect.js', 'index.d.ts', 'lib']) {
      const src = join(koffiSource, entry);
      if (existsSync(src)) {
        cpSync(src, join(koffiDest, entry), { recursive: true });
      }
    }

    const platform = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
    const nativeDir = `${platform}_${arch}`;
    const nativeSrc = join(koffiSource, 'build', 'koffi', nativeDir);
    const nativeDest = join(koffiDest, 'build', 'koffi', nativeDir);

    if (existsSync(nativeSrc)) {
      mkdirSync(nativeDest, { recursive: true });
      cpSync(nativeSrc, nativeDest, { recursive: true });
      const nativeFile = readdirSync(nativeSrc)[0];
      const size = nativeFile ? lstatSync(join(nativeSrc, nativeFile)).size : 0;
      console.log(`✓ Copied koffi/${nativeDir} for pi-agent-server (${(size / 1024 / 1024).toFixed(1)} MB)`);
    } else {
      cpSync(join(koffiSource, 'build'), join(koffiDest, 'build'), { recursive: true });
      console.log('⚠ Target koffi native binary missing; copied all koffi builds');
    }
  } else {
    console.log('⚠ koffi not found in node_modules; Pi SDK sessions may not work');
  }
}

// Copy PowerShell parser script (for Windows command validation in Explore mode)
// Source: packages/shared/src/agent/powershell-parser.ps1
// Destination: dist/resources/powershell-parser.ps1
const psParserSrc = join('..', '..', 'packages', 'shared', 'src', 'agent', 'powershell-parser.ps1');
const psParserDest = join('dist', 'resources', 'powershell-parser.ps1');
try {
  copyFileSync(psParserSrc, psParserDest);
  console.log('✓ Copied powershell-parser.ps1 → dist/resources/');
} catch (err) {
  // Only warn - PowerShell validation is optional on non-Windows platforms
  console.log('⚠ powershell-parser.ps1 copy skipped (not critical on non-Windows)');
}
