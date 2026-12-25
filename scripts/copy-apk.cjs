const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const apk = path.join(projectRoot, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const outputDir = path.resolve(projectRoot, '..', '..', 'outputs');
const destination = path.join(outputDir, `Descension-Android-${require('../package.json').version}.apk`);

if (!fs.existsSync(apk)) {
  console.error(`APK not found at ${apk}`);
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });
fs.copyFileSync(apk, destination);
console.log(`Android APK written to ${destination}`);
