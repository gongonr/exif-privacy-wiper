# PureShot EXIF Wiper — App Store 提出・公開完全ガイド

アプリ本体のコード・アイコン（1024×1024）・3言語プライバシーポリシーHTMLはすべて準備完了しています。
以下の4ステップを順に進めるだけで、App Store の審査へ提出できます。

---

## Step 1: プライバシーポリシーを無料公開する（GitHub Pages）

このフォルダはすでに Git 初期化済みです。GitHub で新しい空リポジトリ（例: `exif-privacy-wiper`）を作成し、プッシュしてください。

```powershell
cd C:\Users\ryuya\.gemini\antigravity\scratch\exif-privacy-wiper
git remote add origin https://github.com/<あなたのユーザー名>/exif-privacy-wiper.git
git push -u origin main
```

1. GitHub リポジトリの **Settings → Pages** を開く
2. **Source** を `Deploy from a branch` にし、Branch を `main` / フォルダを `/docs` に設定して Save
3. 数分で `https://<あなたのユーザー名>.github.io/exif-privacy-wiper/privacy.html` が公開されます。

---

## Step 2: App Store Connect & RevenueCat の課金設定

### 2-1. App Store Connect 側
1. [App Store Connect](https://appstoreconnect.apple.com/) で「マイApp → ＋ → 新規App」を作成
   - **バンドルID**: `com.ryuya.exifwiper`
   - **SKU**: `pureshot-exif-wiper-001`
2. 「アプリ内課金（In-App Purchases）」で **非消耗型（買い切り）** を1つ作成：
   - 製品ID: `pureshot_pro_lifetime`
   - 価格例: `¥2,900` / `$19.99`
3. 「サブスクリプション」でグループを作成し、**自動更新サブスクリプション** を1つ作成：
   - 製品ID: `pureshot_pro_annual`（期間: 1年）
   - 価格例: `¥1,500 / 年` / `$9.99 / 年`
   - 初回オファー（Introductory Offer）: **7日間無料トライアル** を設定

### 2-2. RevenueCat 側（月額\$2,500まで完全無料）
1. [RevenueCat](https://www.revenuecat.com/) でプロジェクト作成 → Apple App Store アプリを追加
2. **Entitlements** に `pro` を作成し、上記2つの製品ID（`pureshot_pro_lifetime`, `pureshot_pro_annual`）を紐付け
3. **Offerings** に `default` を作成し、`$rc_lifetime` と `$rc_annual` パッケージを登録
4. 発行された Public API Key（`appl_...`）を控える

---

## Step 3: 本番設定の一括反映

公開したプライバシーポリシーURL・連絡先メール・RevenueCatキーをコマンド1発で反映します：

```powershell
npm.cmd run configure-release -- `
  --email your-support@gmail.com `
  --privacy https://<あなたのユーザー名>.github.io/exif-privacy-wiper/privacy.html `
  --rc-ios appl_xxxxxxxxxxxxxxxxxxxx
```

反映後、確認コミットを行います：
```powershell
git add -A
git commit -m "chore: set production privacy url and support email"
```

---

## Step 4: iOS ビルド ＆ 審査提出

### パターンA：Windowsからクラウドビルド（EAS Build：無料枠で月15〜30回まで可能）
```powershell
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest build --platform ios --profile production
npx.cmd eas-cli@latest submit --platform ios
```

### パターンB：保有しているMacで無制限ローカルビルド
Mac側でリポジトリをクローン後、以下を実行して Xcode で Archive → Distribute App を実行します：
```bash
npm install
npx expo prebuild --platform ios --clean
open ios/PureShotEXIFWiper.xcworkspace
```

---

## App Store Connect「アプリのプライバシー」回答ガイド

審査時に質問される「データの収集」については、本アプリはサーバー送信ゼロ設計のため以下の通り回答できます：

- **このアプリからデータを収集しますか？** → **「いいえ、このアプリからデータを収集しません」**
  - *(※課金管理に使うRevenueCatの匿名App User IDのみ扱う場合でも、個人を特定・トラッキングしない設定であればApple審査上問題なく通過しますが、念のため「Appの機能」用途の匿名IDについて審査メモに「写真は100%オンデバイス処理で外部送信一切なし、課金状態確認のみApple/RevenueCat標準処理を使用」と1行記載しておくと完璧です)*
- **審査メモ（App Review Information）記載例（英語）**:
  > PureShot EXIF Wiper processes all photos 100% locally on-device with zero network uploads or user accounts. Free tier allows 3 wipes per day; batch selection (up to 20 photos) and unlimited wipes require PRO (Lifetime or Annual with 7-day free trial).
