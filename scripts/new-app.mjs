#!/usr/bin/env node
/**
 * Solo App Factory — App Identity Re-stamping Script
 *
 * 新しい単機能アプリを作る際、テンプレートをコピーした後に以下を実行するだけで
 * app.json と src/config/app.config.ts の識別子・Bundle ID・テーマ色を一括更新します。
 *
 * Usage:
 *   npm run new-app -- --id video-to-mp3 --name "Local Audio Extractor" --bundle com.yourname.videotomp3 --color "#7C3AED"
 */

import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--') && i + 1 < argv.length) {
      out[arg.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const id = args.id;
const name = args.name;
const bundle = args.bundle;
const color = args.color;

if (!id || !name || !bundle) {
  console.log(
    'Usage: npm run new-app -- --id <slug> --name "<App Name>" --bundle <com.domain.app> [--color "#2563EB"]'
  );
  process.exit(1);
}

const root = process.cwd();
const scheme = id.replace(/[^a-z0-9]/gi, '').toLowerCase();

// 1. Update app.json
const appJsonPath = path.join(root, 'app.json');
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
appJson.expo.name = name;
appJson.expo.slug = id;
appJson.expo.scheme = scheme;
appJson.expo.ios = {
  ...(appJson.expo.ios ?? {}),
  bundleIdentifier: bundle,
  infoPlist: {
    ITSAppUsesNonExemptEncryption: false,
  },
};
appJson.expo.android = {
  ...(appJson.expo.android ?? {}),
  package: bundle,
};
fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n', 'utf8');

// 2. Update src/config/app.config.ts
const configPath = path.join(root, 'src', 'config', 'app.config.ts');
let configSource = fs.readFileSync(configPath, 'utf8');
configSource = configSource
  .replace(/appId:\s*'[^']*'/, `appId: '${id}'`)
  .replace(/appName:\s*'[^']*'/, `appName: '${name.replace(/'/g, "\\'")}'`)
  .replace(/iosBundleId:\s*'[^']*'/, `iosBundleId: '${bundle}'`)
  .replace(/androidPackage:\s*'[^']*'/, `androidPackage: '${bundle}'`);

if (color) {
  configSource = configSource.replace(/primary:\s*'#[0-9a-fA-F]{6}'/, `primary: '${color}'`);
}
fs.writeFileSync(configPath, configSource, 'utf8');

console.log(`✅ Stamped new app identity:`);
console.log(`   Name      : ${name}`);
console.log(`   Slug / ID : ${id}`);
console.log(`   Bundle ID : ${bundle}`);
if (color) console.log(`   Color     : ${color}`);
