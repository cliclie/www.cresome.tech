# www.cresome.tech

リポジトリ名変更(2026-08-24) : cresome.tech-HP -> www.cresome.tech

クリサム株式会社（Cresome Technical Works）のコーポレートサイト。
GitHub Pages（[https://www.cresome.tech](https://www.cresome.tech)、CNAME: `www.cresome.tech`）で公開しています。

## 技術スタック

- Vite 8（Rolldown ビルド）+ React（SPA）
- Tailwind CSS 4（`@tailwindcss/vite` プラグイン）
- フォント: ZEN丸ゴシック（Google Fonts）

## 使い方

```bash
npm install        # 依存関係をインストール
npm run dev        # 開発サーバーを起動
npm run build      # 本番ビルド（dist/ に出力）
npm run preview    # ビルド結果をプレビュー
npm run bench:fetch # 記事のベンチマークデータを各環境設定リポジトリから再取得（src/data/articles/llm-bench.json）
npm run audit      # 依存関係の脆弱性監査（High 以上で非ゼロ終了）
npm run approve:scripts  # puppeteer 更新後に postinstall（Chromium 取得）を承認
```

依存監査の恒久化:

- ルート（npm）: `npm run audit`。GitHub Dependabot も `.github/dependabot.yml` で有効
  （`/`、`/map`、`/map/viewer` の 3 エコシステムを毎週月曜 10:00 JST にチェック）。
- `map/`（Python）: `map\scripts\audit_deps.bat`（初回は `python -m pip install pip-audit` が必要）。
- `package.json` の `allowScripts` は **semver レンジ不可**（npm が `^` `~` `>=` を拒否し、
  完全一致バージョンを `||` で連結する形式のみ）。puppeteer を更新したら
  `npm run approve:scripts` を実行しないと、Chromium 取得の postinstall が黙ってスキップされます。

## デプロイ（GitHub Pages）

**main ブランチはソース専用**として扱い、公開ファイルだけを **`publish` ブランチ**
に置き、それを GitHub Pages から配信しています
（リポジトリ設定: Pages → Source: Deploy from branch → **publish / /**）。

この構成により、https://www.cresome.tech/ から README.md・ソースコード等を
直接参照することはできません。

```bash
npm run deploy     # build → 公開ファイル（index.html + assets/ + CNAME）を publish ブランチへ更新・push
```

`npm run deploy` の内部処理（`scripts/deploy.mjs`）:
1. `npm run build` で `dist/` を生成
2. `publish` ブランチの git worktree（リポジトリ隣接の `<repo>-publish-wt`）を確保
3. worktree 内の全ファイルを削除し、`dist/*` と `CNAME` を配置
4. 変更があれば commit → `git push origin publish`

publish ブランチには以下のファイルのみ存在します:
- `index.html`
- `assets/`（JS / CSS / logo / favicon）
- `CNAME`
- `public/` 配下の静的ファイル（Google Search Console 検証ファイル `google6053776ad251d250.html` など。Vite がビルド時に `dist/` ルートへ自動コピーするため、`npm run deploy` で自動的に同梱されます）

## 留意事項: アセットファイル名のビルド再現性

- `package.json` の `vite` はキャレット指定（`^8.3.5`）のため、`npm install` のタイミングによって解決される 8.x パッチ版が変わり得ます。
- Vite（および同梱の Rolldown / Lightning CSS）のバージョンが異なると、**ソースコードを変更していてもいないなくても**、ビルド成果物の内容ハッシュが変わることがあります。例:
  - `assets/index-CsZMAxLG.js` → `assets/index-DAFwLBMo.js`
  - `assets/cresome_logo-CqxN7NRr.svg` → `assets/cresome_logo-CqxN7NRr-CqxN7NRr.svg`（アセット名に二重ハッシュ）
- 動作自体には影響しません。`npm run deploy` は publish worktree を全削除してから新しいビルド成果物を配置するため、そのまま push して公開すれば問題ありません。
- ただし、デプロイ後に publish ブランチへ反映される `assets/*` のファイル名が前回のものと異なる場合がありますので、差分がファイル名の変化中心である場合は上記の理由によるものとご判断ください。
- 前回デプロイ時と同一の Vite バージョンでビルドしたい場合は、該当コミットの `package.json` / `package-lock.json` を復元して `npm ci` を実行してください。

## 留意事項: `src/index.css` は LF 改行が必須（Tailwind CSS v4）

- Tailwind CSS v4 のパーサは CRLF 改行を正しく扱えず、`src/index.css` が CRLF の場合 `npm run build` が
  `CssSyntaxError: Invalid declaration` で失敗します（同一内容を LF にすると成功）。
- 開発環境が `core.autocrlf=true` でも CSS が CRLF でチェックアウトされないよう、
  `.gitattributes` に `*.css text eol=lf` を宣言して固定しています。**このルールを消すとビルドが壊れます。**
- 今後 CSS ファイルを増やす場合は `.gitattributes` に同種のルールを追加してください（LF 推奨）。

## 留意事項: Tailwind の走査対象を明示している（`src/index.css` 先頭）

- Tailwind CSS v4 のソース自動検出は `.gitignore` 対象外を走査するため、放置すると
  `map/viewer/lib/three/`（three.js のベンダーコピー約 500 ファイル）まで読み込み、
  不要なユーティリティを生成して CSS が肥大化します（実測 19.08 kB → 26.22 kB、
  ビルドも 207 ms → 2.35 s に悪化）。
- そこで `@import "tailwindcss" source(none);` で自動検出を無効化し、`@source` で
  旧 `tailwind.config.js` の `content` と同じ `index.html` と `src/**/*.{js,jsx}` のみに限定しています。
  **Tailwind に走査させるファイルを追加する場合は `@source` へ追記してください。**

## 留意事項: 旧ブラウザへの注意表示

- Vite 8 の既定ビルドターゲットは `baseline-widely-available`（Chrome/Edge 111・Safari 16.4・Firefox 114 相当）で、
  これより古いブラウザでは成果物が動作しない可能性があります。ターゲットは意図的に既定値のまま据え置き、
  `index.html` の先頭に「このブラウザでは正常に動作しないかもしれません。」を
  薄い赤字（11 px・`rgba(180, 40, 40, 0.55)`）で表示します。
- 判定はインラインのクラシックスクリプト（ES5 構文）で行い、`Object.hasOwn` / `structuredClone` /
  `String.prototype.isWellFormed` の有無でモダンさを検査します（ターゲット境界よりわずかに広い範囲を許容）。

## サイト構成

- トップ / 事業内容 / 開発フロー / 会社概要 / 記事（記事機能の詳細は [ARTICLES.md](./ARTICLES.md) を参照）
- 右サイドバー（モバイルは右スライドメニュー）
  - 「記事」は他の並びより間隔を広げ、直下に記事の最新更新日を表示する
- ページ切り替えはフェード、要素はスクロールフェードイン
- 全ページ共通の背景エフェクト（3D 点波形 / Space Wars 風ベクター / 3D ワイヤーフレームマップの 3 モード。詳細は [WAVE.md](./WAVE.md) / [SPACESHIP.md](./SPACESHIP.md) / [MAP.md](./MAP.md) を参照）

## 配色

- メイン: `#FFFFFF`
- サブ（テキスト）: `#404080`
- アクセント: `#EF5B00`
- 詳細は [design.md](./design.md) を参照

## 記事（`src/pages/Articles.jsx`）

右サイドメニューの「記事」から入る一覧機能で、**左ペイン＝記事一覧（更新日・タイトル）／右ペイン＝記事本文** の 2 列レイアウトです（横幅 1080px 未満では縦積み）。実装詳細・データ生成・運用は **[ARTICLES.md](./ARTICLES.md)** を参照。

- メニューは「トップ」〜「会社概要」より間隔を広げ、直下に記事の最新更新日を表示します（`Sidebar.jsx` / `Drawer.jsx` 共通、`.nav-group--spaced` と `.nav-sub`）
- 記事の追加は、本文を `src/pages/articles/` に置いて `src/data/articles/index.js` の `ARTICLES` に登録するだけ（メニュー側の変更不要）
- **記事1「ローカル環境でローカルLLMをローカルな条件でベンチマーク」**: 自社内 4 台（公開名: DGX Spark / Ubuntu(R9700) / WSL / Ubuntu(RTX5090)）の環境設定リポジトリの `LLMBENCHMARK.json`（main ブランチ）から `npm run bench:fetch`（`scripts/fetch-llm-bench.mjs`）が生成した 31 環境の一覧。6 列（順位・モデル名・decode (T/s)・prefill (T/s)・CTX・検証機）を全列ソートでき、ヘッダー行と先頭 2 列は固定、行クリックで詳細諸元（TTFT・量子化・投機実行などのリポジトリ原値を含む）をポップアップします。decode / prefill は小数2桁固定表示、CTX は 1024 基準の K/M 表記。一覧はブラウザ幅に追従し、社内 IP・機種名・機種キー・リポジトリ名・ランチャー名・ポート番号は生成時に置換して公開バンドルに含めません

## 背景エフェクト

全ページ共通の背景に、3 種類の装飾エフェクトを切り替え可能に表示しています（コンテンツより奥の固定レイヤー）。

- **背景の切替**: 右サイドバー（モバイルはドロワー）の下部に「背景」セクションを配置し、「波」/「宇宙船」/「地図」の 3 ボタンで切替。選択は `localStorage`（`cresome.bgMode`）に保存されリロード後も維持される。デフォルトは「波」。
- **波モード（既定）**: `src/components/WaveBackground.jsx` — Canvas 2D の 3D 点波形。詳細は [WAVE.md](./WAVE.md)
- **宇宙船モード**: `src/components/SpaceWarsBackground.jsx` — Space Wars!（Atari）風のベクター線画面。詳細は [SPACESHIP.md](./SPACESHIP.md)
- **地図モード**: `src/components/MapBackground.jsx` — Three.js + GLB の 3D 白地図（駅 → クリサムのルートアニメーション）。詳細は [MAP.md](./MAP.md)
- **配置**: 全ページ共通の背景レイヤー。`position: fixed; z-index: 0; pointer-events: none`（`src/index.css` 参照）。`.wave-bg` / `.map-bg` は `inset: 0`（フルビューポート）、`.sw-bg` は `inset: 64px`（画面内側 64px にインセット）。`.main`(z-1) / サイドバー・トップバー(z-40) / ドロワー(z-50) より奥にあるため既存 UI への変更は不要。
- **品質・性能（共通）**: `devicePixelRatio`（最大 2）による解像度補正、`prefers-reduced-motion` 指定時はアニメーション停止、タブ非表示時は描画停止（`visibilitychange` で復帰）。モード固有の詳細は各ドキュメントを参照。

## map/ — 3D マップデータ生成ワークスペース

クリサム株式会社へ案内するための 3D マップデータを生成する独立ワークスペースです。
PLATEAU 都市モデル（CityGML）と OpenStreetMap（Overpass API）の実データから、
three.js で読み込める GLB レイヤー群と最短経路を生成します。

- **成果物**: `map/out/`（通常カラー）と `map/out_white/`（白地図風: 建物 #CFCFCF / 道路 白 / 路線 #5A5A50 / クリサム #E94B3A。`python src/pipeline.py --palette white --out out_white`）。各 9 GLB レイヤー + `manifest.json`（ビュワー用メタ情報）
- **最短経路**: `map/src/routes.py` が OSM 道路ネットワーク上で Dijkstra 法により 10 起点 → クリサム社屋の経路を `routes.json` として出力
- **サイトへの移行（2026-09-05 完了）**: サイトの地図モードは `public/map/`（`out_white/` のコピー + `routes.json`）を使用。`MapBackground.jsx` が `GLTFLoader` で読み込み、`MapControls.jsx` は `src/data/stationPoints.js` 定義の 7 駅 / 10 始点で選択。旧合成データ（`src/data/otsuka-map.json` / `scripts/generate-map-data.mjs`）は使用せず、当面ファイルは保持中
- **データ管理**: 生データ `map/data/`（約 5 GB）と成果物 `map/out/`・`map/out_white/`（各約 11 MB）はコミット対象外（`map/.gitignore` 除外）、Synology Drive 同期（バックアップ）の対象として保持

詳細: サイト側の地図モード仕様・テストツール・作業ログは [MAP.md](./MAP.md) / パイプラインの構成・セットアップ・検証手順は [`map/README.md`](./map/README.md)

## 作業記録（ワークスペース共通）

背景エフェクトのモード固有の作業記録は [WAVE.md](./WAVE.md) / [SPACESHIP.md](./SPACESHIP.md) / [MAP.md](./MAP.md) に移しています。

### 2026-08-22: README.md の実装との整合性確認・修正

実装（`package.json` / `vite.config.js` / `tailwind.config.js` / `scripts/` / `src/` / `CNAME`）を正として README.md を照合し、以下の不一致を修正しました。

1. **フォント**: 「ZEN角ゴシック Antique」→「ZEN丸ゴシック」
   - 実装は `index.html` が Google Fonts の `Zen+Maru+Gothic` を読み込み、`src/index.css` の body も `'Zen Maru Gothic'` を使用している
   - `tailwind.config.js` には角ゴシックの定義が残存しているが、`font-sans` クラスは未使用
2. **公開URL**: `https://cresome.tech` → `https://www.cresome.tech`（CNAME: `www.cresome.tech`）
   - `CNAME` ファイルおよび `index.html` の canonical / OG タグは `www.cresome.tech` だった
3. **`npm run deploy` の実行順序**: 「ビルド後に…展開」→「restore → build → 展開」
   - package.json の定義は `npm run restore && npm run build && node scripts/deploy.mjs`
4. **展開内容の補足**: 古い `assets/` は削除されること、`index.html` が既に公開版の場合は退避をスキップされることを記載（`scripts/deploy.mjs` の挙動に合わせる）

あわせて `vite.config.js` のコメントに `scripts/deploy-root.mjs` と誤記があったため `scripts/deploy.mjs` に修正しました。

- 本変更はドキュメント・コメントのみでソースコードを変更していないため、再ビルド（`npm run deploy`）は行いませんでした

### 2026-08-22: GitHub Pages 公開構成を publish ブランチ方式に変更

- **背景**: 旧構成は main ブランチ直下を公開していたため、https://www.cresome.tech/README.md やソースコード（`src/`・`package.json` 等）をブラウザから直接閲覧できてしまう問題があった。
- **変更内容**:
  1. 専用公開ブランチ `publish` を作成（`index.html` / `assets/` / `CNAME` のみを含む）
  2. GitHub Pages の配信元を `publish / /` に変更（リポジトリ設定: Settings → Pages）
  3. `scripts/deploy.mjs` を書き換え: build 後、`publish` ブランチの git worktree（リポジトリ隣接の `<repo>-publish-wt`）に公開ファイルだけを配置し commit + push
  4. 旧来の「リポジトリ直下展開 + `.backup/` 退避」機構と `npm run restore` を廃止（ソース用 `index.html` が公開版で上書きされる問題自体がなくなるため）
  5. `vite.config.js` に `root` を realpath 固定する設定を追加（シンボリックリンク（ジョクション）越しのワークスペースで `npm run build` が「fileName must be neither absolute nor relative paths」エラーで失敗する問題を回避）

- **変更後の検証（実施済み）**:
  1. [https://github.com/cliclie/cresome.tech-HP/settings/pages](https://github.com/cliclie/cresome.tech-HP/settings/pages) を開く（2026-08-24 のリポジトリ名変更により、現在は [https://github.com/cliclie/www.cresome.tech/settings/pages](https://github.com/cliclie/www.cresome.tech/settings/pages) へ変更）
  2. **Source: Deploy from a branch** を選択し、Branch を **`publish`**、フォルダを **`/ (root)`** に変更して保存
  3. 数分待って [https://www.cresome.tech/](https://www.cresome.tech/) でサイト表示を確認
  4. [https://www.cresome.tech/README.md](https://www.cresome.tech/README.md) が **404** になることを確認

### 2026-08-24: リポジトリ名変更 (cresome.tech-HP -> www.cresome.tech) と旧名ワークスペースの整理

- **変更内容**:
  1. GitHub リポジトリ名を `www.cresome.tech` に変更し、ローカルのワークスペースフォルダも `www.cresome.tech` に変更した（remote: `https://github.com/cliclie/www.cresome.tech.git`）
  2. 改名に伴い不要になった旧名由来のディレクトリ（親ディレクトリ `D:\SynologyDrive\cresome.tech\` 配下）を削除した:
     - `cresome-hp/` — 旧作業コピー。git remote は旧名 `cresome.tech-HP` のままで main が新ワークスペースより 1 コミット遅れ（`6a3ba93`）。削除前に未コミット変更・stash・固有コミットのいずれも無いことを確認済み
     - `cresome-hp-publish-wt/` — 旧 publish ワークツリー。HEAD（`44f1b28`）は `origin/publish` と同一で固有データなし。削除前に未コミット変更が無いことを確認済み
  3. 本作業記録下方の旧 GitHub URL（`cresome.tech-HP/settings/pages`）に変更後の新 URL への注記を追加（元記載は残したまま追記）
- **変更後の検証（実施済み）**:
  1. `git remote -v` が新名に更新済み、main は `origin/main` と同期、作業ツリーはクリーン、`git fsck` に問題なし
  2. `origin/publish`（公開内容）およびリポジトリ全体のソース・スクリプト・設定に旧名参照が残っていないことを確認
  3. 旧 GitHub URL は GitHub の自動リダイレクト（301）で新 URL へ移動すること、新 URL は正常（200）であることを確認
- **留意事項**:
  - `scripts/deploy.mjs` は publish ワークツリーのパスをフォルダ名から導出するため、改名後は新しいワークツリー `www.cresome.tech-publish-wt` が作成・使用される（旧 `cresome-hp-publish-wt` は参照されない）
  - 旧 URL（`cresome.tech-HP/...`）は自動リダイレクトにより開けるが、今後は新 URL を使用すること

### 2026-08-24: `npm run dev` クラッシュの修正（vite.config.js に `process.chdir(root)` を追加）

- **症状**: `npm run dev` 起動直後に `TypeError: Cannot read properties of undefined (reading 'imports')`（Vite の依存関係最適化処理）でサーバーがクラッシュする、またはサイレントに依存最適化が死に `node_modules/.vite` が生成されない状態になる
- **原因**: ワークスペースがジョクション経由（`d:\cresome.tech` → `D:\SynologyDrive\...`）で開かれている環境では、esbuild の metafile パス（解決後 = realpath の cwd 基準の相対パス）と、Vite の依存関係最適化が元の（ジョクション）cwd 基準で計算する期待パスが一致せず、照合に失敗する
- **修正**: `vite.config.js` で `process.chdir(root)` を呼び、`process.cwd()` を `root`（realpath）と揃える（既存の root 固定設定を補完する追加）
- **検証（実施済み）**: 依存関係最適化が完了し `node_modules/.vite/deps` が生成される、`/` と `/src/main.jsx` が 200 を返し最適化済み deps への参照になる、`npm run build` も引き続き成功すること

### 2026-08-27: Google Search Console 検証ファイルをビルド出力（`public/`）に組み込み

- **背景**: Google Search Console の検証ファイル `google6053776ad251d250.html` を急ぎで公開するため、`npm run deploy` を経由せず `main`（`3dd2c42`）と `publish`（`df00071`）に個別に手動 push した。その際、検証ファイルはビルド成果物 `dist/` に含まれておらず、`scripts/deploy.mjs` が「publish worktree 全削除 → `dist/*` + `CNAME` のみコピー」を行うため、次回 `npm run deploy` 実行時に **publish ブランチ上の検証ファイルが削除されてしまう**（Google 検証の破損 + main→publish の一貫性喪失）という問題が起きた
- **修正内容**:
  1. 検証ファイルをリポジトリ直下から `public/` へ移動（`git mv google6053776ad251d250.html public/google6053776ad251d250.html`）
  2. Vite は `public/` 配下のファイルを `dist/` ルートへ自動コピーするため、以降の `npm run deploy` は検証ファイルを publish 出力に常に同梱する（`scripts/deploy.mjs` の処理ロジックは変更なし、構成説明コメントのみ更新）
  3. 本 README の「publish ブランチのファイル一覧」を更新（`CNAME` と `public/` 配下ファイルの記載を追加）
- **修正後の検証（実施済み）**:
  1. `npm run deploy` を実行 → ビルド成功（vite 5.4.21）、`dist/` に `public/` 由来の `google6053776ad251d250.html` が同梱されることを確認
  2. `origin/publish` に `google6053776ad251d250.html` が存在することを確認（`df00071`、`git ls-tree -r origin/publish` で確認）
  3. `npm run deploy` の worktree 投入後に「公開ファイルに変更はありません。commit/push はスキップしました。」と表示され、publish ブランチがビルド出力と完全一致することを確認（以降のデプロイでも検証ファイルが消えない）
  4. https://www.cresome.tech/google6053776ad251d250.html が 200 を返し、内容が `google-site-verification: google6053776ad251d250.html` であることを確認

### 2026-08-27: `.gitignore` に `.clinerules/01-always.md` を追加

- **変更** (`311eb5d`): `.clinerules/01-always.md`（AI ツール用の編集ルールファイル）を Git の管理対象外とし `.gitignore` に追加
- **検証（実施済み）**: `git check-ignore -v` で `.gitignore` の該当ルールにヒットすること、および `git status` で未追跡ファイルから消えたことを確認

### 2026-10-03: 波モード（背景エフェクト）の描画調整

- **変更** (`8eee90c`): `src/components/WaveBackground.jsx` の波を、点数増加（`STEP` 24→12）・点サイズ小型化（`MAX_RADIUS` 1→0.5）・グロー（ぼかし）2 層描画の除去・点色暗化（`DOT_RGB` 200,200,210→150,150,160）に調整
- **検証（実施済み）**: `npm run dev` / `npm run build` で確認後、`npm run deploy` で `publish`（`5c133c8`）へ反映。https://www.cresome.tech/ で「密・小・ぼかしなし・濃い灰色」の点波形を表示
- 詳細は [WAVE.md](./WAVE.md) の作業記録を参照

### 2026-10-23: サードパーティ依存のセキュリティ更新（Vite 8 / Tailwind CSS 4）と `map/` 生成環境の CVE 対応

- **背景**: `npm audit` が報告した 10 件（High 7 / Moderate 3）に加え、OSV（GitHub Advisory / PyPI）照会で Vite 固有の advisory と `map/` の Python 環境の advisory を追加検出した（npm 側 12 advisory・PyPI 側 4 advisory）。公開物（`publish` ブランチの静的ファイル）に `node_modules` のコードは含まれず **www.cresome.tech 自体を直接狙える CVE は 0 件**だったが、開発サーバー（Vite 5 系）には Windows 環境由来の実害がありうる CVE が多いため、ツールチェーンを更新した。
- **検出していた主な脆弱性（すべて解消済み）**:
  1. `vite` 5.4.21 — CVE-2026-53571（`server.fs.deny` bypass on Windows alternate paths）/ CVE-2026-112946（`server.fs.allow` 外のファイル提供）/ CVE-2026-112945（独自ミドルウェア経由の cross-origin script execution）/ CVE-2026-39365（依存最適化 `.map` の path traversal）。**Vite 5 系には修正リリースが存在しない（EOL）**
  2. `vite` 5.4.21・`launch-editor` — CVE-2026-53632（UNC パス経由の NTLMv2 ハッシュ漏洩）/ CVE-2026-112942 / CVE-2026-112943 / CVE-2026-112944（エディタ CLI 引数起因の任意コマンド実行）
  3. `esbuild` 0.21.5（vite 5 同梱）— GHSA-67mh-4wv8-2f99（dev サーバーの `Access-Control-Allow-Origin: *` によるソース漏洩）
  4. `source-map-js` 1.2.1（`postcss` 経由）— CVE-2026-93749（indexed source-map の offset 未検証による event-loop DoS）
  5. `braces` 3.0.3（`tailwindcss` 3 → chokidar / micromatch / fast-glob 経由）— CVE-2026-93687（深いネストの brace パターンでスタック枯渇）。**上流に修正版なし** → Tailwind 4 で依存ごと除去
  6. `postcss-selector-parser` 6.1.4 — CVE-2026-104844（フラットセレクタ解析の O(n²) による CPU 枯渇、6 系へのバックポートなし）→ Tailwind 4 で依存ごと除去
  7. `urllib3` 2.7.0（`map/`）— GHSA-8988-9cw3-xx77（HTTPS プロキシ TLS 設定が無視されうる）/ GHSA-gh4c-6fx4-qh6g（chunked deflate で無限ループ）/ GHSA-vxq7-64xx-v4gw（無制限の chunk-size バッファ）。PLATEAU・Overpass からの大容量ダウンロードに直接関わる
  8. `certifi` 2026.7.22（`map/`）— GHSA-6q48-6c7w-9gw2（中間 CA の鍵が漏洩した emSign ルート CA を同梱）
- **適用内容**:
  1. `vite` `^5.4.11` → **`^8.3.5`**、`@vitejs/plugin-react` `^4.3.4` → **`^6.1.2`**（Rolldown / Oxc ベースへ移行）
  2. `tailwindcss` `^3.4.17` → **`^4.3.3`**、**`@tailwindcss/vite@^4.3.3`** を `vite.config.js` の plugins に追加。`postcss.config.js` と `tailwind.config.js` は不要になったため削除、`autoprefixer` と `postcss` も devDependencies から削除（Tailwind 4 内蔵の Lightning CSS が処理）
  3. `src/index.css` 先頭の `@tailwind base / components / utilities` → `@import "tailwindcss";`
  4. `puppeteer` `^25.10.0` → **`^25.16.0`**、`npx update-browserslist-db@latest` で `caniuse-lite` を更新
  5. `package.json` の `allowScripts` を `puppeteer@25.16.0` に更新（**ピン留めが古ままだと postinstall の Chromium 取得が黙ってスキップされる**。`npm install-scripts approve puppeteer` で更新できる）
  6. `map/requirements.txt` — `urllib3>=2.8.0` と `certifi>=2026.10.19` を明示追加（requests の内部依存なので記載しないと古い版が解決される）、`numpy>=2.5.4` / `pyproj>=3.8` / `shapely>=2.2` / `trimesh>=5.1.1` / `requests>=2.32.5` へ下限を引き上げ（実環境も同版へ更新済み）
- **Tailwind CSS 4 移行で必要になった補正**:
  1. **改行コード**: v4 のパーサは CRLF 改行で `CssSyntaxError: Invalid declaration` を起こすため、`src/index.css` を LF に正規化し `.gitattributes`（`*.css text eol=lf`）で恒久化（上記「留意事項」参照）
  2. **複数行に跨る宣言**: `.main, .sidebar` の `text-shadow:` を複数行値から 1 行へ正規化（v4 パーサでの解析失敗を避ける）
  3. **Preflight の挙動差**: v3 が定義していた `button { cursor: pointer }` は v4 に存在しないため、`@layer base` に `button:not(:disabled), [role="button"]:not(:disabled) { cursor: pointer; }` を追加して既存のカーソル挙動を維持（`MapControls.jsx` に `disabled` を持つボタンが 5 箇所あるため `:not(:disabled)` 付き）
  4. `tailwind.config.js` の `theme.extend`（`bg` / `navy` / `accent` / `font-sans`）は JSX・CSS のいずれからも参照されていなかったため、`@theme` への移植は行わず削除
- **変更後の検証（実施済み）**:
  1. `npm audit` → **found 0 vulnerabilities**。OSV 照会でも npm / PyPI ともに関連 advisory 0 件
  2. `npm run build` 成功（vite 8.3.5）。最終的な成果物は JS 893.06 kB（gzip 242.57 kB）、CSS 19.08 kB（gzip 4.93 kB）、ビルド 207 ms。※これは Phase 4（React 19 / three 0.186）適用後の値。更新前は JS 811.98 kB（gzip 222.26 kB）、CSS 19.31 kB（gzip 4.67 kB）、ビルド 1.60 s
  3. `npm run dev`（vite 8.3.5）が **295 ms** で起動、`/`・`/src/main.jsx`・`/src/index.css` が 200、`node_modules/.vite/deps` に react / react-dom の最適化結果が生成される（ジョクション経由ワークスペースで発生していた依存最適化クラッシュは再現せず。`vite.config.js` の `process.chdir(root)` はそのまま維持）
  4. `npm run preview` で `/`・Google Search Console 検証ファイル・`/map/manifest.json` が 200
  5. Python 側は urllib3 2.8.0 / certifi 2026.10.19 / numpy 2.5.4 / shapely 2.2.0 / pyproj 3.8.0 / trimesh 5.1.1 で、座標変換・shapely 演算・trimesh の GLB 往復を実行して異常なし
  6. 解決されるパッケージ総数が **156 → 59** に減少（esbuild / rollup / braces / chokidar / micromatch / fast-glob / postcss-selector-parser / autoprefixer / @babel/core が消え供給網の攻撃面が縮小）
- **Phase 4（追加適用）**: `three` `^0.185.1` → **`^0.186.1`**、`react` / `react-dom` `^18.3.1` → **`^19.3.1`**、`map/viewer` のベンダーコピー（`lib/three/`）を **0.169.0 → 0.186.1** に差し替え
  - r186 で本サイトに効く改善: 破棄済み Geometry の属性を削除（#33939・メモリリーク改善）、`Renderer.resetState()` 追加（#33877）、`BufferGeometry` のシリアライズ整理（#34044）、`toJSON()` の既定値チェック撤廃による軽量化（#34178）
  - ベンダー差し替えは `build/` と `examples/jsm/` を丸ごと入替（0.186 は `.min.js` の同梱が廃止され `three.core.js` へ分割されたため、旧 `.min.js` 群を削除して `build` 6 ファイル + `examples/jsm` 500 ファイルに更新）
  - **代償**: React 19 はバンドルが大きく、JS が 801.76 kB → **893.06 kB（gzip 217.47 → 242.57 kB）** に増加（three 0.186 の寄与は +12 kB のみ）。サイズを優先する場合は `npm i react@^18.3.1 react-dom@^18.3.1` で戻せる（いずれも advisory は無し）
  - **検証**: `map/viewer` は `vite preview` 経由（`?base=../map/`）で GLB 18 件が 200、canvas 1・駅ラベル 11・レイヤー切替 19・エラー無し。本サイトの地図モードも three 0.186 + React 19 でスクリーンショット 124 kB（更新前 132 kB と同等の描画量）、`pageerror` / `console.error` ゼロを確認
  - three の viewport/scissor 挙動変更（r186 以降「レンダーターゲットにバインドされている時は pixel ratio でスケールしない」）は、`MapBackground.jsx` が `setRenderTarget()` を使わず既定キャンバスへ直接描画しているため影響なし（PiP 俯瞰の `setViewport` / `setScissor` / `setScissorTest` はそのまま）
  - React 19 で削除された API（`ReactDOM.render` / `hydrate` / `unmountComponentAtNode` / string refs / `defaultProps` / `propTypes`）は本リポジトリで未使用。`main.jsx` の `ReactDOM.createRoot` と `<React.StrictMode>` は 19 でもそのまま有効（新 JSX トランスフォームは `@vitejs/plugin-react` が処理）
- **恒久化**: `.github/dependabot.yml`（npm `/`・pip `/map`・npm `/map/viewer` を毎週月曜 10:00 JST にチェック）、`package.json` の `audit` / `approve:scripts` スクリプト、`map/scripts/audit_deps.bat`（pip-audit）を追加
- **旧ブラウザへの注意表示**: Vite 8 の既定ビルドターゲットは据え置き、`index.html` に判定スクリプト（ES5・クラシック）と薄い赤字の注意文（11 px・`rgba(180, 40, 40, 0.55)`）を追加。詳細は上記「留意事項」
- **Tailwind の走査対象を限定**: v4 の自動検出は git 管理下なら何でも走査するため、`map/viewer/lib/three`（ベンダー 331 → 500 ファイル）まで読み込んで CSS が 19.31 → 24.46 → 26.22 kB に膨らんだ。`@import "tailwindcss" source(none)` + `@source` で旧 `content` と等価な `index.html` と `src/**/*.{js,jsx}` に限定し、CSS 19.08 kB・ビルド 2.35 s → 207 ms へ改善
- **留意事項**:
  - Vite 8 の既定ビルドターゲット（`baseline-widely-available`）は据え置いた。これより古いブラウザでは動作しない可能性があるため、`index.html` に注意文を表示する（上記「留意事項」参照）
  - `map/viewer` は開発用ツールで公開対象外。検証で `dist/viewer` へコピーしたまま `npm run deploy` すると丸ごと公開されるため、必ず `npm run build`（`emptyOutDir: true`）で `dist` を再生成してからデプロイする
- **公開（実施済み 2026-10-23）**: `main` へ `d22fb48`（523 ファイル、`map/viewer` の three ベンダー入替含む）を push。`npm run deploy` は vite 8.3.5 で再ビルド（36 modules / 209 ms、JS 893.06 kB・gzip 242.57 kB、CSS 19.08 kB・gzip 4.93 kB）後に `publish` へ `73f041d` を push し、`assets/index-BNrUcqLq.js` / `assets/index-C0Fhbv6a.css` へ更新（旧 `index-Cnq0sFEx.js` / `index-Ew1yXC0H.css` を削除）。https://www.cresome.tech/ の `index.html` が 1,621 → **2,925 bytes**（旧ブラウザ注意文を含む）になったことを実測で確認
### 2026-10-25: 右サイドメニューに「記事」セクションを追加（ローカルLLMベンチマーク記事）

- **要件**: 「トップ」〜「会社概要」より間隔を広げた「記事」をメニューに追加し、直下に記事の更新日付を表示。選択時はメイン領域を左ペイン（記事一覧: タイトル・日付）／右ペイン（本文）に構造化。最初の記事は自社内 3 台の環境設定リポジトリから取得したローカルLLM性能の一覧（順位・モデル名・重み名・decode・prefill・コンテキスト長・使用メモリ・機種名・OS・CPU・搭載RAM・推論エンジン・エンジンバージョン。全列ソート、ヘッダー行と 1 列目を固定、行クリックで詳細ポップアップ）。
- **ソースへの接続確認**
  1. Gitea `gitadmin/DGXSparkLLMEnv`・`gitadmin/Atom2LLM` は匿名 HTTP で README / raw / REST API とも取得可
  2. `https://github.com/cliclie/Whitebear2026-WSL2` は HTTPS だと 404（公開一覧 3 件にも Gitea にも同名リポジトリ無し）→ プライベートと判明。**SSH 公開鍵 `~/.ssh/id_ed25519.pub`（`SHA256:nQAp/SJ3sqsRjcliQbWgWM+8sdOOcZ08JsPedWWsltk`）を GitHub に登録**し、`ssh -T git@github.com` が `Hi cliclie!` を返すこと、`git ls-remote` / shallow clone で README が読めることを確認
- **追加・変更ファイル**
  - 新規: `scripts/fetch-llm-bench.mjs`（README 表の解析 → JSON 生成。`main()` は直接実行時のみ走る。パース関数は export して単体確認可能）
  - 新規: `src/data/articles/llm-bench.json`（37 環境分・生成物）、`src/data/articles/index.js`（記事登録）、`src/data/articles/useBench.js`（JSON の遅延読み込み）
  - 新規: `src/pages/Articles.jsx`、`src/pages/articles/LocalLlmBench.jsx`、`src/components/articles/BenchTable.jsx`、`src/components/articles/BenchDetailModal.jsx`
  - 変更: `src/App.jsx`（`PAGES` に `articles` / `spaced`、`navItems` に `spaced`・`sublabel`、`page-wrap--wide`）、`src/components/Sidebar.jsx`・`Drawer.jsx`（`.nav-group` ラッパーで間隔と更新日付）、`src/index.css`（メニュー・記事・ベンチ表・モーダル）、`package.json`（`bench:fetch`）
- **設計上の判断**
  - 公開サイトから社内 IP（`192.168.0.101`）を実行時に叩かないよう、ビルド時に JSON へ焼き込むスナップショット方式 adopted
  - 出典 URL は既定でバンドルに含めない（`PUBLISH_SOURCE_URL = false`）。生成 JSON・dist を grep して `192.168` が 0 件であることを確認。記事本文の出典欄は機種名テキストのみ、詳細ポップアップは出典行を非表示
  - ベンチ JSON を静的 import するとメインバンドル（three.js 由来）に 55 kB 追加され chunk 警告（900 kB）を悪化させるため、`useBench()` の動的 `import()` で別チャンク化（`llm-bench-*.js` 55.46 kB / gzip 10.12 kB。メインは 905.82 kB / gzip 246.43 kB で変更前と同水準）
  - 抽出規則: `<br>` 第1ブロック＝現行値（旧エンジン値を除外）、「平均 X」優先、`同上` は直前行を継承、範囲は上限、`14.2 + 1.4GB` は合計、MiB/GiB 併記は括弧内を優先（`（+163MB）` のような差分表記は除く）、`（空き …）` は捨てる。HuggingFace ID は README・起動スクリプトに実在する表記のみとし、推測は `null`（「—」表示）に留めた
- **検証（`vite preview` + puppeteer・1440×900 / 390×844）**
  1. メニュー: `NAV_TOPS = [167, 215, 264, 312, 385]`（通常 49px 間隔に対し「記事」は 73px）、`nav-sub = 2026-10-25`、全項目 `clientWidth/scrollWidth = 148/148`（折返し・切れなし）
  2. レイアウト: `page-wrap 1128px / 記事一覧 250px / 本文 844px`。モバイル（390px）は一覧 342px が上、本文が下（縦積み）
  3. 一覧: 37 行を描画。横 700px・縦 240px スクロール後も順位とモデル名の左固定が同一位置（`pinModelLeft = pinCellLeft = 399`）で、ヘッダー不透明化により下層行の透けなし
  4. ソート: prefill 降順で先頭 `5,916`、昇順で先頭 `292.4` かつ末尾 4 行が「—」（未計測は常に末尾）、順位列で `1,2,3` に復帰
  5. 詳細ポップアップ: 機種メタ + 諸元 + 原文表記 + 出典リンクを表示、Esc で閉じる。コンソールエラーなし
- **未公開**: `npm run deploy` は未実施（`main` へのコミット・push も未実施）
#### 2026-10-25 追補: 搭載RAM の確定と一覧の3点修正（公開前確認での指摘）

- **搭載RAM**: `whitebearatom2` = **32GB**、`Whitebear2026`（WSL2）= **86GB（WSL 割当）** に確定（実機情報）。`MACHINES` の `ram` を更新し、Whitebear2026 は README にあった物理 RAM 表記 127.3GiB から WSL 割当値へ変更
- **1. ブラウザ幅への追従**: `.page-wrap--wide` の `max-width: 1240px` を撤廃（`none`）し、`.bench-table` を `width: max-content; min-width: 100%` → **`width: 100%; min-width: 1591px`** に変更。`min-width: max-content` だと列の折返しは無視され、広い画面でも必要幅（約 2.3k px）で固定されたままだった。併せてテキスト系列（機種名 / OS / CPU / 搭載RAM / 推論エンジン / エンジン版 / 計測日 / 備考）と重み名を `white-space: normal` + `word-break: keep-all`（日本語を1文字ずつ割らない）に変更し、文章部だけ `max-width: 900px` を維持
  - 実測: コンテナ幅 842px(1440) / 1322px(1920) / 1962px(2560) に対し、テーブルは 1591 / 1591 / **1962（横スクロール 0）** と追従
- **2. 計測日列（右部）**: `measuredAt` を追加。README の「測定日: …」注記から `extractMeasuredDates` で自動抽出し、**Launcher 名と完全一致（前後が名前文字でない）だけ**を対象に「名前の後ろに並ぶ日付の末尾」を採用（`qwen38` が `qwen38swift` に部分一致する誤り、`strataQ3` の 3 段階再計測で最新 2026-10-25 が残らない問題を排除）。「全環境 / 全モード / 一括切替・一括計測」を含む注記はその行頭日付を未確定行へ展開（AI TOP ATOM の 17 行 = 2026-09-24、`qwen38flashnextexl3_3p05` のみ 2026-09-30）。whitebearatom2 は表ヘッダー「実行状況（2026-10-17 時点）」を全行へ（`headerDate`）。不明 6 行は空欄
- **3. 備考列（最右端）**: `note` を追加（既定は空欄）。JSON を直接編集すれば済み、`fetch-llm-bench.mjs` に**既存 JSON からの引き継ぎ**（`note` は常時、`measuredAt` は自動抽出できなかった行）を実装したので再生成でも消えない
- **検証**: 15 列描画（`heads` に計測日・備考を確認）、計測日降順で `2026-10-25 → 2026-10-17…`、備考は 37 行すべて空欄、詳細ポップアップに計測日・備考を表示、`npm run build` 成功、コンソールエラーなし
### 2026-10-25: ドキュメント整備と公開（記事セクション）

- **ドキュメント整備**: 記事機能の詳細（画面構成・記事追加手順・データ生成と3台のソース・一覧の列/固定/幅追従/ソート仕様・数値の代表値ルール・計測日と備考の運用・既知の制限・検証履歴）を **[ARTICLES.md](./ARTICLES.md)** に集約し、README の「記事」セクションは要約＋リンクへ整理（`WAVE.md` / `SPACESHIP.md` / `MAP.md` と同じ流儀に揃えた）
- **リポジトリの残務も併せてコミット**: 一時ログの無視（`.gitignore` に `dev_server.log` / `__*.log`）、Tailwind CSS v4 移行で参照されなくなった `tailwind.config.js` / `postcss.config.js` の削除（前回の遺漏）、`.clinerules/00-ClineTips.md` の追補
- **公開（実施済み 2026-10-25）**: `main` へ 4 コミット（`b05b69d` chore(gitignore) → `3bcb85d` chore → `e7c8ed6` docs(clinerules) → `c22388a` feat(articles)）を push（`ae87e25..c22388a`）。`npm run deploy` は vite 8.3.5 でビルド（245 ms、JS 906.50 kB・gzip 246.62 kB / llm-bench 54.63 kB・gzip 9.98 kB / CSS 26.17 kB・gzip 6.20 kB）後に `publish` へ `9af1c01` を push（`assets/index-BhHvqITJ.js` / `assets/index-DJdGyglj.css` / `assets/llm-bench-D0whHpqR.js` を追加、旧 `index-BNrUcqLq.js` / `index-C0Fhbv6a.css` を削除）
  - https://www.cresome.tech/ の `index.html` が新ハッシュを参照すること、main JS と llm-bench チャンクが 200 を返すこと（初回リクエストは Pages の配信遅延で 404、45 秒後に 200 を確認）、両アセットに `192.168` が 0 件であることを実測で確認
### 2026-10-26: ローカルLLMベンチマーク記事に whitebearatom2 の strata を追加（37 → 38 環境）

- **契機**: `Atom2LLM` の README が 2026-10-26 に `strata`（Qwen3.8-Flash-Next IQ3_XXS / Strata 0.2.3・HIP gfx1201）を追加したため、`npm run bench:fetch` を再実行して記事データを再生成（Gitea 2 台は匿名 HTTP、GitHub は SSH clone・いずれも成功）
- **変更**: `llm-bench.json` が 37 → 38 行（atom2: 5 → 6 行。新行は `strata` = decode 60.47 / prefill 191.38 T/s・順位 13）。`src/data/articles/index.js` の記事日を 2026-10-26 に更新。本 README の記事説明を「38 環境」に更新。ARTICLES.md に strata の計測日補正の運用注記を追記
- **計測日補正**: `headerDate` は atom2 全行に表ヘッダー「実行状況（2026-10-17 時点）」を適用するが、strata は 2026-10-26 に計測・追加されているため JSON を直接 2026-10-26 に補正（再生成すると 2026-10-17 に戻るため再補正が必要。ARTICLES.md 参照）
- **検証**: `npm run build` 成功（JS 906.50 kB・gzip 246.62 kB / llm-bench 56.66 kB・gzip 10.49 kB / CSS 26.17 kB・gzip 6.20 kB）。バンドルに strata 行と数値が含まれること、dist に `192.168` が 0 件であることを確認
- **公開（実施済み 2026-10-26）**: `main` へ `7373860` を push（`0e5d91e..7373860`）。`npm run deploy` は vite 8.3.5 で再ビルド（244 ms、JS 906.50 kB・gzip 246.62 kB / llm-bench 56.66 kB・gzip 10.49 kB / CSS 26.17 kB・gzip 6.20 kB）後に `publish` へ `1694f2d` を push（`assets/index-BFpJY82V.js` / `assets/llm-bench-0lNqhiJq.js` へ更新、旧 `index-BhHvqITJ.js` / `llm-bench-D0whHpqR.js` を削除）
  - https://www.cresome.tech/ の `index.html` が新ハッシュを参照すること、main JS と llm-bench チャンクが 200 を返すこと、両アセットに strata 行（`atom2:strata` / `Qwen3.8-Flash-Next`）が含まれ `192.168` が 0 件であることを実測で確認（反映は push 後約 1 分）

### 2026-11-04: `map/` Python 依存の下限更新と CityGML パースの XXE 抑止（lxml 6.1.3）

- **契機**: Dependabot が `pip` / `map` で3件の PR を送出（`dependabot/pip/map/requests-gte-2.34.2` / `lxml-gte-6.1.3` / `pygltflib-gte-1.16.5`、2026-10-23作成）。`.github/dependabot.yml` の `open-pull-requests-limit: 3` の上限3枠をちょうど使い切っており、trimesh 5.2.0 や certifi 2026.10.23 の更新が PR 化できない状態だった
- **advisory 調査（OSV / GitHub reviewed）**:
  1. `lxml` 5.0 — **CVE-2026-41066 / GHSA-vfmq-68hx-4jfw（HIGH 7.5・CWE-611）**。`iterparse()` と `ETCompatXMLParser()` の既定が `resolve_entities=True` で、信頼できない XML によるローカルファイル読み出しを許す。6.1.0 で既定が `internal` 化。**`map/src/pipeline.py` の2箇所がまさに `etree.iterparse()` を既定オプションで使用**（入力は PLATEAU CityGML = 外部配布データ）
  2. `requests` 2.32.5 — CVE-2026-25645 / GHSA-gc5v-m9x4-r6x2（MODERATE・CWE-377）。`requests.utils.extract_zipped_paths()` の予測可能な一時ファイル名。上流が「標準的な利用は影響を受けず、この utility を直接呼ぶアプリのみ該当」と明記しており、`map/` は `requests.get/post/head` のみ使用（該当 0件）
  3. `pygltflib` 1.16 — advisory なし（純粋な版上げ）
  - いずれも実環境（Python 3.13.17）には既に 6.1.3 / 2.34.2 / 1.16.5 が入っており、**稼働中パイプラインに実害はなかった**。`requirements.txt` の下限宣言だけが古かった
- **適用内容**:
  1. `map/requirements.txt` — `lxml>=5.0` → **`>=6.1.3`**、`requests>=2.32.5` → **`>=2.34.2`**、`pygltflib>=1.16` → **`>=1.16.5`**（宣言と実環境を一致させた。requests 2.33.0 以降は Python 3.9 を切るため **Python 3.10+ 必須**）
  2. `map/src/pipeline.py` — `parse_buildings`（bldg）と `parse_flat_layer`（tran/wtr）の `etree.iterparse()` に **`resolve_entities="internal"` を明示**（版数に依存しない宣言）
  3. README 手順6どおり `pip-audit 2.10.1` を導入（`map/scripts/audit_deps.bat` が使える）
- **検証（実施済み）**:
  1. XXE 挙動の実測（lxml 6.1.3）: `resolve_entities=True` はローカルファイル内容が漏洩／`internal`・`False`・既定は抑止（`internal` と既定は未定義エンティティで `XMLSyntaxError`）
  2. `python src/pipeline.py` が **45秒で完走**（stderr 空、`buildings: files=9/47 total=30694 used=17811`、`tran: polygons=5675`、`wtr: polygons=822`、terrain grid 216x244）
  3. **A/B 比較**: `resolve_entities` 指定前（HEAD）と指定後で各1回ビルドし、`out/` の **GLB 9ファイルの MD5 が完全一致**（出力影響ゼロを実証）
  4. `python src/verify_glb.py` — 全9レイヤーの読み込み・bbox・頂点色 OK（terrain v=52704 / buildings v=229802 / lines v=45948 など）
  5. `scripts\audit_deps.bat` → **`No known vulnerabilities found`**（2回実行で再現確認）
  6. 既知の残課題（今回の変更とは無関係）: `src/verify_changes.py` の検査2は `abs(diff) < 1e-3` を要求するが、`map/README.md` の設計値は「道路境界線 = 地形標高 + 0.01m」で**閾値が設計と不整合**（実測 `diff_abs_max=0.0101`）。加えて同スクリプトは `out_white/` 参照で、そちらは 2026-09-06 のまま未再生成。別途対応が必要
- **ドキュメント整備**: `map/README.md` に「**依存パッケージと脆弱性監査（2026-11-04）**」節（宣言 / 実環境 / advisory の対応表、CityGML パースの XXE 対策、監査実行手順）と 2026-11-04 再ビルド実測の追記、`MAP.md`「データパイプライン（map/）」に生成環境（Python 3.10+・XXE 抑止）の注記を追加
- **公開（実施済み 2026-11-04）**: `main` へ2コミットを push（`c05f252..0a44b1f` = `2e329ea` chore(deps) → `0a44b1f` docs(clinerules)）。`npm run deploy` は vite 8.3.5 でビルド成功（297 ms、JS 906.50 kB・gzip 246.62 kB / llm-bench 56.66 kB・gzip 10.49 kB / CSS 26.17 kB・gzip 6.20 kB）したが、**生成物が 2026-10-26 の `publish 1694f2d` と完全一致**したため `deploy.mjs` が commit/push をスキップ（`map/` の Python 側のみで dist に影響なし。`publish` は `1694f2d` のままが正しい）
  - https://www.cresome.tech/ が `./assets/index-BFpJY82V.js` と `./assets/index-DJdGyglj.css` を参照し、`index-BFpJY82V.js` 906,507 B / `index-DJdGyglj.css` 26,171 B / `llm-bench-0lNqhiJq.js` 56,667 B（38 環境）の3点がいずれも 200 を返すことを実測確認

### 2026-11-07: ローカルLLMベンチマークのデータ更新（38 → 41 環境）と atom2 詳細ポップアップ修正

- **契機**: 3 環境設定リポジトリの README が更新（`Atom2LLM` に新エンジン `hipfire`（Rust + HIP ネイティブ）追加と5行の再計測、`DGXSparkLLMEnv` に `Ornith 1.5 122B` 追加、`Whitebear2026-WSL2` に `DeepSeek-V4.1-Flash` 追加）のため `npm run bench:fetch` を再実行して記事データを再生成（3ソースとも疎通: Gitea 2 台は匿名 HTTP、GitHub は SSH clone）
- **変更**: `llm-bench.json` が 38 → 41 行（atom1: 18→19 / atom2: 6→7 / wb2026: 14→15）。新規行: `atom2:qwen38hipfire`（hipfire 0.4.5・decode 147.06 / prefill 4,266.54 T/s → 3 位）、`atom1:ornith122b`（39.23 / 1,254.7 T/s → 22 位）、`wb2026:strataD4`（15.4 / 550.2 T/s → 31 位）。`atom2:strata` は Strata 0.2.3→0.2.11 で再計測（decode 60.47→75.92、prefill 191.38→1,372.14 = +723%・順位 13→10）。atom2 表ヘッダー「2026-10-17 時点」→「2026-11-01 時点」のため strata の手動 measuredAt 補正は不要に。MODEL_IDS 2件追加（`hipfire-models/qwen3.8-27b` / `ISTA-DASLab/DeepSeek-V4.1-Flash-1017`）、記事日を 2026-11-07 に更新、記事 lead の次に「みどころは～」ハイライト段落を追加、本 README の記事説明を「41 環境」に更新
- **バグ修正**: atom2 行の詳細ポップアップで decode / prefill が「—」表示（`gptoss` の prefill は旧値 2,832.74 表示）になる初出時から存在した長期間バグ。原因: `pick` 正規表現のキャプチャクラス `[\d.,〜~\-\s/T]` に `s` 文字が含まれていなかった（`\s` は空白エスケープ）ため "T/s" は "T/" で途切れて terminator（`・`）に到達せず、terminator に `（` が無いため値の直後が「（DFlash auto」の場合は常に失敗。キャプチャクラスに `s`、terminator に `（` / `(` を追加
- **検証**: `npm run build` 成功（JS 920.45 kB・gzip 251.08 kB / llm-bench 65.79 kB・gzip 13.12 kB / CSS 26.17 kB・gzip 6.20 kB）。JSON 全 41 行の decode / prefill テキスト突合（欠落 0 件）、dist に `192.168` が 0 件、puppeteer（`vite preview`・1440px）で全 41 行を逐一行クリックしポップアップの decode / prefill を JSON と突合 → ALL PASS
- **公開（実施済み 2026-11-07）**: `main` へ2コミットを push（`c455993..df0a861` = `13af6d4` feat(articles) → `df0a861` docs(clinerules)）。`npm run deploy` は vite 8.3.5 でビルド（304 ms、JS 907.08 kB・gzip 247.02 kB / llm-bench 65.89 kB・gzip 13.16 kB / CSS 26.17 kB・gzip 6.20 kB）後に `publish` へ `86f39ba` を push（`assets/index-BFpJY82V.js` → `index-CuC4uyhq.js` へ更新、`assets/llm-bench-0lNqhiJq.js` → `llm-bench-C7luE_zk.js` に置換）
  - https://www.cresome.tech/ が `./assets/index-CuC4uyhq.js` を参照し、`index-CuC4uyhq.js` 907,089 B / `index-DJdGyglj.css` 26,171 B / `llm-bench-C7luE_zk.js` 65,893 B（41 環境）の3点がいずれも 200 を返し、llm-bench チャンクに新3モデル（`hipfire` / `Ornith 1.5 122B` / `DeepSeek-V4.1-Flash-1017`）が含まれ `192.168` が 0 件、旧 `llm-bench-0lNqhiJq.js` は 404 であることを実測確認

### 2026-11-16: Modern Web Guidance（mwg）の導入と HTML/CSS/JS のモダナイズ

- **契機**: Gitea（`http://192.168.0.101:3000/gitadmin/mwg`）の `mwg` リポジトリ（GoogleChrome/modern-web-guidance v1.0.0 完全ピン留めのローカル導入 + 配布リポジトリ）を本ワークスペースの Cline 環境に導入し、同梱のルール（`.clinerules/03-modern-web-guidance.md`）に従ってモダナイズ可能なコードの監査・修正を行った
- **mwg 導入（この PC: Windows ネイティブ）**:
  - リポジトリは `d:\cresome.tech\mwg` に clone（**移動不可** — ランチャーが `node_modules` への絶対パスを参照）
  - Git Bash で `bash scripts/install.sh` 実行 → verify 7/7 OK（bash ランチャー `C:\Users\tomoa\.local\bin\modern-web-guidance` + スキル `C:\Users\tomoa\.cline\skills\modern-web-guidance\SKILL.md` + グローバルルール `C:\Users\tomoa\.clinerules\03-modern-web-guidance.md`）
  - Windows ネイティブ補完: `modern-web-guidance.cmd` ラッパー（`DISABLE_TELEMETRY=1` 強制注入）を `C:\Users\tomoa\.local\bin\` に作成しユーザー PATH に追加、`setx DISABLE_TELEMETRY 1`
  - 旧環境の explorer.exe から起動した VS Code に新 PATH が継承されない既知の挙動のため、`C:\Users\tomoa\AppData\Local\Microsoft\WindowsApps\modern-web-guidance.cmd` シムも配置（ログオフ/ログオンで本来の PATH 経由に復帰。シムはフォールバックとして残置）
- **変更（モダナイズ4件）**:
  1. `BenchDetailModal.jsx` のレガシーモダール（`div` + `role="dialog"` + `aria-modal` + 手動 Esc / フォーカス管理・フォーカストラップなし・背景 inert 化なし）をネイティブ `<dialog closedby="any">` + `showModal()` に置換。`closedby` 非対応ブラウザ（Safari 等）向けに背景クリック検出のフォールバックを同梱。CSS は `.bench-modal-scrim` を廃止し `.bench-modal::backdrop` に置換
  2. リンクの下線ハック（`text-decoration: none` + `border-bottom`）5 箇所（`src/index.css` ×4 / `sample.html` ×1）をネイティブ `text-decoration` + `text-decoration-thickness` + `text-underline-offset` + `text-decoration-color` に置換（不安定機能 `text-decoration-skip-spaces` は opt-in ゲートがあるため不使用）
  3. スクロールバーを `scrollbar-color` / `scrollbar-width: thin`（標準・`html` 指定で継承）に統一し、旧 `::-webkit-scrollbar` はガイドどおり `@supports not (scrollbar-color: auto)` に退避。サム色は WCAG 1.4.11（3:1 以上）準拠のため `rgba(31,42,84,0.16)` → `0.5`（約 3.1:1）へ変更
  4. サイドバー・ドロワーのナビ項目を `div`+`onClick` から `<button type="button">` に置換（キーボード操作・フォーカスリングを獲得）。CSS に button リセット（`display: block; width: 100%; text-align: left` 等）を追加
- **問題なしと確認した箇所**: `BenchTable`（セマンティック table + `aria-sort` + 行のキーボード対応済み）、Canvas 背景3種（`visibilitychange` / `prefers-reduced-motion` 済み）、`index.html`（preconnect / 旧ブラウザ feature-detect 済み）
- **検証**: `modern-web-guidance legacy-scan` が 11 件（修正前）→ **0 件**（修正後）。`npm run build` 成功。puppeteer（`vite preview`・1440px）プローブ 12/12 PASS（`dialog` の `open` / `:modal` / `closedby="any"` / `::backdrop` 描画 / ネイティブフォーカストラップ、Esc 閉じる、背景クリック閉じる（ライトディミット）、nav 10 件が `<button>`、下線 computed `underline` / offset 2px / thickness 1px、scrollbar computed `thin`、JS エラー 0）
- **公開（実施済み 2026-11-16）**: `main` へ `55ee52e` を push。`npm run deploy` は vite 8.3.5 でビルド（249 ms、JS 907.33 kB・gzip 247.16 kB / llm-bench 83.62 kB・gzip 16.25 kB / CSS 27.18 kB・gzip 6.32 kB）後に `publish` へ `569e507` を push（`assets/index-Boggpz0L.js` → `index-PanhVfD5.js`、`assets/index-DJdGyglj.css` → `index-DJCmqzru.css` に置換）
  - https://www.cresome.tech/ が `./assets/index-PanhVfD5.js` を参照し、`index-PanhVfD5.js` / `index-DJCmqzru.css` / `llm-bench-2TWd-VbB.js` の3点がいずれも 200 を返し、旧 `index-Boggpz0L.js` / `index-DJdGyglj.css` が 404 であることを実測確認

### 2026-11-18: ローカルLLMベンチマークのデータ更新（51 → 55 環境）

- **契機**: `DGXSparkLLMEnv` の README が「2026-11-14（Unsloth Dynamic 3.1 GGUF を追加し 27B / Flash-Next で A/B）」節で llama.cpp **b12211** の GGUF 4 環境を追加したため `npm run bench:fetch` を再実行（GitHub 側はシェルで shallow clone して `--wb-dir` を渡す運用。wb2026 README の最終コミットは 2026-11-07、atom2 表ヘッダーは「2026-11-11 時点」のまま）
- **変更**: `llm-bench.json` が 51 → 55 行（atom1: 28→32 / atom2 8→8 / wb2026 15→15）。新規行は `qwen38flashnextgguf`（Flash-Next 125B A6B UD-Q3_K_XL・32.65 T/s → 27 位）・`qwen38ggufq4`（27B UD-Q4_K_XL・29.09 T/s → 31 位）・`qwen38flashnextggufq4`（同 UD-Q4_K_XL・ctx 65,536・27.92 T/s → 32 位）・`qwen38gguf`（27B UD-Q8_K_XL・21.45 T/s → 35 位）。既存行の性能値はすべて不変で、順位は新規 4 行の挿入分だけシフト。記事 lead の「みどころは～」段落を刷新（UD-Q4_K_XL は FP8 比 decode +49.9%・PPL 1.9379→1.8687、Flash-Next UD-Q3_K_XL は現用 EXL3 4.05bpw 比 −31% で現用維持、GB10 の統合メモリ上限で MTP/mmproj/ctx 262,144 を同時ロード不可）、記事日を 2026-11-18 に更新、本 README の記事説明を「55 環境」に更新
- **補正（抽出ロジックは変えず JSON 側で運用。詳細は [ARTICLES.md](./ARTICLES.md) の該当項）**: ① `qwen38flashnextgguf` はセル「32.65 T/s（EXL3 4.05bpw 47.33 T/s 比 −31%）」を「平均」の無いセルの最大値採用で `parseRate` が 47.33 と読むため、生成後に 32.65 へ補正（順位 22→27） ② README の「測定日」注記に名前が並ばない節は全環境注記の 2026-09-24 が塗られるため、新規 GGUF 4 行と対照の `qwen38flashnextexl3_4p05` → 2026-11-14、11-10 再計測節の 6 行 → 2026-11-10、`ripplead` / `rippleexl3` → 2026-11-09、`nanbeige43` / `nanbeige43nospec` → 2026-11-01、`rippleexl3d` → 空欄 ③ 備考列 `note` を初投入（6 行: GGUF 4 行の A/B 条件、`Muse` のエンジン版表記訂正「表は b12233 / 本文で実測 b12211 と明記」、`rippleexl3d` の未計測）。MODEL_IDS は README に HuggingFace の提供者名表記が無いため追加なし（推測で埋めない運用）
- **検証**: `npm run build` 成功（JS 907.45 kB・gzip 247.28 kB / llm-bench 90.17 kB・gzip 17.66 kB / CSS 27.18 kB・gzip 6.32 kB）、dist に `192.168` が 0 件。puppeteer（`vite preview`・1440px）で `nav-sub = 2026-11-18`・`article-date = 更新日 2026-11-18`・lead 2 段落・表 55 行・「55 環境（データ生成日 2026-11-18）」・`tableW/scrollW = 1591 / clientW = 842`・`.reveal` の opacity 0 が 0 件、**全 55 行**を逐一行クリックしてポップアップの decode / prefill / 計測日 / 備考と表の数値を JSON と突合 → ALL PASS（fails 0・js errors 0）

- **公開（実施済み 2026-11-18）**: `main` へ `1632032` を push（`4174568..1632032`）。`npm run deploy` は vite 8.3.5 でビルド（265 ms、JS 907.46 kB・gzip 247.29 kB / llm-bench 90.17 kB・gzip 17.66 kB / CSS 27.18 kB・gzip 6.32 kB）後に `publish` へ `114a3e7` を push（`assets/index-PanhVfD5.js` → `index-DP9MC_XS.js`、`assets/llm-bench-2TWd-VbB.js` → `llm-bench-DfakerMF.js` へ置換、CSS は `index-DJCmqzru.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-DP9MC_XS.js` を参照し、`index-DP9MC_XS.js` / `index-DJCmqzru.css` / `llm-bench-DfakerMF.js` の 3 点がいずれも 200、旧 `index-PanhVfD5.js` / `llm-bench-2TWd-VbB.js` は 404 を実測。配信された llm-bench チャンク（71,985 B）の内部で `rank` が 55 件（最大 55）・`generatedAt = 2026-11-18`・`atom1:qwen38flashnextgguf` の decode **32.65**（JSON 補正値）と計測日 2026-11-14・`atom1:Muse` の計測日 2026-11-10・「UD3.1 GGUF A/B」備考 3 件を確認、`192.168` は 0 件

### 2026-12-18: ローカルLLMベンチマークのデータ更新（14 → 27 環境・WSL 環境の実機移植）

- **契機**: WSL2（Core Ultra 7 2026 機）で運用していた LLM 環境を実機（Ubuntu 26.04.1 LTS + AMD Ryzen 9 9950X 128GB + RTX 5090 32GB・Gitea `verdandi-llm`）へ移植し、4 台目の `LLMBENCHMARK.json` が公開された。実機は basalt 0.8.0 / Strata 0.2.33 / llama.cpp b13391 / ExLlamaV3 1.7.4 へ更新済みのため、`npm run bench:fetch` を再実行
- **変更**: `llm-bench.json` が 14 → 27 行（atom1 4→6 / atom2 3 / wb2026 7→9 / verdandi 9）。**WSL 機の測定記録は消さずに残した**（wb2026 の 7 → 9 行はそのまま残存し、実機は別機種として追加）。首位は実機の decode **1,154.9 T/s**（Qwen4-35B-A3B mlfix / basalt 0.8.0）、prefill 首位も実機の **41,680.4 T/s**
- **検証機呼称の変更**: OS 表記の `Ubuntu` が 3 台で重複するため GPU で書き分け、`Ubuntu` → **`Ubuntu(R9700)`**、実機を **`Ubuntu(RTX5090)`**、WSL 機は **`WSL`** のまま（`MACHINES[].machineShort` / `label` の差し替え + 再生成のみ）
- **公開バンドルの衛生（生成スクリプトに追加）**: `scrubInternalNames()` を新設し、`verdandi`（社内機種名）・`atom1` / `atom2` / `wb2026`（機種キー）・環境設定リポジトリ名・ランチャー名（`basaltQ4` / `swift40` 等）を備考等の自由記述から文言へ置換。`id` / `machineKey` / `machines[].key` の採番を公開向け短称へ変更（社内キーが JSON に残っていた）。`ENGINE_NAMES` に `Infernix` を追加。`HuggingFace` が文字列「なし」の自建 pack 行は `modelId = null` 化（HF リンクが `https://huggingface.co/なし` になるのを防止）
- **記事本文**: lead のみどころを 2026-12-18 版に刷新、測定条件欄は機種ごとに測定式が違う旨へ更新（実機は約 3,567 tok 入力 / 256 tok 出力・7 ラウンド × 2 の中央値）、`index.js` の記事を 2026-12-18、`summary` を 4 台に更新
- **検証**: `npm run build` 成功（JS 906.91 kB・gzip 247.49 kB / llm-bench 79.52 kB・gzip 26.37 kB）。`dist/assets/*.js+css` の固有名詞スキャン（`192.168` / `gitadmin` / `whitebear` / `verdandi` / `atom1` / `atom2` / `wb2026` / `WSL-llm` / `Atom2LLM` / `DGXSparkLLMEnv` / `AI TOP ATOM` / `GIGABYTE` / ランチャー名）= **0 件**。puppeteer（`vite preview`・1440px）で `nav-sub` と「更新日 2026-12-18」、表 27 行、検証機 4 表記、メモリ凡例 4 件、記事 DOM の固有名詞 0 件、**全 27 行**を逐一行クリックしてポップアップ（検証機 / decode / prefill / TTFT / 量子化 / 推論エンジン / 計測日 / 備考 / ctx / 投機）を JSON と突合 → **ALL PASS**（fails 0・js errors 0・`.reveal` opacity 0 が 0 件）
- **公開（実施済み 2026-12-18）**: `main` へ `2142344` を push（`1b3457c..2142344`）。`npm run build` 済み（vite 8.3.5・275 ms、JS 906.91 kB・gzip 247.49 kB / llm-bench 79.52 kB・gzip 26.37 kB / CSS 26.13 kB）の dist を `node scripts/deploy.mjs` で publish worktree へ投入し、`publish` へ `b572173` を push（`assets/index-DrK2xXm6.js` → `index-FTfwiusR.js`、`assets/llm-bench-DxTs3gXT.js` → `llm-bench-CoX7Z0dm.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ の `index.html`（2,359 B）が `./assets/index-FTfwiusR.js` を参照（反映 約20〜40 秒）。`index-FTfwiusR.js` / `index-BdiVh5nm.css` / `llm-bench-CoX7Z0dm.js`（58,499 B）が 200、旧 `index-DrK2xXm6.js` / `llm-bench-DxTs3gXT.js` / `index-DJCmqzru.css` が 404 を実測
  - 配信チャンク内部は `rank:` **27 件**（`rank:28` 0 件）・`generatedAt = 2026-12-18`・`1154.9` / `41680.4` / `808.1`・検証機 `Ubuntu(RTX5090)` 31 / `Ubuntu(R9700)` 16 / `DGX Spark` 22 / `WSL` 67・`Infernix` 5・`port <番号>` 0 件。固有名詞 grep（`192.168` / `gitadmin` / `whitebear` / `verdandi` / `atom1` / `atom2` / `wb2026` / `WSL-llm` / `Atom2LLM` / `DGXSparkLLMEnv` / `AI TOP ATOM` / `GIGABYTE` / `cliclie` / ランチャー名）は **index.html・main JS・llm-bench チャンクとも 0 件**
  - puppeteer を本番へ向けて再実行（`BASE_URL=https://www.cresome.tech`）→ 表 27 行・全 27 行クリック突合 → **ALL PASS**（fails 0・js errors 0）

### 2026-12-19: ローカルLLMベンチマークのデータ更新（27 → 29 環境）

- **契機**: 2 台の内部機種名を `whitebearatom1 → Urd` / `whitebearatom2 → Skuld` へ変更し、各環境設定リポジトリの `LLMBENCHMARK.json` に2モデルの追加と実機 basalt の更新があったため、`npm run bench:fetch` を再実行
- **変更**: `llm-bench.json` が 27 → 29 行（atom1 6→7 / atom2 3 / wb2026 9 / verdandi 9→10）。新規行は `jesdga/Mistral-5-Nano-Basalt`（basalt 0.9.0・decode 369.2 / prefill 6,183.2 T/s）と `mistralai/NemoChonk-Nano-95B-A7B-Preview`（vLLM フォーク 16916ca8・decode 62.68 / prefill 2,975.89 T/s）。実機の既存 basalt 5 行も 0.9.0 で再測定し、首位は自建 ja-clean の decode **1,186.4 T/s** / prefill **41,762.6 T/s**
- **内部名・公開衛生**: 公開向け呼称は従来どおり維持。`MACHINES[].machine` と `INTERNAL_NAME_MAP` を更新し、旧名・新名を公開 JSON から除外。新規・既存備考の `8098/tcp` と確認済みの裸のポート番号も `該当ポート` へ置換する規則を追加
- **記事本文**: lead を 2026-12-19 版へ更新、`index.js` の記事日を 2026-12-19 に更新
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.16 kB・gzip 247.13 kB / llm-bench チャンク 87.20 kB・gzip 28.59 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**
- **公開（publish ブランチ）**: `main` へ `023bf6e` / `4d37c21` を push。`npm run deploy` で `publish` へ `b353ec5` を push（最終版: `assets/index-Dx2AtVjU.js` / `llm-bench-BbJlco58.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-Dx2AtVjU.js` を参照し、`index-Dx2AtVjU.js` / `index-BdiVh5nm.css` / `llm-bench-BbJlco58.js` が 200 を返すことを確認
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-19、表 29 行、掲載件数 29 環境（データ生成日 2026-12-19）、新規2モデル、先頭行 decode 1,186.40 / prefill 41,762.60、詳細ポップアップ basalt 0.9.0 を確認。ページ・ポップアップの固有名詞・確認済みポート番号スキャン = **0 件**、JS errors = 0

### 2026-12-21: ローカルLLMベンチマークのデータ更新（29 → 28 環境）

- **契機**: 各環境設定リポジトリの `LLMBENCHMARK.json` に実機の再測定と正本変更があったため、`npm run bench:fetch` を再実行
- **変更**: `llm-bench.json` が 29 → 28 行（atom1 7 / atom2 3 / wb2026 9 / verdandi 9）。実機は 10→9 行で、正本から2行が外れ、新規1行 `meta-models/Muse-Glimmer-1.5-30B` を追加。WSL 機の測定記録は維持
- **エンジン更新**: 実機の掲載 basalt 5 行を 0.10.0 で再測定。首位は Qwen4-35B-A3B NVFP4 mlfix の decode **1,181.1 T/s** / prefill **41,656.9 T/s**、2 位は Muse-Glimmer-1.5-30B の decode **1,027.2 T/s**
- **測定条件**: 実機 basalt 0.10.0 系はウォームアップ 1 件除外の 7 サンプル中央値、それ以外の実機行は 7 ラウンド × 2 の 14 サンプル中央値へ、記事の測定条件欄と `data.note` テンプレートを更新
- **記事本文**: lead を 2026-12-21 版へ更新、`index.js` の記事日を 2026-12-21 に更新
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.24 kB・gzip 247.15 kB / llm-bench チャンク 75.38 kB・gzip 25.49 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**。puppeteer（preview・1440px）で全 28 行の表セルと詳細ポップアップを JSON と突合 → **ALL PASS**
- **公開（publish ブランチ）**: `main` へ `dfd10fd` を push。`npm run deploy` で `publish` へ `870dc24` を push（最終版: `assets/index-DUf8KeAb.js` / `llm-bench-DDMk0tTK.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-DUf8KeAb.js` を参照し、新資産3点が 200、旧 `index-Dx2AtVjU.js` / `llm-bench-BbJlco58.js` が 404。配信 JS の固有名詞・ポート番号スキャン = **0 件**
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-21、表 28 行、掲載件数 28 環境（データ生成日 2026-12-21）、先頭行 decode 1,181.10 / prefill 41,656.90、新規 Muse-Glimmer を確認。ページ・ポップアップの固有名詞・確認済みポート番号スキャン = **0 件**、JS errors = 0

### 2026-12-27: ローカルLLMベンチマークのデータ更新（30 → 31 環境）

- **変更**: `llm-bench.json` が 30 → 31 行（atom1 7→8 / atom2 4 / wb2026 9 / verdandi 10）。DGX Spark に NemoChonk-Nano-95B-A7B-Preview の Hibana 0.5.0 を追加し、実機の basalt 5 行を 0.11.0、Strata 2 行を 0.2.44 で再測定。記事日を 2026-12-27、README の記事説明を 31 環境へ更新
- **代表値**: decode 首位は `meta-models/Muse-Glimmer-1.5-30B` の **1,546.1 T/s**、prefill 首位は Qwen4-35B-A3B NVFP4 mlfix の **40,057.02 T/s**。新規 Hibana 版は decode **79.37 T/s** / prefill **5,431.51 T/s**
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.59 kB・gzip 247.31 kB / llm-bench チャンク 93.07 kB・gzip 30.04 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**
- **公開（publish ブランチ）**: `main` へ `278d8cd` を push。`npm run deploy` で `publish` へ `4b634d7` を push（最終版: `assets/index-BiEGQtQ-.js` / `llm-bench-CEPDqi0T.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が新 asset を参照し、新資産3点が 200、旧 `index-DUf8KeAb.js` / `llm-bench-DDMk0tTK.js` が 404。配信 JS/CSS の固有名詞・ポート番号スキャン = **0 件**
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-27、表 31 行、掲載件数 31 環境（データ生成日 2026-12-27）、先頭行 decode 1,546.10 / prefill 40,057.02、新規 Hibana 版を確認。全 31 行クリック突合 → **ALL PASS**（fails 0・js errors 0）

