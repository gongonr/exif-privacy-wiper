#!/usr/bin/env node
/**
 * PureShot EXIF Wiper — Production Release Configurator
 *
 * 公開用のメールアドレス・プライバシーポリシーURL・RevenueCat APIキーを
 * `src/config/app.config.ts`, `docs/privacy.html`, `.env` へ一括反映します。
 *
 * Usage:
 *   npm.cmd run configure-release -- --email you@domain.com --privacy https://you.github.io/exif-privacy-wiper/privacy.html --rc-ios appl_xxxxxxxx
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
const email = args.email;
const privacyUrl = args.privacy;
const rcIosKey = args['rc-ios'];
const rcAndroidKey = args['rc-android'];

if (!email && !privacyUrl && !rcIosKey && !rcAndroidKey) {
  console.log(
    'Usage: npm.cmd run configure-release -- --email <support@yourdomain.com> --privacy <https://...> [--rc-ios appl_xxx] [--rc-android goog_xxx]'
  );
  process.exit(1);
}

const root = process.cwd();

if (email || privacyUrl) {
  const configPath = path.join(root, 'src', 'config', 'app.config.ts');
  let configSrc = fs.readFileSync(configPath, 'utf8');
  if (privacyUrl) {
    configSrc = configSrc.replace(
      /privacyPolicyUrl:\s*'[^']*'/,
      `privacyPolicyUrl: '${privacyUrl}'`
    );
  }
  if (email) {
    configSrc = configSrc.replace(/supportEmail:\s*'[^']*'/, `supportEmail: '${email}'`);

    const htmlPath = path.join(root, 'docs', 'privacy.html');
    if (fs.existsSync(htmlPath)) {
      let htmlSrc = fs.readFileSync(htmlPath, 'utf8');
      htmlSrc = htmlSrc.replaceAll('support@example.com', email);
      fs.writeFileSync(htmlPath, htmlSrc, 'utf8');
    }
  }
  fs.writeFileSync(configPath, configSrc, 'utf8');
}

if (rcIosKey || rcAndroidKey) {
  const envPath = path.join(root, '.env');
  const lines = [];
  if (fs.existsSync(envPath)) {
    const existing = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of existing) {
      if (!line.trim()) continue;
      if (rcIosKey && line.startsWith('EXPO_PUBLIC_RC_IOS_KEY=')) continue;
      if (rcAndroidKey && line.startsWith('EXPO_PUBLIC_RC_ANDROID_KEY=')) continue;
      lines.push(line);
    }
  }
  if (rcIosKey) lines.push(`EXPO_PUBLIC_RC_IOS_KEY=${rcIosKey}`);
  if (rcAndroidKey) lines.push(`EXPO_PUBLIC_RC_ANDROID_KEY=${rcAndroidKey}`);
  fs.writeFileSync(envPath, lines.join('\n') + '\n', 'utf8');
}

console.log('✅ Release configuration updated successfully.');
