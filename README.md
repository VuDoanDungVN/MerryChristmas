<div align="center">

<img src="docs/banner.svg" alt="Noel Wish Wall — メリークリスマス ＆ 新年あけましておめでとうございます 2027" width="100%">

# 🎄 Noel Wish Wall 🎆

### ✨ メリークリスマス ＆ あけましておめでとうございます 2027 ✨

**QRコードを読み取って、みんなの願いを大きなスクリーンに飾ろう。**

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firestore-realtime-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)

🎅 **[公開中のデモを見る](https://merry-christmas.vudungit92.workers.dev)** 🎅

</div>

<img src="docs/divider.svg" alt="" width="100%">

## 🎁 目次

| | |
| --- | --- |
| 🎄 [このアプリについて](#-このアプリについて) | 🔔 [主な機能](#-主な機能) |
| 🛠️ [技術スタック](#️-技術スタック) | 💻 [ローカルで動かす](#-ローカルで動かす) |
| 🔥 [Firebase の設定](#-firebase-の設定) | ☁️ [デプロイ](#️-デプロイ) |
| 📁 [ディレクトリ構成](#-ディレクトリ構成) | ⚠️ [注意事項](#️-注意事項) |

<img src="docs/divider.svg" alt="" width="100%">

## 🎄 このアプリについて

クリスマス（そして新年）のイベント向けウェブアプリです。参加者は大きなスクリーンに映る **QRコード** をスマホで読み取り、**ランダムで届いたアイコン** にお絵かきを加え、メッセージを添えて送信します。送られたメッセージは、漂うステッカーの真ん中に **プレゼントボックスから飛び出す演出** で登場します。

<table>
<tr>
<td align="center" width="62%">
<img src="docs/screen-main.jpg" alt="メイン画面" width="100%"><br>
<sub>🖥️ <b>メイン画面</b>（<code>/</code>）— 物理演算で弾むステッカーと、ロゴ付きのクリスマスQR</sub>
</td>
<td align="center" width="38%">
<img src="docs/screen-submit.jpg" alt="投稿画面" width="100%"><br>
<sub>📱 <b>投稿画面</b>（<code>/?mode=submit</code>）— ランダムで届いたアイコンに光の輪</sub>
</td>
</tr>
</table>

### 🗺️ 画面とURL

| URL | 対象 | 内容 |
| --- | --- | --- |
| `/` | 🖥️ 会場の大型スクリーン | ステッカー、メッセージ、QRコード、ランキング、BGM |
| `/?mode=submit` | 📱 参加者（QRコードのリンク先） | メッセージ投稿フォームだけ |
| `/?mode=vote` | 📱 参加者 | 投稿一覧（20件ずつ）と投票 |
| `/?mode=admin` | 🧑‍💼 運営 | メッセージ・アイコン・設定・BGMの管理 |

ログインや承認のステップはありません。投稿したメッセージはすぐに表示されます。データは Firestore に保存され、リアルタイムで反映されます。

<img src="docs/divider.svg" alt="" width="100%">

## 🔔 主な機能

### 🖥️ メイン画面（`/`）

- 🌲 **クリスマスの背景**：イルミネーション、もみの森、降りしきる雪。どの画面サイズにも対応します。
- ⚽ **物理演算**：ステッカーは画面の端、QRコード（ロゴ込み）、ほかのステッカーにぶつかって弾みます。
- 🎁 **新しいメッセージの登場演出**：ギフトボックスが拡大して弾み、ふたが開いて光があふれ、ユーザーのステッカーとメッセージが現れます（約5秒表示）。まわりのアイコンは左右に押し広げられます。複数同時に届いた場合は順番待ちになります。
- 🖼️ **メッセージフレーム**：投稿者が選んだ11種類のフレームごとに、光の点滅などのテーマ演出が付きます。改行も入力どおりに表示されます。
- ✨ **きらめき**：表示中のアイコンのまわりに星がまたたき、アイコンはゆっくり揺れます。
- 🔀 **ランダム表示**：メッセージを5秒ずつ、間隔10秒でランダムに紹介します（連続の重複なし、ピン留めは出やすい）。ステッカーをクリックするとそのメッセージを表示します。
- 🏆 **ランキング**：左側のドロワーに、❤ の多い **Top 10**（古い・新しいに関係なく全メッセージが対象）を表示します。閉じた状態が40秒続くと、20秒間だけ横にスライドして開きます。中には投票ページへのQRコードもあります。
- 📲 **クリスマス仕様のQRコード**：キャンディケーン風の枠、イルミネーション、ヒイラギ、リボンのバナーで飾り、**会社ロゴ**を上に載せています（読み取りには影響しません）。
- ⏰ **クリスマスカウントダウン**：12/25 0:00 に花火・雪・「メリークリスマス!」とJingle Bellsで祝います（`?countdown=20` でテスト可能）。
- 🎨 **カラーテーマ ×4 / メッセージカードのスタイル ×3**：管理画面から切り替えます（`?theme=<id>` `?cardStyle=<id>` でプレビュー）。
- 🔊 **BGM**：管理者がアップロードした曲（Cloudflare R2 に保存）を、どの端末でも順番に再生し、最後まで行ったら最初に戻ります。
- ⌨️ **操作**：画面隅のボタンまたはキーボード。

  | 操作 | キー |
  | --- | --- |
  | アイコンの拡大 / 縮小（50%–200%） | `+` / `-` |
  | 速く / 遅く（20%–400%） | `]` / `[` |

### 📱 投稿画面（`/?mode=submit`）

1. 🎲 **ランダムでアイコンを受け取る**：アイコンは自分では選べません。**ランダム** ボタンを押すと、アイコンが速く→ゆっくり回転して、最後に1つに決まります（同じアイコンばかりになるのを防ぐため）。決まったアイコンの後ろには光の輪が広がります。
2. 🖌️ **ブラシ**：決まったアイコンに直接お絵かき（8色＋自由色、3種類の太さ、元に戻す／全消し）。描かなくても送れます。
3. ✍️ **お名前とメッセージ**：改行もそのまま表示されます。
4. 🖼️ **メッセージのフレーム**：11種類（雪・キャンディ・星・ヒイラギ・ゴールド・イルミ・リボン・リース・クッキー・ベル・オーロラ）。初期値は **雪** です。
5. 🎆 **登場の演出**：ズーム / 空から / 花火。
6. 🎉 **送信後**：紙吹雪、思い出の画像（1080×1350）の保存・共有、そして **「メッセージに投票しますか？」** のポップアップ。「はい」で投票ページへ移動します。

> 📷 **自撮り機能（自撮りで作る）**：写真の送信は **初期状態ではオフ** です。管理画面の「写真の送信を許可（自撮り）」をオンにすると、投稿画面にタブが現れます。カメラの楕円ガイドで撮影（または写真を選択）し、24種類の衣装（SVG・ステッカー合成・衣装なし）から選べます。カメラには HTTPS（または localhost）が必要です。

### 🗳️ 投票ページ（`/?mode=vote`）

- 投稿者名の **前方一致検索**、**20件ずつ** のページ送信。余計なAPI呼び出しをしないよう、ページごとにキャッシュしています。
- ❤ 投票は **1メッセージにつき1人（1ブラウザ）1票**（投票できるメッセージ数は無制限）。一度した投票は取り消せません。投票時に Firebase の匿名認証が自動で行われ（ログイン画面は出ません）、投票は `wishes/{id}/votes/{uid}` として保存され、サーバー側（Firestore ルール）で重複を拒否します。**事前に Firebase Console の「Authentication → Sign-in method」で「匿名」を有効にしてください。**
- 端末の識別はブラウザの localStorage で行うため、運営向けの厳密な不正対策ではなく、イベント用の目安です。

### 🧑‍💼 管理画面（`/?mode=admin`）— ログイン必須

- **メールアドレス＋パスワード**（Firebase Authentication）でログインします。新規登録画面はなく、アカウントは Firebase Console で管理者が作成します。
- 権限は Firestore の `users/{uid}` ドキュメントの `role` で決めます。

  | role | できること |
  | --- | --- |
  | `admin`（最上位） | すべて：メッセージ管理、アイコン管理、画面のカスタマイズ（設定・BGM）、QRコード |
  | `manager` | メッセージ管理とQRコードのみ（アイコン・設定は不可） |
  | なし／未ログイン | 管理画面に入れません（⚙ ボタンも表示されません） |


- メッセージの確認・ピン留め・削除、運営からのクイック投稿。
- カスタムアイコン（SVG / 画像）の追加と、標準ステッカーのオン・オフ。
- 表示設定：タイトル、カラーテーマ、メッセージカードのスタイル、雪の量、動きの速さ、QRコードの表示、**写真の送信（初期値オフ）**。
- QRコードのポスター印刷、BGMのアップロード（mp3 / m4a / wav / ogg / flac、1ファイル60MBまで）と並べ替え・削除。

<img src="docs/divider.svg" alt="" width="100%">

## 🛠️ 技術スタック

React 19 ・ TypeScript ・ Vite 8 ・ Tailwind CSS 4 ・ Firebase Firestore（Authentication は未使用） ・ `motion` ・ `qrcode.react` ・ `lucide-react`

## 💻 ローカルで動かす

Node.js 20 以上が必要です。

```bash
npm install --legacy-peer-deps
npm run dev
```

> Vite 8 と esbuild の peer dependency が競合するため `--legacy-peer-deps` が必要です。`http://localhost:3000` を開いてください。

### 📲 スマホからQRコードを試すとき

スマホは `localhost` を開けないため、`.env.local` にPCのLAN内アドレスを書きます。

```env
VITE_PUBLIC_URL="http://192.168.x.x:3000"
```

スマホを同じWi-Fiにつなぎ、ファイアウォールでそのポートを許可してください。空のままなら、開いているページのアドレスがQRコードになります。`.env.local` は git に含まれません。

## 🔥 Firebase の設定

設定は [firebase-applet-config.json](firebase-applet-config.json) にあります（プロジェクトID・データベースID・Web用キー。Web用キーは秘密情報ではなく、安全性はルールで守ります）。自分のプロジェクトを使うときは、この値を差し替えてください。

セキュリティルールは [firestore.rules](firestore.rules) です。**変更するたびに** Firebase Console の「Firestore Database → ルール」に貼り付けて **公開** してください。`firestoreDatabaseId` で指定したデータベースを選ぶことに注意してください（`(default)` ではありません）。

| 状況 | 起こること |
| --- | --- |
| ルール未公開 | 投稿が `Missing or insufficient permissions` で失敗 |
| 古いルール | フレーム・演出・❤ が保存されない（投稿自体は通常のステッカーで送られる） |
| `allowPhotoUpload` が未反映 | 管理画面の設定が保存できない |
| `users` / ログイン用ルールが未反映 | 管理画面にログインしても権限が読めず入れない |

コレクション：`music`（BGMの一覧）／ `wishes`（メッセージ）／ `icons`（カスタムアイコン）／ `settings/main`（イベント設定）／ `users`（ログインユーザーの権限。Console で手動作成）

## ☁️ デプロイ

### Cloudflare Workers（設定済み）

```bash
npx wrangler login   # 初回のみ
npm run deploy
```

[scripts/deploy.mjs](scripts/deploy.mjs) が Vite のビルドと `wrangler deploy`（[wrangler.jsonc](wrangler.jsonc)）を実行します。ビルド時は `VITE_PUBLIC_URL` を空にし、QRコードが本番のアドレスを指すようにします。

### AWS Amplify Hosting（GitHub 連携）

静的なSPAなので、Amplify Hosting だけで動きます。

1. リポジトリのルートの [amplify.yml](amplify.yml) を使います（Vite 8 のため Node 22 を指定しています）。内容：

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - nvm install 22
           - nvm use 22
           - npm ci --legacy-peer-deps
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: dist
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```

2. Amplify コンソールで **新しいアプリ → GitHub** を選び、このリポジトリの `main` ブランチを接続します（組織のリポジトリは、組織オーナーによる GitHub App の承認が必要です）。
3. 「リライトとリダイレクト」に、SPA用のルール（`</^[^.]+$|\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webp|mp3)$)([^.]+$)/>` → `/index.html`、種類は **200 (リライト)**）を追加します。
4. 環境変数は不要です（`VITE_PUBLIC_URL` は空のまま）。独自ドメインを付けるとHTTPSが有効になり、カメラ機能も使えます。

## 📁 ディレクトリ構成

```
docs/              README用のバナー・区切り線・スクリーンショット
public/stickers/   標準ステッカー21種（透過webp）
public/stage/      イルミネーション、森、雪、会社ロゴ
src/components/    PublicStage（メイン画面）, MobileSubmitView（投稿）, VoteView（投票）,
                   RankingPanel, ChristmasQr, GiftBurst, FrameFx, AdminDashboard ほか
src/hooks/         useEventData / useWishPages（Firestoreの読み書き・ページ送り）
src/lib/           ステッカー、衣装、テーマ、フレーム、投票、QRアドレス
scripts/           deploy.mjs
firestore.rules    Firestore セキュリティルール
```

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー（ポート3000） |
| `npm run build` | `dist` にビルド |
| `npm run lint` | TypeScript の型チェック |
| `npm run deploy` | ビルドして Cloudflare にデプロイ |

## ⚠️ 注意事項

- 🔐 **管理画面にはログインが必要です。** メイン画面（`/`）・投稿画面・投票ページはログイン不要ですが、⚙ 設定ボタンはログイン済みで権限のあるユーザーにだけ表示されます。メッセージの削除・設定変更などの書き込みは Firestore ルールで権限（`admin` / `manager`）のあるアカウントに限定しています。投票の「1メッセージ1票」は匿名の Firebase ID ごとにサーバー側で制限していますが、ブラウザのデータ削除やシークレットウィンドウで別IDになれるため、完全な不正対策ではありません（厳密に防ぐ場合は App Check や Worker での制限が必要です）。
- 🎵 **BGMはクラウド共有です。** 曲の一覧は Firestore（`music`、書き込みは admin のみ）、音声ファイルは Cloudflare R2（バケット `merry-christmas-music`）に保存され、[worker/index.js](worker/index.js) の `/api/music/:id` から配信します（アップロード・削除は admin のログインが必要）。Amplify など別のサイトで動かす場合は、環境変数 `VITE_MUSIC_API_URL` に Cloudflare のアドレスを設定してください。自動再生はブラウザに止められることがあり、初回は画面をタップするかキーを押す必要があります。
- 🧮 **メッセージ数に上限はありません。** 最新の600件は弾むステッカーとして、それより古いものは背景に1枚のキャンバスとして描画し、数が増えるほどアイコンは自動で小さくなります。管理画面のメッセージ一覧は20件ずつのページ送り（サーバー側）なので、全件を読み込みません。
- 🧪 [firestore.rules.test.ts](firestore.rules.test.ts) は旧ルール向けのままで、更新していません。

<img src="docs/divider.svg" alt="" width="100%">

<div align="center">

🎅 **Merry Christmas & Happy New Year 2027!** 🎆

<sub>みなさまにとって、素敵な聖夜と、すばらしい新年になりますように。</sub>

</div>

## Merry Christmas / Happy New Year (one app, two Firebase projects)

The app contains both events. Which one every screen shows is chosen by an admin at **`/?mode=event`**
(also linked from both admin dashboards).

- Code: `src/apps/christmas` and `src/apps/newyear`; `src/shell` reads the choice and loads the right one.
- The choice is stored in the **Christmas** Firebase project: `meta/event` = `{ active: 'christmas' | 'newyear' }`
  (public read, admin-only write — see `firestore.rules`). Every open screen watches it, fades out and reloads
  into the other event within a few seconds.
- Each event keeps its own Firebase project, data, admin accounts and rules:
  - Christmas: `firebase-applet-config.json`, `firestore.rules`
  - Happy New Year: `firebase-applet-config.newyear.json`, `firestore.newyear.rules`
- Music (Cloudflare R2): Christmas at `/api/music/:id`, New Year at `/api/ny-music/:id` (same bucket, prefix `music-ny/`).
  `wrangler.jsonc` vars `FIREBASE_PROJECT_ID_NY` / `FIRESTORE_DATABASE_ID_NY` tell the Worker whose admins may upload.
- Preview or set up the other event without changing the live one: add `?event=newyear` (or `christmas`) to the URL.
