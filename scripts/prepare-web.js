const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'www');

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

const staticItems = ['css', 'js', 'assets', 'manifest.json', 'sw.js'];
for (const item of staticItems) {
  const srcPath = path.join(rootDir, item);
  if (fs.existsSync(srcPath)) {
    copyRecursive(srcPath, path.join(outDir, item));
  }
}

for (const file of fs.readdirSync(rootDir)) {
  if (file.endsWith('.html')) {
    fs.copyFileSync(path.join(rootDir, file), path.join(outDir, file));
  }
}

console.log('Prepared www/ bundle for Capacitor.');
