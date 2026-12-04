# 麻雀手帖

桜の和風デザインの麻雀学習アプリと、4人対戦の超能力麻雀ゲームです。
HTML 1枚（`index.html`）で動き、GitHub Pages にそのまま置けます。

- **説明タブ**：あがり方・役・点数（計算機つき）・何切るクイズ。「入門／玄人」で説明の深さを切り替えられます
- **対局**：東風戦・25,000点持ち。3Dの卓（Three.js）、ねこの腕の打牌モーション、🔰アシスト（最善手の★と理由）
- **超能力麻雀**：能力を持つオリジナルキャラクター21人
- **ルームマッチ**：4文字の部屋番号で別のPC・スマホと対戦（Firebase を設定した場合）

## フォルダ構成

```
index.html          … 公開するページ本体（src から生成したもの）
firebase-config.js  … ルームマッチ用の設定（空のままでも動きます）
firestore.rules     … Firestore のセキュリティルール
src/                … ソース（engine.js がゲームの中身、app.js が画面）
tests/              … エンジンのテスト・CPU自動対戦・コントラスト確認
```

## 1. GitHub Pages で公開する

1. このフォルダの中身をリポジトリに push します。
2. GitHub のリポジトリ → **Settings → Pages** を開きます。
3. **Source** を「Deploy from a branch」、**Branch** を `main` ／ `/(root)` にして **Save**。
4. 数分後に表示される URL（`https://ユーザー名.github.io/リポジトリ名/`）を開けば遊べます。

ここまでで、説明タブ・ひとり練習・3Dの対局はすべて動きます。

## 2. ルームマッチ（別のPCとの対戦）を使う

ルームマッチには、対局データを共有する場所として Firebase（無料枠で十分）を使います。

1. [Firebase コンソール](https://console.firebase.google.com/) でプロジェクトを作成します。
2. **Authentication → Sign-in method** で「**匿名**」を有効にします。
3. **Firestore Database** を作成します（本番モード、場所は `asia-northeast1` など）。
4. Firestore の **ルール** タブに `firestore.rules` の中身を貼り付けて公開します。
5. **プロジェクトの設定 → マイアプリ → ウェブアプリを追加** し、表示された `firebaseConfig` の値を `firebase-config.js` に書きます。

   ```js
   window.MJ_FIREBASE_CONFIG = {
     apiKey: "...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     appId: "...",
   };
   ```

6. **Authentication → 設定 → 承認済みドメイン** に `ユーザー名.github.io` を追加します。
7. push し直して、ページを開きます。対局タブの「ルームマッチ」から部屋を作れます。

> `apiKey` などの Firebase の設定値は、ブラウザに渡る前提の公開情報です。データの保護はセキュリティルール（`firestore.rules`）で行います。

### 遊び方

1. 対局タブの一番上で **対局ネーム** を入力します。
2. 1人が「部屋を作る」を押し、表示された **4文字の部屋番号** を相手に伝えます。
3. 相手は同じページを開き、部屋番号を入れて「入る」を押します。
4. そろったら、作った人（ホスト）が「対局開始」を押します。空いている席は CPU が入ります。
5. ホストが抜けても、残った人が自動で進行を引き継ぎます。

## 3. ソースを直したとき

`src/` のファイルを編集したら、`index.html` を作り直します（Python 3 が必要）。

```bash
cd src
python3 build.py        # ../index.html を生成
```

テスト（Node.js が必要）：

```bash
node tests/test.js       # 役・点数・符・フリテン・ファズ
node tests/sim.js 150    # CPU同士の自動対戦（牌の枚数と点数の整合性を毎手チェック）
node tests/contrast.js   # 配色のコントラスト（WCAG AA）
```

## 注意

- ルームマッチの対局データ（部屋・盤面・操作）は Firebase の Firestore に保存されます。不要になった部屋は Firebase コンソールから削除できます。
- 公開する前に、使いたいライセンス（MIT など）を `LICENSE` として追加してください（このリポジトリにはまだライセンスがありません）。
- 3D表示には Three.js（cdnjs）、フォントには Google Fonts を読み込みます。WebGL が使えない環境では、自動でCSSの疑似3D表示に切り替わります。
