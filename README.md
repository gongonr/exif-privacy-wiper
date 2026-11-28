# PureShot EXIF Wiper (App #1 from Solo App Factory)

写真に埋め込まれた **GPS位置情報・撮影端末・撮影日時などのEXIFメタデータを100%オンデバイス（外部通信ゼロ）で検査・完全消去・軽量化** する単機能ユーティリティアプリです。

## 搭載機能とマネタイズ構造

- **オンデバイスEXIFリスク診断 (`src/features/tool/exif-analyzer.ts`)**
  - GPS座標が含まれている場合は赤色警告バッジで座標・機種・日時を可視化
- **完全EXIF除去 ＆ 3段階リサイズ圧縮 (`src/features/tool/exif-wiper-engine.ts`)**
  - ①元の解像度を維持 / ②SNS・ブログ最適（長辺1920px） / ③フリマ高速出品（長辺1280px）
- **2段階のPRO課金フック**
  1. 無料プランは **1日3枚まで** 無料消去（4枚目以降は自動でペイウォール表示）
  2. **「複数枚まとめて一括選択（最大20枚バッチ消去）」** はPRO限定（フリマ出品者への最強の課金ポイント）
- **多言語対応**: 日本語・英語・スペイン語（端末設定連動＋設定画面で切替可能）

## 動作確認コマンド

```powershell
# PowerShell実行ポリシー未設定の場合は初回のみ実行:
# Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

# Windowsブラウザ上で今すぐプレビュー（GPS付きデモ写真ボタンで全フロー検証可能）
npm.cmd run web

# スマホ実機（Expo Go）で確認
npm.cmd start

# 型チェック & Lint
npm.cmd run typecheck
npm.cmd run lint
```

## App Store Connect 登録用 ASOメタデータ案（コピペ用）

### 日本語（ja）
- **アプリ名（30文字以内）**: `PureShot - 写真の位置情報・EXIF一括消去`
- **サブタイトル（30文字以内）**: `フリマ出品やSNS投稿前の自宅バレ防止＆画像リサイズ`
- **キーワード（100文字以内・カンマ区切り）**: `EXIF削除,位置情報消去,GPS削除,メタデータ,写真加工,圧縮,リサイズ,一括,メルカリ,プライバシー,オフライン,カメラ,個人情報`

### 英語（en-US）
- **Name**: `PureShot: Photo EXIF & GPS Wipe`
- **Subtitle**: `Offline Metadata Remover & Resize`
- **Keywords**: `exif,metadata,remover,gps,location,wiper,photo,privacy,strip,cleaner,batch,resize,compress,offline`

## 本番リリース手順（iOS）

1. RevenueCat で `pureshot_pro_lifetime`（買い切り）と `pureshot_pro_annual`（7日間無料トライアル付年額）を登録し、Entitlement ID を `pro` に設定。
2. `.env` に `EXPO_PUBLIC_RC_IOS_KEY=appl_xxxxxxxx` を記載し、`src/config/app.config.ts` の `privacyPolicyUrl` と `supportEmail` を実URLへ更新。
3. クラウド（EAS）または保有Macでビルド＆提出：
   ```powershell
   npx.cmd eas-cli@latest build --platform ios --profile production
   npx.cmd eas-cli@latest submit --platform ios
   ```
