# 記事セクション（Articles）

右サイドメニューの「記事」から入る、測定記録・技術メモの一覧機能です。
実装は `src/pages/Articles.jsx`（ページ）と `src/data/articles/index.js`（記事登録）、本文は `src/pages/articles/` 配下に置きます。

## 画面構成

| 領域 | 内容 |
|---|---|
| 右サイドメニュー | 「トップ」〜「会社概要」より間隔を広げた「記事」（`.nav-group--spaced`）、直下に記事の最新更新日（`.nav-sub` = `LATEST_ARTICLE_DATE`）。デスクトップ（`Sidebar.jsx`）とモバイルのドロワー（`Drawer.jsx`）で共通描画 |
| 左ペイン | 記事一覧（更新日・タイトル・要約）。クリックで右ペインを切り替え |
| 右ペイン | 選択中記事の本文 |

- 2 列レイアウトは `.articles-layout`（`250px + minmax(0,1fr)`）。横幅 1080px 未満では縦積みに変わります。
- 記事ページだけ `.page-wrap--wide`（`max-width: none`）を当て、本文幅の上限を撤廃しています（ベンチマーク一覧をブラウザ幅に追従させるため）。文章部は `.article-body .lead` / `.article-meta` / `.article-note` に `max-width: 900px` を残し可読性を確保。
- **スクロールフェードインの制約**: `App.jsx` の `.reveal` 走査は初回マウント時のみです。記事切り替えで再生成される領域で `.reveal` を使うと `opacity: 0` のまま固まるため、`.article-body .reveal { opacity: 1; transform: none }` で常時表示にしています。

## 記事の追加手順

1. 本文コンポーネントを `src/pages/articles/` に作成する（例: `LocalLlmBench.jsx`）
2. `src/data/articles/index.js` の `ARTICLES` に登録する
   ```js
   { id: 'unique-id', title: 'タイトル', date: 'YYYY-MM-DD', summary: '一覧に出す一行', Body: Component }
   ```
   `date` が「記事」直下と一覧ペインに表示される更新日付です（新しい順に並ぶ）。
3. メニュー側の変更は不要（`App.jsx` の `PAGES` に `articles` を登録済み）

## データ生成（`scripts/fetch-llm-bench.mjs`）

```
npm run bench:fetch
```

`src/data/articles/llm-bench.json` を生成します。

### データソースは 4 台統一の `LLMBENCHMARK.json`（2026-12-07 移行・2026-12-18 に 4 台目追加）

各環境設定リポジトリの **`LLMBENCHMARK.json`（main ブランチ）** を正本にします。README の表・本文を Markdown 解析する方式は **2026-12-07 に削除済み**です。

| 機種キー | 出典（**社内のみ。記事には書かない**） | 件数（2026-12-27 実測） |
|---|---|---|
| `atom1` | `http://192.168.0.101:3000/gitadmin/DGXSparkLLMEnv/raw/branch/main/LLMBENCHMARK.json` | 8 |
| `atom2` | `http://192.168.0.101:3000/gitadmin/Atom2LLM/raw/branch/main/LLMBENCHMARK.json` | 4 |
| `wb2026` | `http://192.168.0.101:3000/gitadmin/WSL-llm/raw/branch/main/LLMBENCHMARK.json` | 9 |
| `verdandi` | `http://192.168.0.101:3000/gitadmin/verdandi-llm/raw/branch/main/LLMBENCHMARK.json` | 10 |

- 4 台とも `環境`（1 行）+ `LLM別ベンチマーク結果`（配列）の構成で、**13 キーに欠落・追加は 0 件**（2026-11-25 の監査・2026-12-07 の移行実測・2026-12-18 の 4 台目追加時・2026-12-19 の再取得時・2026-12-21 の再取得時・2026-12-27 の再取得時）。
- **2026-12-18 に WSL 環境を実機へ移植した**: これまで `wb2026`（WSL2）で動かしていた LLM 環境を `verdandi`（実機・ネイティブ Ubuntu）へ移した。**記事側の WSL 機の測定記録は消さずに残す**方針で、`wb2026` をソースから外さず `verdandi` を 4 台目として足す（両者は別機種として並ぶ）。
- **リポジトリ側は 2026-11-25 → 2026-12-07 の間にスリム化された**（atom1 35→4 / atom2 9→3 / wb2026 14→7）。2026-12-18 時点で atom1 4→6（Infernix 行と VL 行）/ wb2026 7→9（basalt 0.7.2 の再測と Qwen4 派生 2 行）。
- **2026-12-19 の更新**: atom1 6→7（NemoChonk-Nano-95B-A7B-Preview を追加）/ verdandi 9→10（Mistral-5-Nano-Basalt を追加し、既存 basalt 5 行を 0.9.0 で再測定）。
- **2026-12-21 の更新**: atom1 7 / atom2 3 / wb2026 9 / verdandi 9 = 28 行。実機の basalt を 0.10.0 で再測定し、正本から2行が外れ新規1行（Muse-Glimmer-1.5-30B）を追加。
- **2026-12-22 の更新**: atom1 7 / atom2 4 / wb2026 9 / verdandi 10 = 30 行。NemoChonk-Nano-95B-A7B-Preview の Strata 版を Ubuntu(R9700) 機と実機へ追加し、実機の Mistral-5-Nano-Basalt / Swift-1.5-Qwen3.8-Flash-Next-GSQ-RCO-GGUF を再測定。
- **2026-12-27 の更新**: atom1 8 / atom2 4 / wb2026 9 / verdandi 10 = 31 行。DGX Spark に NemoChonk-Nano-95B-A7B-Preview の Hibana 版を追加し、実機の basalt 5 行を 0.11.0、Strata 2 行を 0.2.44 で再測定。
- 旧 GitHub `cliclie/Whitebear2026-WSL2` は 2026-11-07 で停止（archived）で、2026-11-08 以降は Gitea の `WSL-llm` が正本。
- **README 解析ロジックは 2026-12-07 に削除**（`buildSummaryRows` / `buildAtom2Rows` / `buildWslRows` / `extractTable` / `extractMeasuredDates` / `headerDate` / `parseRate` / `parseSize` / `sumWeighted` / `MODEL_IDS` 等）。`parseEngine` は残して継続使用（推論エンジンの engine / engineVersion 分割）。
- **ビルド時スナップショット方式**は不変: 公開サイトから社内 IP を実行時に叩かず、生成 JSON をコミットしてバンドルに焼き込みます。

#### `環境`（機種ごと 1 行。値は 2026-12-27 実測）

| キー | atom1 | atom2 | wb2026 | verdandi | 生成 JSON への反映 |
|---|---|---|---|---|---|
| `OS` | Ubuntu 24.04.5 LTS（aarch64 / ARM） | Ubuntu 26.04 | Ubuntu 26.04.1 LTS（WSL2） | Ubuntu 26.04.1 LTS | `machines[].os` / 行の `os` |
| `CPU` | ARM Cortex-X925 10コア + Cortex-A725 10コア（計20コア・最大3.9GHz） | Intel Core i9-12900KF | Intel Core Ultra 7 270K Plus | AMD Ryzen9 9950X | `machines[].cpu` / 行の `cpu` |
| `GPU` | NVIDIA GB10（Blackwell・sm_121・CUDA 13.0・ドライバ 580.196.07） | AMD Radeon AI PRO R9700 32GB（gfx1201 / RDNA4） | NVIDIA GeForce RTX 5090 32GB | NVIDIA GeForce RTX 5090 | `machines[].gpu` / 行の `gpu` |
| `RAM(GB)` | **121** | **32** | **96** | **128** | 素直には反映しない。`ram` は www 側表記（下記） |
| `VRAM(GB)` | （キー無し＝統合メモリ） | 32 | 32 | 32 | `memoryKind`（`VRAM` / `統合メモリ`）の判定に使う |
| `メモリ使用量の注記` | あり | あり | **キー無し** | **キー無し** | `machines[].memoryNote`（無い場合は www 側 `MACHINES[].memoryNote` にフォールバック） |

- `RAM(GB)` は 4 台で定義が違います（atom1 は総量 121.6GB 基準の実測値、wb2026 は**ホスト搭載の 96GB**、verdandi は搭載 128GB）。一覧の「搭載RAM」列は 2026-12-07 に削除済みのため、ポップアップの「搭載RAM」行と `machines[].ram` は **www 側表記**（`MACHINES[].ram`: `128GB（CPU/GPU 共有）` / `32GB` / `86GB（WSL 割当）` / `128GB`）を使います。86（WSL 割当）と 96（ホスト搭載）の食い違いは未解決のまま
- `メモリ使用量の注記` は有る機種（atom1 / atom2）はそのまま反映します（atom1 の注記には「稼働時のホスト実測使用量（総 121.6GB − MemAvailable）」という定義と測定条件の文が含まれる）。無い機種（wb2026 / verdandi）は www 側の文にフォールバック — verdandi は「実測 VRAM（32GB 中・bench 中の nvidia-smi / metrics 実測）」（実機の備考が nvidia-smi と `/metrics` の両方を使うため）
- **`環境` には機種名がありません。** 公開向けの呼称は記事側で持つ（下記「公開してはいけない内部固有情報」参照）。

#### `LLM別ベンチマーク結果`（13 キー・全機種共通）

| JSON キー | `llm-bench.json` 側 | 変換・注意点 |
|---|---|---|
| `モデル名` | `model` | そのまま。31 件すべて値あり（2026-12-27） |
| `HuggingFace` | `modelId` | `https://huggingface.co/` を接頭除去して `提供者/モデル名` にする（表示は `BenchTable.jsx` が再接続）。**2026-12-18**: 自建 pack 行は値が文字列「なし」で入るため、`提供者/モデル名` 形に収まらないものは `null` へ落す（一覧の HF リンクが `https://huggingface.co/なし` になるのを防止。現行 null 1 件 = WSL 機の Qwen4-35B-A3B-ja-clean 1 行）。`modelId` が null の行はモデル名列でモデル名へフォールバック |
| `重み名` | `weights` | そのまま |
| `量子化` | `quantum` | **実装済み**: 詳細ポップアップの行として追加（2026-12-07。一覧列は増やさない） |
| `重みサイズ(GB)` | `weightSize` | そのまま。null は 1 件（atom1 の Hibana 行。理由を備考に記載） |
| `推論エンジン` | `engine` / `engineVersion` | `parseEngine()` で分割。`ENGINE_NAMES` に `basalt` / `hipfire` / `Hibana` を追加済み（2026-12-07）。`engineText` フィールドは削除（ポップアップの「推論エンジン」行は `engine` を使用） |
| `投機実行` | `speculative` | **実値が入る**（詳細ポップアップの「投機デコード」）。null は「—」表示 |
| `prefill(tok/s)` | `prefill` | 数値を直接。`prefillText` は `"<値> T/s"`（null → 「—」） |
| `decode(tok/s)` | `decode` | 数値を直接。`decodeText` も同じ。この降順で `rank` を採番（null は末尾） |
| `TTFT(s)` | `ttft` | **実装済み**: 詳細ポップアップの行として追加（2026-12-07。一覧列は増やさない）。31 件中 26 件に値（null 5 件: Ubuntu(R9700) の hipfire / clef / VL、WSL 機と実機の clef）。`ttftText` は `"<値> 秒"` |
| `メモリ使用量(GB)` | `memory` | そのまま。定義は `環境` の注記に依存（atom1 は「総量 − MemAvailable」＝使用量。**README 時代の「アイドル時 MemAvailable（空き）」から反転している**）。2026-12-07 以降、凡例はリポジトリの注記文をそのまま使う |
| `計測日` | `measuredAt` | `yyyy/mm/dd` → `yyyy-mm-dd` に正規化（一覧の表示・ソートは ISO）。null → `''`（空欄） |
| `備考` | `note` | **実装済み**: `ctx <数値>` を `context` に抽出、`port <番号>` と `<番号>/tcp` / `<番号>/udp` は生成時に除去・置換（「A / port N / B」「・port N」「. port N」の 3 パターンに加え、2026-12-19 にポート/プロトコル表記を追加）。`**` 等の Markdown 装飾の残骸は `stripMd` で除去 |

#### 生成手順と失敗時の挙動

- `node scripts/fetch-llm-bench.mjs`（`npm run bench:fetch`）。オプション `--out <path>`（既定は `src/data/articles/llm-bench.json`）
- 4 台とも Gitea の匿名 HTTP（`/raw/branch/main/LLMBENCHMARK.json`）
- 失敗時（**既存 JSON を保持して非ゼロ終了**）: JSON がパースできない／`環境`・`LLM別ベンチマーク結果` が無い／`環境` に OS・CPU・GPU・RAM(GB) が無い／13 キーに欠落がある／配列が 0 件
- 生成直後の台数チェック: **atom1 8 / atom2 4 / wb2026 9 / verdandi 10 = 31 件**（2026-12-27 の期待値。2026-11-25 時点の 35/9/14=58 件からリポジトリ側がスリム化され、2026-12-07 に 14 件、2026-12-18 の実機追加で 27 件、2026-12-19 の2モデル追加で 29 件、2026-12-21 の実機再測・正本変更で 28 件、2026-12-22 の Strata 版追加で 30 件、2026-12-27 の Hibana 版追加で 31 件。リポジトリ側で増減したら期待値も更新する）
- `main()` は直接実行時のみ走り、パース関数は export しているので単体で検証できます
- 記事の遅延読み込み: JSON は `src/data/articles/useBench.js` の動的 `import()` で取得します（別チャンク ≈93 kB / gzip 30.0 kB。静的 import だと three.js 由来のメインバンドルに載る）。**2026-12-07 に読み込み競合を修正**: 旧実装は effect ごとの `listeners` 集合 + import 解決時の `finally` 削除使っていたため、StrictMode の効果二重実行と複数コンポーネント（記事本文と一覧）の購読が絡んで `setData` が取りこぼされ、dev 環境で「ベンチマークデータを読み込んでいます…」のまま固まる事象が間欠的に発生していた。モジュールレベルの単一 pending promise + 購読ごとの alive フラグに置き換えた（本番ビルドは StrictMode の二重実行が無いため従来も顕在化しない）

#### 手動運用（`note` / `measuredAt`）

- **JSON 統一により `備考` と `計測日` は各リポジトリ側の `LLMBENCHMARK.json` にあります。** 旧 README 解析で必要だった www 側の手動補正（`patch-bench.mjs` / `patch-bench-20261125.mjs` の FIX、全環境注記の 2026-09-24 塗り、`qwen38flashnextgguf` の decode 47.33 誤読など）は**すべて不要になります**。
- 計測日の直しが要る場合は、www 側の JSON をいじらず**リポジトリ側の `計測日` を直す**（正本を一箇所にする）。
- www 側に残す手動運用は「公開向けの言い換え」（wb2026 フォールバックの `machines[].memoryNote`、`note`（記事下部の注記文）、`ram` の表記）だけです。旧来の「既存 JSON の行 `note` / `measuredAt` を常に維持する」ロジックは 2026-12-07 の README 解析廃止に合わせて削除しました（正本はリポジトリ一箇所）。
- 記事下部の注記文（`data.note`）は自動生成しないので、測定条件が変わったときに手で更新します。「WSL 機の Strata 系は別条件（bench_strata.py r7・256 tok 出力・median、prefill は 3.5K prompt）」という**JSON に無い条件**の文は移行後も残す必要があります（2026-12-07 に「README の」の表現だけを除去）。`data.note` テンプレートは同日に LLMBENCHMARK.json 由来の文言へ更新済み。
- **`data.note` に実在していた機種名（`Whitebear2026`）は 2026-12-07 に公開向け呼称「WSL 機」へ置換済み**（`fetch-llm-bench.mjs` の `data.note` テンプレートも同じ置換済み）。今後の書き換え時も公開向け呼称（`DGX Spark` / `Ubuntu(R9700) 機` / `WSL 機` / `Ubuntu(RTX5090) 機`）へ寄せること。**実機は「実機」または `Ubuntu(RTX5090) 機` と書き、`verdandi` とは書かない**（`data.note` テンプレートは 2026-12-18 に 4 台版・機種ごとの測定式を明記）

### 出典 URL と「検証機」行

`fetch-llm-bench.mjs` 冒頭の **`PUBLISH_SOURCE_URL`**（既定 `false`）で制御します。`false` のあいだは生成 JSON・画面のいずれにも社内アドレス（`192.168.0.101`）やリポジトリ URL を含めません。

**記事の「出典」行は 2026-12-07 に廃止し、「検証機」行（`machines[].label` の 4 表記。下記「機種の呼称」参照）へ置き換えました。** `sources` 配列も JSON・生成出力から削除済みです。`PUBLISH_SOURCE_URL = true` をにしても影響するのは `rows[].sourceUrl`（詳細ポップアップの出典行。既定では非表示）と `machines[].url` だけで、記事本文には出ません。

**JSON 統一後も既定は `false` のままにします**（`LLMBENCHMARK.json` の URL がそのまま社内 Gitea の URL なため）。

## 公開してはいけない内部固有情報 ★

`ARTICLES.md` 自体は社内ドキュメントなので固有情報を書いてよいです。
**公開されるのは記事本文（`LocalLlmBench.jsx`）と一覧・詳細ポップアップ（`llm-bench.json`）だけ**だと心得てください。

| 種類 | 書いてはいけない語（現在の残存状況は各注記参照） |
|---|---|
| コンピュータ名・機種名 | `AI TOP ATOM` / `WhitebearATOM1` / `whitebearatom1` / `Urd` / `GIGABYTE` / `whitebearatom2` / `Skuld` / `Whitebear2026` / **`verdandi`**（2026-12-07 に記事・JSON から除去。2026-12-19 に内部名を `whitebearatom1 → Urd` / `whitebearatom2 → Skuld` へ変更したが、公開名は従来どおり `DGX Spark` / `Ubuntu(R9700)` / `WSL` / `Ubuntu(RTX5090)`） |
| 機種キー（`MACHINES[].key`） | `atom1` / `atom2` / `wb2026` / `verdandi`。**2026-12-18 まで `rows[].id`・`rows[].machineKey`・`machines[].key` にそのまま出ていた**（`wb2026:6` 等）。生成スクリプトの採番を公開向け短称（`WSL:6` 等）へ変更し、生成 JSON・dist とも 0 件 |
| 環境設定リポジトリの情報 | `gitadmin`、`DGXSparkLLMEnv` / `Atom2LLM` / `WSL-llm` / **`verdandi-llm`**、`cliclie`、Gitea の URL・パス（**公開バンドルでは 0 件** — 2026-12-07 の JSON 統一で `engineText` / `raw` が消え、lead の書き直しで `Gitea` / `WSL-llm` 言及も除去済み） |
| 社内アドレス・ポート番号 | `192.168.*`、`port 8xxx` / 確認済みの裸のポート番号 / `<番号>/tcp`（`備考` 原文には入っている。生成時に `port <番号>` を除去し、ポップアップの「API ポート」行も描画しない） |
| ローカルパス・ユーザー名 | `C:\…`、`D:\cresome.tech\…`、`/home/…`（`備考` の `bench/2026-12-07*/` のようなリポジトリ相対パスはローカルパスではないため残す） |
| ランチャー名・社内命名 | `strataQ3` / `qwen38flashnextexl3_4p05` / `swift40` / **`basaltQ4`** / **`basaltQ4ML`** / `config-swift40.yml` など（**2026-12-07 に除去** — `rows[].launcher` / `raw` フィールド廃止・lead の書き直しで一覧・記事ページとも 0 件。**2026-12-18**: 実機・WSL 機の `備考` 原文に `basaltQ4` 等が復活したため、生成時置換 `scrubInternalNames()` に追加） |

**2026-12-18 に生成側へ `scrubInternalNames()` を追加**（`scripts/fetch-llm-bench.mjs`）。`scrubLocalAddr()`（`192.168.*` → 「LAN 限定」）の直後に、行の自由記述欄（`model` / `weights` / `quantum` / `speculative` / `note` / `os` / `cpu` / `gpu`）と `machines[].memoryNote` だけへ適用します（`id` / `machineKey` / `machine` は www 側管理なので適用しない）。`verdandi-setup`（環境設定スクリプトのディレクトリ名）→「環境設定スクリプト」、`verdandi` →「実機」、機種キー → 公開向け短称、リポジトリ名 →「環境設定リポジトリ」、ランチャー名 →「対照環境」の順（**長い語から置換**）。`bench/2026-12-07*/` のようなリポジトリ相対パスはローカルパスではないため従来どおり残します。2026-12-19 は内部名変更（`whitebearatom1 → Urd` / `whitebearatom2 → Skuld`）に伴い `Urd` / `Skuld` も置換対象に追加し、備考の `<番号>/tcp` / `<番号>/udp` も「該当ポート」へ置換します。

### 機種の呼称（検証機: `machines[].short` と `machines[].label`）

`LLMBENCHMARK.json` の `環境` には機種名がありません。**公開向けの呼称は www 側で管理**します。旧社内機種名（`AI TOP ATOM` / `whitebearatom2` / `Whitebear2026`）は **2026-12-07 に下記へ置換済み**、**2026-12-18 は OS 表記の `Ubuntu` が 3 台で重複するため GPU で書き分け**ました（`Ubuntu` → `Ubuntu(R9700)`、実機 = `Ubuntu(RTX5090)`、WSL 機は `WSL` のまま）。2026-12-19 のホスト名変更（`whitebearatom1 → Urd` / `whitebearatom2 → Skuld`）は内部名のみで、上記公開向け呼称は維持します。

| 機種キー | `MACHINES[].machineShort` → `machines[].short` / `rows[].machine`（一覧「検証機」列・測定環境・メモリ凡例・ポップアップ） | `MACHINES[].label` → `machines[].label`（記事「検証機」行） |
|---|---|---|
| `atom1` | `DGX Spark` | `DGX Spark (GB10 128GB)` |
| `atom2` | **`Ubuntu(R9700)`** | `Ubuntu(R9700) (26.04.1 LTS + Core i9-12900F 32GB + AMD R9700 32GB)` |
| `wb2026` | `WSL` | `WSL (Core Ultra7 270K Plus 96GB + RTX5090 32GB)` |
| **`verdandi`** | **`Ubuntu(RTX5090)`** | `Ubuntu(RTX5090) (26.04.1 LTS + Ryzen9 9950X 128GB + RTX5090 32GB)` |

- 記事本文（lead・測定条件・記事下部の note）では機を `DGX Spark` / `Ubuntu(R9700) 機` / `WSL 機` / `Ubuntu(RTX5090) 機`（または「実機」）と表記します。
- **`machines[].key` / `rows[].id` / `rows[].machineKey` も 2026-12-18 から公開向け短称を採番**（`WSL:6` など）。社内機種キー（`wb2026` 等）が公開 JSON に漏れるため、`MACHINES[].key`（社内キー）は採番に使いません。React の `key` は `machines[].short` 受け
- `machines[].name`（社内機種名）と `sources` 配列は **2026-12-07 に JSON と生成出力から削除**しました（公開バンドルに固有名詞として混入していたため）。`fetch-llm-bench.mjs` の `MACHINES[].machine`（社内名）は参考用として残しますが、出力には含めません。
- 呼称を再変更するときは `MACHINES[].machineShort` / `label` を差し替えて `npm run bench:fetch` を実行するだけでよい — JSON 統一（2026-12-07）以降、`machines[].short` / `label` と全行の `machine` はスクリプトがリポジトリから直接出力するため、JSON の手動書き換えは不要（旧 `patch-bench` FIX → JSON 側機種名置換の順で作業する手順は廃止）
- `data.note`（記事下部の注記文）と `LocalLlmBench.jsx` の lead・測定条件欄に機種名が直書きされている箇所は手での書き直し（2026-12-07 に上記呼称へ更新済み）

### みどころ（`lead` 段落）の書き方

- 機は `DGX Spark` / `Ubuntu(R9700) 機` / `WSL 機` / `Ubuntu(RTX5090) 機`（実機は「実機」でも可）と書く。旧社内機種名・変更後の内部名（`AI TOP ATOM` / `whitebearatom1` / `Urd` / `whitebearatom2` / `Skuld` / `Whitebear2026` / **`verdandi`**）を**本文に一切出さない**
- リポジトリは名指しせず「各環境の設定リポジトリ」のように書く（`WSL-llm` 等のリポジトリ名や `Gitea` 等のプラットフォーム名を出さない）
- 数値は JSON の実測値だけを引用する（`decode` / `prefill` / `TTFT`）。生成 JSON に無い値を書き足さない
- 「測定条件」欄は JSON の `環境.メモリ使用量の注記` と同じ条件文を使い、機種差はここに寄せる

### 公開前チェックリスト（`npm run build` 後・必須）

```powershell
# dist の JS に固有情報が 0 件であること
Select-String -Path dist\assets\*.js -Pattern '192\.168|gitadmin|whitebear|AI TOP ATOM|DGXSparkLLMEnv|Atom2LLM|WSL-llm|verdandi|cliclie|GIGABYTE|atom1|atom2|wb2026|basaltQ4|swift40|Urd|Skuld|\d{2,5}/(tcp|udp)|\b(?:5001|8013|8016|8035|8036|8037|8038|8092|8093|8096|8098)\b'
```

- 0 件を確認してから公開します。生成直後に `src/data/articles/llm-bench.json` へ同じ語が無いことも確認してください
- `scrubLocalAddr()` は `192.168.*` を「LAN 限定」に置換しますが、**機種名・リポジトリ名は置換しません**（記事側の文章と `machines[].short` / `label` で消す）
- **2026-12-07 実測**: 旧社内機種名（`AI TOP ATOM` / `whitebear` / `Whitebear` / `GIGABYTE`）・`WSL-llm`・`Gitea` は `llm-bench.json`・記事ソース（`LocalLlmBench.jsx` / `BenchTable.jsx` / `BenchDetailModal.jsx`）・描画ページ（puppeteer で記事全体をスキャン）のいずれも **0 件**になった
  - **残る既知の固有情報は JSON 統一移行（2026-12-07）ですべて解消**: `Atom2LLM`（`wb2026:clef` の `engineText` / `raw` 由来）→ フィールド廃止で 0 件、ランチャー名（`rows[].launcher` / `raw`）→ 廃止、lead の除外環境名（`swift40` 等）→ 書き直しの各 0 件。社内機種名（`MACHINES[].machine`）は生成 script 内の参考用としてのみ残存（出力に含めない）
  - `npm run build` 後の `dist` 実測（2026-12-07・移行後）: `192.168` / `gitadmin` / `cliclie` / 旧機種名（`whitebear` / `AI TOP ATOM` / `GIGABYTE` / `WhitebearATOM`）/ `WSL-llm` / `DGXSparkLLMEnv` / `Atom2LLM` / ランチャー名（`strataQ3` / `swift40`）= **すべて 0 件**（2026-11-25 実測は旧機種名 39+27・`Atom2LLM` 2・`WSL-llm` 2 件だった）

## 記事本文の更新手順

1. `npm run bench:fetch` を実行し、台数を確認する（2026-12-27 の期待値: atom1 8 / atom2 4 / wb2026 9 / verdandi 10 = **31 件**）
2. `src/data/articles/llm-bench.json` を確認する
   - `machines[].short` / `label` が公開向け呼称になっているか（旧社内機種名・機種キーが出ていないか。「機種の呼称」節参照）
   - `machines[].memoryKind`（`VRAM(GB)` の有無で判定）/ `memoryNote`（リポジトリの注記優先・wb2026 と verdandi は www 側フォールバック）が `環境` JSON の定義と合っているか（**atom1 は使用量**）
   - `note`（記事下部の注記文）が現在の測定条件を書いているか（Strata 系の別条件は JSON に無いので残す）
   - `machines[].url` が `null`（`PUBLISH_SOURCE_URL = false`）か。`sources` 配列は存在しないこと（2026-12-07 に削除）
3. `src/pages/articles/LocalLlmBench.jsx` の `lead`（みどころ）を書き換える。**固有情報を書かない**（上の禁止語表を参照）。`測定環境` / `測定条件` / `掲載件数` / `検証機` の 4 行は `bench` から自動で出ます（`検証機` は `machines[].label`）
4. `src/data/articles/index.js` の `date` を更新日にする（サイドメニュー「記事」直下と一覧ペインの日付はこれに追随）
5. `npm run build` → 公開前チェックリスト（`dist` の grep が 0 件）→ 公開

### 記事に引用できる数値（2026-12-27 の JSON から抽出）

- 掲載 **31 件**（DGX Spark 8 / Ubuntu(R9700) 4 / WSL 機 9 / Ubuntu(RTX5090) 10）。モデル ID は 19 種（自建 pack `cresome/Qwen4-35B-A3B-ja-clean` は HuggingFace 欄が「なし」＝`modelId` null 1 件）、推論エンジンは 10 系統（TabbyAPI + ExLlamaV3 / ExLlamaV3 / Infernix / Hibana / llama.cpp / hipfire / vLLM-Radiance / vLLM / Strata / basalt）
- **decode 上位**: 1,546.1 T/s（Muse-Glimmer-1.5-30B / basalt 0.11.0・実機・計測 12-24）→ 1,081.8（Qwen4-35B-A3B NVFP4 mlfix / basalt 0.11.0・実機・計測 12-24）→ 808.1（自建 ja-clean / basalt 0.7.2・WSL 機）→ 792.6（Qwen4-35B-A3B / basalt 0.7.2・WSL 機）→ 743.0（Qwen4-35B-A3B NVFP4 mlfix / basalt 0.7.2・WSL 機）
- **prefill 首位**: 40,057.02 T/s（Qwen4-35B-A3B NVFP4 mlfix / basalt 0.11.0・実機・計測 12-24）。2 位 28,288.2、3 位 26,803（いずれも WSL 機の Qwen4 系）
- **TTFT**: 31 件中 26 件に実測値（null 5 件: Ubuntu(R9700) の hipfire / VL / clef、WSL 機と実機の clef）、最短 0.09 秒
- 計測日範囲: 2026-10-13 〜 2026-12-26

### みどころ段落の文案（2026-12-27 採用版）

lead は下記（`LocalLlmBench.jsx`）。数値はすべて JSON の実測値（2026-12-27 生成）だけを引用している。

```jsx
<p className="lead">
  みどころは、今回の更新（2026-12-27）で、DGX Spark に NemoChonk-Nano-95B-A7B-Preview の
  Hibana 版を追加し、実機の basalt 5 行を 0.11.0 へ、Strata 2 行を 0.2.44 へ再測定して、
  一覧を 31 環境に更新したことです。WSL 機の測定記録はそのまま残しています。
</p>
<p className="lead">
  実機（Ubuntu(RTX5090) 機）では、Muse-Glimmer-1.5-30B が decode 1,546.1 T/s で全件首位、
  Qwen4-35B-A3B の NVFP4 mlfix が prefill 40,057.02 T/s で全件首位です。DGX Spark の新規 Hibana 版は
  decode 79.37 T/s、prefill 5,431.51 T/s、実機の Strata 0.2.44 版（NemoChonk）は decode 442.5 T/s でした。
</p>
```

- 1 段落目（`自社内のローカル環境で…` の lead）はそのまま据え置きで構いません
- 禁止語（`AI TOP ATOM` / `whitebearatom1` / `Urd` / `whitebearatom2` / `Skuld` / `Whitebear2026` / **`verdandi`** / `WSL-llm` など）を 1 文字も入れないこと

## ベンチマーク一覧（記事1）

`src/components/articles/BenchTable.jsx` / `src/components/articles/BenchDetailModal.jsx`

### 列（全6列・すべてソート可能）

順位 / モデル名 / decode (T/s) / prefill (T/s) / CTX / 検証機

**2026-12-07 に 15 列 → 6 列へ削減**（削った列: 重み名 / 使用メモリ (GB) / 機種名→「検証機」へ改名 / OS / CPU / 搭載RAM / 推論エンジン / エンジン版 / 計測日 / 備考。削った列のデータは詳細ポップアップに全部残ります）。

- **モデル名列**: HuggingFace ID（`提供者/モデル名`）を **1 行**で表示（リンク付き。旧: モデル名と ID の2行表示）。`modelId` の無い行（現状 30/31）はモデル名へフォールバックし、両方無い行は 0 件です。ソートも同じ表示値（HF ID → モデル名）で行う
- **数値書式**: decode / prefill は**小数2桁固定表示**（第2位四捨五入・桁区切り・右寄せ（`.bench-num`）。例: `71.2` → `71.20` / `744.965` → `744.97`）。CTX 列はラベル `CTX`・**1024 基準の K/M 表記**（262,144 → `256K` / 1,048,576 → `1M` / 1,000,000 → `976.6K`）。ソートは生数値（`context`）で行う
- **順位**は **decode 降順**で採番（`null` は末尾）— 不変。既定ソートは順位昇順（= decode 降順）
- **JSON 統一で実装済み（2026-12-07）**: `量子化` / `投機実行` / `TTFT` は詳細ポップアップ（`BenchDetailModal.jsx`）の行（一覧の列は増やさない）。`重みサイズ (GB)` もポップアップのみ。列を増やす場合は `min-width: 720px` の下限と `.bench-hint` の「6 列」文言を同時に直すこと
- **固定表示**: ヘッダー行（`position: sticky; top: 0`）と先頭2列（順位 `left: 0`、モデル名 `left: 58px`）。交差部はヘッダーが前（`z-index: 5`）。ヘッダー地色は不透明（`#f3f4f7`）にして、スクロールで下を通過する行が透けないようにしています。
- **幅の追従**: `.bench-table` は `width: 100%` + `min-width: 720px`（旧 1560px を 6 列化に合わせて引き下げ）。`min-width: max-content` にすると列の折返しが無視され、広い画面でも必要幅で固定されたままになるため数値で下限を決めています。1440px 幅（コンテナ 842px）では横スクロールなし
- **ソート**: ヘッダー押下で列切替（`first` が初回方向。性能値・CTX は降順、名称は昇順）、再押下で反転。`aria-sort` を付与。値の無い行（未計測・未記載）は昇降順を問わず末尾。
- **行クリック**で詳細ポップアップ（ネイティブ `<dialog>` + `showModal()`、`closedby="any"` のライトディミット、`Esc` / 背景クリックで閉じる）。**「機種名」行は 2026-12-07 に「検証機」行へ改名**（値は `rows[].machine`＝短称。サブタイトルも短称）。**同日の JSON 統一移行で `量子化` / `TTFT` 行を追加**、「推論エンジン」行は `engine` を使用（`engineText` 廃止）。「API ポート」行と `row.raw`（「出典（環境設定リポジトリの原文表記）」折りたたみ）ブロックは削除した（`備考` 内の `port <番号>` は生成時に除去）。その他の行（OS / CPU / GPU・メモリ / 搭載RAM / モデル名 / HuggingFace ID / 重み名 / 重みサイズ / decode / prefill / コンテキスト・KV / 使用メモリ / エンジンバージョン / 計測日 / 備考 / 投機デコード）は維持

### 数値の代表値ルール

**README 解析時代の抽出ルールは 2026-12-07 に削除済み。** `decode` / `prefill` / `メモリ使用量(GB)` / `重みサイズ(GB)` は JSON の数値を直接使う（リポジトリ側が数値と単位を確定させているため `parseRate` / `parseSize` / `sumWeighted` の正規表現抽出は不要）。

- **順位**は decode の降順で採番（`null` は末尾）— これは不変
- **表示書式（2026-12-07〜）**: 一覧の decode / prefill 列は**小数2桁固定表示**（第2位四捨五入・桁区切り・右寄せ。例: `71.2` → `71.20` / `744.965` → `744.97`。同日のユーザー要望で末尾0も固定）、CTX 列は 1024 基準の K/M 換算（`262,144` → `256K`。数値は `備考` の `ctx <数値>` から抽出）。詳細ポップアップの `decodeText` / `prefillText` / `contextText` はリポジトリの数値をそのまま使う（`744.965 T/s` 等の原値）
- README 時代に発生した誤読（`32.65 T/s（EXL3 4.05bpw 47.33 T/s 比 −31%）` から 47.33 を拾う／`14.2 + 1.4GB` の合算／MiB・GiB 併記／`同上` 継承／`（空き …）` の除去）は、JSON 側が数値と単位を確定させているので構造的に再発しない
- `null` のセルは「—」を出します（推測で埋めない。現行 31 件では `重みサイズ(GB)` 1 件（DGX Spark の Hibana 行）/ `TTFT(s)` 5 件 / `decode`・`prefill` 各 3 件（判定専用・生成ベンチ未実施）が `null`）
- **atom1 のメモリ値は使用量です**（「総量 121.6GB − MemAvailable」。README 時代は MemAvailable の空き量で**定義が反転していた**）。一覧の使用メモリ列と `.bench-mem-kind` は 2026-12-07 に削除済み。記事下部の凡例は移行以降リポジトリの `メモリ使用量の注記` 文をそのまま使っており、詳細ポップアップの「使用メモリ」行（`memoryText`）も同じ定義。書き換え時に古い「空き量」基準の文を混入させないこと

### 計測日と備考の運用

- `measuredAt` は JSON の `計測日`（`yyyy/mm/dd`）を `yyyy-mm-dd` に正規化するだけです。README の「測定日」注記を辿る `extractMeasuredDates` / `headerDate` は 2026-12-07 に削除済み
  - 旧方式で起きていた事故（「全環境一括」注記の 2026-09-24 が後に追加された行へ塗られる／表ヘッダーの日付が全行に適用される／同名再計測が後勝ち）は構造的に発生しません
- `note`（備考）は JSON の `備考` をそのまま使います。www 側の「既存 JSON の `note` を維持する」ロジックは移行とともに削除済み（正本一箇所。直しが要る場合はリポジトリ側を直す）
- `備考` に `port <番号>` が原文で入っています。**公開記事に出さない**ため、生成時に除去します（「A / port N / B」→「A / B」、「・port N」、「. port N」の 3 パターンに加え、`<番号>/tcp` / `<番号>/udp` と確認済みの裸のポート番号）。詳細ポップアップの「API ポート」行も描画しません
- `備考` から `ctx <数値>`（最初の出現）を抽出して `context` に格納します（K/M 換算などの表示層は `BenchTable.jsx`）

## 既知の制限

- **HuggingFace ID は JSON の `HuggingFace` を採用します**（`MODEL_IDS` 手動マップは 2026-12-07 の移行とともに削除済み）。モデル名列は HF ID を1行で出し、**`modelId` の無い行はモデル名へフォールバック**します（現行 31 件で null は 1 件のみ = WSL 機の自建 pack の `cresome/Qwen4-35B-A3B-ja-clean` 1 行。2026-12-18 に「なし」文字列を null 化。推測で埋めない運用は不変）
- **`環境` に機種名がありません。** 公開向け呼称は www 側で持ちます（`MACHINES[].machineShort` / `label` → 「機種の呼称」節。2026-12-18 時点で `DGX Spark` / `Ubuntu(R9700)` / `WSL` / `Ubuntu(RTX5090)`）。
- **atom1 の「使用メモリ」は使用量です**（総量 121.6GB − MemAvailable。README 時代の「空き量」とは定義が反転していた）。一覧の使用メモリ列は削除済みで、記事下部の凡例は移行以降リポジトリの `メモリ使用量の注記` 文をそのまま使用。`data.note` を書く時も空き量基準の文を混入させないこと。
- `RAM(GB)` は wb2026 が **96（ホスト搭載量）**で、掲載済みの「WSL 割当 86GB」と食い違っています。一覧の搭載RAM列は削除済みのため、ポップアップの「搭載RAM」行と `machines[].ram` は www 側表記（`86GB（WSL 割当）`）を継続中。**未解決**。
- `メモリ使用量の注記` を持たない機種（wb2026 / verdandi）のメモリ凡例は www 側で管理します（現行の文: wb2026 =「実測 VRAM（32GB 中）」／verdandi =「実測 VRAM（32GB 中・bench 中の nvidia-smi / metrics 実測）」）。
- `計測日` の `null` は現行 0 件（31 件すべて値あり。旧 atom1 の未計測行はスリム化で消滅）。計測日列は一覧から削除済み（2026-12-07）で、詳細ポップアップに表示されます。
- 数値は各環境の実測集計値です。環境状態が違う値の絶対比較はできないため、一覧・記事本文に注記を置いています。
- 生成 JSON は `scrubLocalAddr()` で `192.168.*` を「LAN 限定」に置換し、**2026-12-18 追加の `scrubInternalNames()` で社内機種名（`verdandi` 等）・機種キー・リポジトリ名・ランチャー名を文言へ置換します**（適用は自由記述欄と `memoryNote` のみ）。`LLMBENCHMARK.json` は 2026-11-25 時点で固有情報 0 件（`bench-json-audit.mjs` で監査）ですが、**機種名・機種キー・リポジトリ名はリポジトリ原文に入る**ため生成側で消します（`verdandi-setup/…` のようなスクリプトパスが備考に実在）。
- 実機（verdandi）と WSL 機は**測定式が違う**ため数値の直接比較はできません（実機は約 3,567 tok 入力 / 256 tok 出力・temperature 0 基準で、basalt 0.11.0 系は 7 ラウンド × 2 の各版 14 サンプル中央値（ウォームアップ除外）、Strata 0.2.44 系は ABBA 2 ペア × 3 ラウンドの各側 6 サンプル中央値（calibration 除外）、Mistral-5-Nano-Basalt の 0.11.0 行は loopback 比較、それ以外は 7 ラウンド × 2 の 14 サンプル中央値、WSL 機は sys により decode 500 / prefill 約 10,800 基準の行と 3.5K prompt 基準の行が混在）。一覧・`data.note` に注記を置いています。実機行の備考は移植前後の対測値を文中に持つ（記事 lead で引用してよいのは JSON の数値欄だけ）。
- README 解析時代の「表ヘッダー名の変更で抽出失敗」「wb2026 の本文抽出が静かに壊れる」問題は消えます。**置き換わる失敗モードは JSON のキー名変更**で、これは非ゼロ終了で検知します。

## 検証履歴

### 2026-10-25 初出
- ソース疎通: Gitea 2 台は匿名 HTTP で README / raw / API 取得可。GitHub は HTTPS 404 → SSH 鍵登録後 `Hi cliclie!`、shallow clone で README 取得可（37 環境）
- puppeteer（`vite preview`）: メニュー間隔 `NAV_TOPS = [167, 215, 264, 312, 385]`（通常 49px に対し記事は 73px）、`nav-sub = 2026-10-25`、`clientWidth/scrollWidth = 148/148`（折返し・切れなし）
- レイアウト 1440px: `page-wrap 1128px / 一覧 250px / 本文 844px`。390px では一覧 342px が上、本文が下
- 固定: 横 700px・縦 240px スクロール後も `pinModelLeft = pinCellLeft = 399`
- ソート: prefill 降順で先頭 `5,916`、昇順で先頭 `292.4` かつ末尾 4 行「—」、順位列 `1,2,3`
- dist 内に `192.168` は 0 件。`npm run audit` は 0 vulnerabilities

### 2026-10-25 追補（公開前確認での指摘）
- 搭載RAM: whitebearatom2 = 32GB、Whitebear2026 = 86GB（WSL 割当）に確定
- 一覧をブラウザ幅に追従（`max-width: none` + `width: 100%` / `min-width: 1591px`）。実測 1440→1591/842、1920→1591/1322、2560→**1962/1962（横スクロール 0）**
- 計測日・備考の 2 列を追加（37 行で計測日あり 31 / 空欄 6、備考は全行空欄）。計測日降順は `2026-10-25 → 2026-10-17 …`

### 2026-10-26 strata 追加（whitebearatom2）
- `npm run bench:fetch` を再実行して再生成: 37 → 38 行（atom2: 5 → 6 行）。新行は `strata`（Qwen3.8-Flash-Next IQ3_XXS / Strata 0.2.3・decode 60.47 / prefill 191.38 T/s・順位 13）
- 表ヘッダー「2026-10-17 時点」が strata 追加後に更新されていないため、strata の計測日は JSON で直接 2026-10-26 に補正（上記「計測日と備考の運用」参照）
- 記事日を 2026-10-26 に更新。`npm run build` 成功、dist に `192.168` が 0 件

### 2026-11-07 データ更新（38 → 41 行）
- `npm run bench:fetch` 再実行: atom1 18→19 / atom2 6→7 / wb2026 14→15（計 41 行）
- 新規行: `atom2:qwen38hipfire`（hipfire 0.4.5・Rust+HIP ネイティブ、decode 147.06 / prefill 4,266.54 T/s → 3 位）、`atom1:ornith122b`（Ornith 1.5 122B / ExLlamaV3 1.6.5、39.23 / 1,254.7 T/s → 22 位）、`wb2026:strataD4`（DeepSeek-V4.1-Flash IQ1_M / Strata 0.1.52、15.4 / 550.2 T/s → 31 位）
- `atom2:strata` 再計測（Strata 0.2.3→0.2.11）: decode 60.47→75.92、prefill 191.38→1,372.14（+723%。DFlash2 既定 drafter 化＋Radeon prompt 改善で expert の SSD ストリーム律速が解消）。順位 13→10
- atom2 表ヘッダー「2026-10-17 時点」→「2026-11-01 時点」のため全行の計測日が 2026-11-01 に（strata の手動補正は解消）
- 性能値変更の再計測: `atom2:qwen38gguf`（llama.cpp b11700→b12180、decode 45.93→49.77 / prefill 811.55→924.21）、`atom2:gptoss`（vLLM-Radiance 1.0.394→1.0.397、55.04→58.99 / 2,832.74→3,083.26）、`atom2:qwen38radiance`（1.0.397、decode 52.99→32.97 / prefill 1,619.78→1,774.44。README 明記の通り環境状態違いで直接比較不可）
- 性能値不変のバージョン更新のみ: atom2 `magn`（0.2.16-66）、atom1 `qwen38flashnextexl3`×3（ExLlamaV3 1.6.5）、wb2026 `swift40` / `swift35` / `tabby`（1.6.6）、`strataQ3`（計測日 2026-10-30）
- MODEL_IDS 追加: `atom2:qwen38hipfire` = `hipfire-models/qwen3.8-27b`（README 記載の HF パス）、`wb2026:strataD4` = `ISTA-DASLab/DeepSeek-V4.1-Flash-1017`。`atom1:ornith122b` は README に提供者名が無いため null 維持
- 記事 lead の次に「みどころは～」ハイライト段落を追加。記事日を 2026-11-07 に更新
- `npm run build` 成功、dist に `192.168` が 0 件。puppeteer（`vite preview`・1440px）: `nav-sub = 2026-11-07`、lead 2 段落、表 41 行、「41 環境（データ生成日 2026-11-07）」

### 2026-11-07 修正（atom2 行の詳細ポップアップで decode / prefill が「—」になるバグ）
- 症状: atom2 6 行すべてで詳細ポップアップの decode / prefill が「—」表示、`gptoss` の prefill は旧値（2,832.74）表示。初出時から存在した長期間バグ（旧 JSON でも `magn` 等は「—」だった）
- 原因: `buildAtom2Rows` の `pick` 正規表現のキャプチャクラス `[\d.,〜~\-\s/T]` に `s` 文字が含まれていなかった（`\s` は空白エスケープ）。"T/s" は "T/" で途切れて terminator（`・`）に到達せずマッチ失敗。terminator に `（` が無いため、値の直後が「（DFlash auto」（hipfire / strata）の場合は常に失敗。`gptoss` の prefill は 2 箇所目の「prefill」（旧値記録）だけマッチしていた
- 修正: キャプチャクラスに `s` を追加、terminator に `（` / `(` を追加（`scripts/fetch-llm-bench.mjs`）。`npm run bench:fetch` 再生成 + `npm run build`
- 検証: puppeteer で**全 41 行**を逐一行クリックし、ポップアップの decode / prefill を JSON と突合 → ALL PASS（hipfire = 147.06 / 4,266.54 T/s 等）

### 2026-11-14 データ更新（41 → 51 行）
- `npm run bench:fetch` 再実行: atom1 19→28 / atom2 7→8 / wb2026 15→15（計 51 行）。GitHub 側は node からの `spawnSync git` が EPERM で落ちたため、シェルで shallow clone して `--wb-dir` を渡す運用で回避（clone は scratch 直下に置く。git-bash の `/tmp` に置くと node 側が ENOENT になる）
- 新規行（atom1 9 行）: `qwen3codernext_exl3`（Qwen3-Coder-Next 80B A3B / EXL3 6.0bpw、decode 60.18 → 15 位）・`qwen3codernext_nvfp4`（同 NVFP4 / vLLM 0.32.0-aarch64、prefill **6,048.2 T/s = 全 51 件中トップ** → 19 位）・`qwen38flashnextexl3_sc3p68`（EXL3 Self-Calibrated 3.68bpw → 22 位）・`nanbeige43` / `nanbeige43nospec`（Nanbeige4.3-33B FP8 / SGLang + DFLASH2、6.59 → 11.36 T/s = 1.72 倍の A/B）・`ripplea` / `ripplead` / `rippleexl3` / `rippleexl3d`（Ripple-65B Preview 4 経路、NVFP4 3.93 → DFlash2 10.11 T/s = 2.59 倍、EXL3 6.79、DFlash2-EXL3 は未計測）
- 新規行（atom2 1 行）: `qwen3vl`（Qwen3-VL-8B-Instruct FP8 / vLLM-Radiance 1.0.425・OCR/VL 専用ライン。decode/prefill 未測定、実行状況に OCR 正答 27/33 等の記載）
- 再計測: `atom2:qwen38hipfire`（hipfire 0.4.5→0.4.6、decode 147.06→154.62 / prefill 4,266.54→4,225.2、3 位維持）、`atom1:qwen38flashnext_nvfp4`（vLLM 0.31→0.33、41.41→44.11 / 2,851.7）、`atom1:Muse`（llama.cpp b11706→b12233、23.31 / 819.8）、`atom1:qwen38`（19.05 / 952.67）、`atom1:qwen38sglang`（12.42 / 2,355.7）
- atom2 表ヘッダー「2026-11-01 時点」→「2026-11-11 時点」で atom2 全行の計測日が 2026-11-11 へ
- MODEL_IDS 追加: `atom2:qwen3vl` = `Qwen/Qwen3-VL-8B-Instruct-FP8`（README 記載どおり）。atom1 新規 9 行は README に提供者名表記が無いため null のまま（推測で埋めない運用は不変）
- 計測日の手動補正（「計測日と備考の運用」の新項参照）: 11-10 再計測節の対象 `Muse` / `qwen38` / `qwen38sglang` / `qwen38flashnext_nvfp4` / `ripplea` / `qwen38flashnextexl3_sc3p68` → 2026-11-10、`nanbeige43` / `nanbeige43nospec` → 2026-11-01（README 実測日）、`ripplead` / `rippleexl3` → 2026-11-09、`rippleexl3d` → 空欄（未計測）。wb2026 の `strata15` / `strataS4` / `strataU4` → 2026-10-12（README「測定日」注記の Strata 5 モード = 0.1.43 実測日）。`llmjp` / `qwen9` / `exl` は README に記載無く空欄のまま
- 記事 lead 以下の「みどころは～」段落を 2026-11-14 版に刷新（prefill トップ 6,048 T/s、Ripple の投機 2.59 倍、Nanbeige A/B、Qwen3-VL 追加、hipfire 0.4.6）。記事日を 2026-11-14 に更新
- `npm run build` 成功、dist に `192.168` が 0 件。puppeteer（`vite preview`・1440px）: `nav-sub = 2026-11-14`、lead 2 段落、表 51 行、「51 環境（データ生成日 2026-11-13）」、先頭行 decode 224 / prefill 5,326

### 2026-11-18 データ更新（51 → 55 行）
- `npm run bench:fetch` 再実行: atom1 28→32 / atom2 8→8 / wb2026 15→15（計 55 行）。GitHub 側はシェルで shallow clone して `--wb-dir` を渡す運用（`D:\cresome.tech\scratch\Whitebear2026-WSL2`）。wb2026 README の最終コミットは 2026-11-07、atom2 表ヘッダーは「2026-11-11 時点」のまま（両機は行数・性能値とも変化なし）
- 新規行（atom1 4 行・llama.cpp **b12211** の Unsloth Dynamic 3.1 GGUF、2026-11-14 実測の A/B warm 値）: `qwen38flashnextgguf`（Flash-Next 125B A6B UD-Q3_K_XL・32.65 T/s → 27 位）・`qwen38ggufq4`（27B UD-Q4_K_XL・29.09 T/s → 31 位）・`qwen38flashnextggufq4`（同 UD-Q4_K_XL・ctx 65,536・27.92 T/s → 32 位）・`qwen38gguf`（27B UD-Q8_K_XL・21.45 T/s → 35 位）
- 既存行の性能値はすべて不変（順位は新規 4 行の挿入分だけシフト）。README の A/B 知見（27B UD-Q4_K_XL は FP8 比 decode +49.9%・MemAvailable 51.9→69.1GB・PPL 1.9379→1.8687、Flash-Next UD-Q3_K_XL は現用 EXL3 4.05bpw 比 −31% で現用維持）は記事 lead のみどころ段落に反映
- decode 代表値の補正（「数値の代表値ルール」の新項参照）: `qwen38flashnextgguf` はセル「32.65 T/s（EXL3 4.05bpw 47.33 T/s 比 −31%）」を `parseRate` が 47.33 と読むため JSON で 32.65 に補正（順位 22→27）
- 計測日の手動補正（「計測日と備考の運用」の新項参照）: 新規 GGUF 4 行と対照の `qwen38flashnextexl3_4p05` → 2026-11-14、11-10 再計測節の `Muse` / `qwen38` / `qwen38sglang` / `qwen38flashnext_nvfp4` / `qwen38flashnextexl3_sc3p68` / `ripplea` → 2026-11-10、`ripplead` / `rippleexl3` → 2026-11-09、`nanbeige43` / `nanbeige43nospec` → 2026-11-01、`rippleexl3d` → 空欄（未計測）。補正後の分布は 09-24×16 / 11-11×8 / 11-10×6 / 11-14×5 / 11-09×4 / 11-01×2 / 10-12×3 / 10-30×2 / 空欄×4
- 備考（`note`）を初投入（6 行）: GGUF 4 行に A/B 条件と現用比・`qwen38flashnextggufq4` は「MTP・mmproj なし／ctx 65,536（品質計測専用）」、`Muse` に「README 表のエンジン版 b12233 は 2026-11-14 節で表記誤りと訂正（実測 b12211）」、`rippleexl3d` に「未計測」
- MODEL_IDS 追加なし: GGUF 4 行は README に HuggingFace の提供者名表記が無いため null のまま（atom1 README の `huggingface.co` リンクは全体で 1 箇所のみ）
- 記事 lead 以下の「みどころは～」段落を 2026-11-18 版に刷新（GGUF 4 本、UD-Q4_K_XL の decode +49.9%・PPL 3.6% 良好、Flash-Next は −31% で現用維持、GB10 のロード上限）。記事日を 2026-11-18 に更新
- `npm run build` 成功（llm-bench チャンク 90.17 kB / gzip 17.66 kB）、dist に `192.168` が 0 件。puppeteer（`vite preview`・1440px）: `nav-sub = 2026-11-18`、`article-date = 更新日 2026-11-18`、lead 2 段落、表 55 行、「55 環境（データ生成日 2026-11-18）」、`tableW/scrollW = 1591 / clientW = 842`、`.reveal` の opacity 0 は 0 件。**全 55 行**を逐一行クリックし、ポップアップの decode / prefill / 計測日 / 備考と表の数値を JSON と突合 → ALL PASS（fails 0・js errors 0）

### 2026-11-23 データ更新（55 → 56 行）
- `npm run bench:fetch` 再実行: atom1 32→32 / atom2 8→9 / wb2026 15→15（計 56 行）。GitHub 側は既存クローン（`D:\cresome.tech\scratch\Whitebear2026-WSL2`）を pull して `--wb-dir` を渡す運用。atom1 README・wb2026 README（最終コミット 2026-11-07）は変化無く、atom2 のみ 2026-11-21 の `clef` 節が新行として反映された
- 新規行（atom2 1 行）: `atom2:clef`（Clef-Flash 9B / llama.cpp b12180 Vulkan・port 8014。**判定専用（decision）モデル**で生成しないため decode / prefill 該当なし（`—`）→ 順位は末尾帯の 51。VRAM 20.6GB・text 133〜288ms / 画像 604ms・systemone 検証 6/6 通過
- MODEL_IDS 追加: `atom2:clef` = `Cloudflare/clef-flash`（README 2026-11-21 節に実在する表記。ggml-org は GGUF 配布元でモデル ID ではない）
- 再生成による既知の退行（全環境注記の 09-24 塗りが 17 行分逆戻り・`qwen38flashnextgguf` の decode 47.33 誤読）を `patch-bench.mjs` で一掃（FIX に `atom2:clef` の計測日 2026-11-21・備考を追加済み。以後の再生成も同一スクリプトで復旧する）
- 記事 lead の「みどころは～」段落を 2026-11-23 版に刷新（Clef-Flash の特徴 + 前回 GGUF A/B の結果要約）。記事日を 2026-11-23 に更新
- `npm run build` 成功（llm-bench チャンク 92.5 kB / gzip 17.96 kB）、dist に `192.168` が 0 件。puppeteer（`vite preview`・1440px）: `nav-sub = 2026-11-23`、`article-date = 更新日 2026-11-23`、lead 2 段落、表 56 行、「56 環境（データ生成日 2026-11-23）」、`tableW = 1591`、`.reveal` の opacity 0 は 0 件。**全 56 行**を逐一行クリックし、表セル（decode / prefill / 計測日 / 備考）と詳細ポップアップを JSON と突合 → ALL PASS（fails 0・js errors 0）
- 公開: main `3d97867` / publish `49f83e8`（2026-11-23）。本番 `www.cresome.tech` の `index-BRIadnsm.js` に `2026-11-23` と Clef-Flash、`llm-bench-BTu8B71v.js` に `atom2:clef` / `Cloudflare/clef-flash` を確認。公開 JS の `192.168` は 0 件

### 2026-11-25 wb2026 の正本を Gitea `WSL-llm` へ移行（56 → 50 行）
- `MACHINES.wb2026` を GitHub → Gitea `gitadmin/WSL-llm`（`table: 'wsl'`）へ切替。旧 GitHub `cliclie/Whitebear2026-WSL2` は 2026-11-07 が最終コミット（archived）
- 同リポジトリは性能一覧表を持たないため、起動索引表＋本文の実測記載から行を組み立てる **`buildWslRows`** を追加（抽出ルールは「データ生成」節に明記。README の記載形式を変えたらそちらも直す）
- GitHub 取得系を削除: `fetchGithubReadme()`・`cloneUrl`・`--wb-dir`・`--skip-github`（併せて `node:child_process` / `node:os` / `readFileSync` / `rmSync` の import も）。`npm run bench:fetch` は Gitea 3 台の HTTP 取得のみになった
- wb2026 は **15 行 → 6 行**（`strataQ3` 178.41 / 2232・`strataI2` 80.9 / 1,989・`strataK4` 55.35 / 1762・`strataN4` 25.99 / 1438・`maya` 26.2・`clef` は判定専用で decode / prefill なし）。
  重複は `strataQ3` の 1 行だけ（decode 100 → 178.41 は README の 2026-11-23 実測が新いため）。**本文に実測記載の無い 14 環境（`mimo` / `swift40` / `swift35` / `swiftqwen38` / `tabby` / `bonsai` / `llmjp` / `qwen9` / `exl` / `strata15` / `strataS4` / `strataU4` / `strataC1` / `strataD4`）は一覧から外れる**
- MODEL_IDS: wb2026 は `strataQ3` / `strataI2`（`thinkingmachines/Inkling-2-Mini`）/ `clef`（`Cloudflare/clef-flash`）の 3 件だけ残し、行が生成されない 12 件を削除。`strataK4` / `strataN4` / `maya` は README が提供者名を略記（`Maximilian228/…`）または表記しないため null
- 再生成時に手動 FIX が必要（README 本文に根拠が無いため自動抽出しない）: wb2026 6 行の `measuredAt`（各節の日付が strata 系・clef = 2026-11-23、maya = 2026-11-07 相当）、`clef` の VRAM 23.9GB（`WSL-llm` 本文に未記載。`clef/README.md` 由来）、`strataK4` / `strataN4` の「2026-11-23 に重み削除済み＝機構のみ」備考
- 検証: `node scripts/fetch-llm-bench.mjs --out ..\scratch\llm-bench.wsl-20261125.json` → atom1 35 / atom2 9 / wb2026 6（計 50 行）を確認したうえで `npm run bench:fetch` を www JSON へ実行した（56 → 50 行）
- `patch-bench-20261125.mjs` を www JSON へ直接当てる形に変更して FIX 適用: atom1 3 行の計測日 2026-11-25・備考、wb2026 6 行の計測日・備考（`clef` は VRAM 23.9GB を `memory` / `memoryText` で補正。`WSL-llm` 本文に VRAM 記載が無いため由来を明記）
- 再生成で atom2 全行に表ヘッダー「2026-11-24 更新」が塗られる（README の実行状況は 2026-11-01 確認＋11-07 / 11-24 対測）。FIX で `hipfire` / `qwen38gguf` / `clef` = 2026-11-24、`strata` = 2026-11-07、`qwen38radiance` / `gptoss` = 2026-11-01、`magn` = 2026-10-17、`qwen3vl` = 2026-11-11、`qwen38sglangrocm` = 2026-10-06 に戻し、備考も全行に投入した
- `generatedAt` を `toISOString()`（UTC 基準）からローカル日付へ変更。JST 朝の生成が前日になり記事の「更新日」とズレるため
- AI TOP ATOM のメモリ抽出: 「使用 62 GiB / MemAvailable 59 GB」型の併記セルは機種定義（MemAvailable＝空き）に合わせて空き側を採るようにした（`qwen38tfm4` 59GB／`qwen38tfm8` 46GB。従来は使用量側の 66.57 / 80.53 になっていた）
- `scrubLocalAddr()` を追加: Gitea `WSL-llm` の索引表セル（`clef` の FW 記述）に `192.168.0.0/24` が含まれ、`engineText`（ポップアップの原文表記）経由で dist に漏れた。生成時に `LAN 限定` へ置換する
- MODEL_IDS: `atom1:qwen38tfm4` / `atom1:qwen38tfm8` / `atom1:flashnexthibana` を追加、`atom2:qwen38hipfire` → `atom2:hipfire`（README のコマンド名変更）
- 記事更新: 記事日 2026-11-25、lead を 3 段落に刷新（Hibana 120.95・TensorFold 51.75 / 25.84、wb2026 の出典移行と strataQ3 首位 178.41、hipfire 0.4.7）、測定条件欄に「Whitebear2026 の Strata 系は README の別条件」を追加、`wb2026` のメモリ凡例を実態（`maya` は RAM pinned／`clef` は clef/README 由来／Strata 系は記載なし）に更新
- `npm run build` 成功（llm-bench チャンク 87.06 kB / gzip 17.32 kB）。dist 内の `192.168` は 0 件（生成 JSON も 0 件）
- puppeteer（`vite preview`・1440px）: `nav-sub = 2026-11-25`、`article-date = 更新日 2026-11-25`、lead 3 段落、表 50 行、「50 環境（データ生成日 2026-11-25）」、`tableW = 1591`、`.reveal` の opacity 0 は 0 件。**全 50 行**を逐一行クリックし、表セル（decode / prefill / 計測日 / 備考）と詳細ポップアップを JSON と突合 → ALL PASS（fails 0・js errors 0）
- 意図的な空欄: `wb2026:maya` の計測日（README に記載なし）と `atom1:rippleexl3d`（未計測）。モデル名が「—」になるのは `wb2026:strataQ3` / `strataK4` / `strataN4` で、Gitea `WSL-llm` 本文に個別のモデル表記が無いため（HuggingFace 欄は README に実在する ID のみ）
- 公開: `main` `859be4c` / `publish` `9896cb1`（2026-11-25 09:06）。本番 `www.cresome.tech` の `index.html` は `index-zBj5S5UZ.js` を参照（200）、main JS に `2026-11-25` と「環境（データ生成日」、`llm-bench-Cdi5gH62.js`（200）に `wb2026:clef` / `atom1:qwen38tfm4` / `atom2:hipfire` を確認。公開 JS 内の `192.168` は 0 件。puppeteer を本番へ向けて再実行（`BASE_URL=https://www.cresome.tech`）→ 表 50 行・全 50 行クリック突合 **ALL PASS**（fails 0・js errors 0）

### 2026-11-25 ベンチマークデータを 3 台統一の `LLMBENCHMARK.json` に集約（README 解析を廃止予定）

- 3 リポジトリに `LLMBENCHMARK.json`（main）が追加されました。`環境`（1 行）+ `LLM別ベンチマーク結果`（配列）の構成で、**13 キーは 3 台とも欠落・追加 0 件**（`D:\cresome.tech\scratch\bench-json-audit.mjs` で監査）
- 件数は atom1 35 / atom2 9 / wb2026 14 = **58 件**（現行の www JSON は 50 行。wb2026 は本文抽出で落ちていた 8 環境が戻る）
- **`環境` に機種名がありません。** `RAM(GB)` は atom1 121 / atom2 32 / wb2026 96、`VRAM(GB)` は atom1 のみキー無し、`メモリ使用量の注記` は wb2026 に無い
- **atom1 のメモリ値は README 時代と定義が反転**（JSON は「総量 − MemAvailable」の使用量）。`HuggingFace` は URL で atom1 35/35・atom2 8/9・wb2026 11/14 に入っており、`MODEL_IDS` 手動マップは縮小できる
- **新指標 `TTFT(s)`**: 58 件中 46 件に値（atom2 は 8/9 が `null`）。`量子化` / `投機実行` も全機種に入る。`計測日` は `yyyy/mm/dd`（atom1 に `null` が 1 件）、`備考` に `ctx` と `port` を含む
- **公開バンドルの固有情報を実測**（現行の公開物 `dist/assets/*.js`）: `192.168` = 0 件、`gitadmin` = 0 件、`cliclie` = 0 件。一方 **`AI TOP ATOM` = 39 件 / `whitebear` = 27 件 / `Atom2LLM` = 2 件 / `WSL-llm` = 2 件**
  - 機種名は `machines[].name` / `short` と全行の `machine`（一覧の「機種名」列・詳細ポップアップ）由来。`WSL-llm` は記事 lead の `<code>`、`Atom2LLM` は詳細ポップアップの `engineText`（README 原文表記「…Atom2LLM 準拠・2026-11-23 から LAN 公開（HOST=0.0.0.0…）」）由来
  - **JSON 統一で `engineText` / `raw` は消える**ので `Atom2LLM` は自然に解消します。機種名は `MACHINES[].machineShort` の差し替え、`WSL-llm` は lead の書き直しで消してください
- **`fetch-llm-bench.mjs` の JSON 化は未実施**（2026-11-25 時点）。README 解析経路が稼働中で、`npm run bench:fetch` は README から 50 行を生成します。上記のスキーマ・マッピング・運用が移行後の仕様です

### 2026-12-07 一覧列削減（15 → 6 列）・検証機呼称への変更（データ内容は不変）

- **一覧列を 6 列に削減**: 順位 / モデル名 / decode (T/s) / prefill (T/s) / CTX / 検証機（`BenchTable.jsx`）。削った列: 重み名 / 使用メモリ (GB) / 機種名 / OS / CPU / 搭載RAM / 推論エンジン / エンジン版 / 計測日 / 備考 — データは詳細諸元ポップアップ（`BenchDetailModal.jsx`）に全部残す。「機種名」列は「検証機」へ改名
- **モデル名列**: HuggingFace ID（`提供者/モデル名`）を1行表示に（旧: モデル名+ID の2行）。`modelId` 無しの行（24/50）はモデル名へフォールバックし、両方無い 2 件（`wb2026:strataK4` / `strataN4`）は「—」。ソートも表示値（HF ID → モデル名）使用
- **数値書式**: decode / prefill は小数点第2位四捨五入・桁区切り・右寄せ（のち同日にユーザー要望で**小数2桁固定表示**へ変更: `71.2` → `71.20`）。CTX 列はラベル `CTX`・1024 基準 K/M 表記（262,144 → `256K` / 1,000,000 → `976.6K` / 1,048,576 → `1M`）。ソートは生数値
- **検証機呼称**: `AI TOP ATOM` / `whitebearatom2` / `Whitebear2026` → `DGX Spark` / `Ubuntu` / `WSL`。正式表記（`machines[].label`・記事「検証機」行）は `DGX Spark (GB10 128GB)` / `Ubuntu (26.04.1 LTS + Core i9-12900F 32GB + AMD R9700 32GB)` / `WSL (Core Ultra7 270K Plus 96GB + RTX5090 32GB)`。`machines[].name`（社内機種名）と `sources` 配列を JSON・生成出力から削除し、全 50 行の `machine` と `data.note` も置換。`fetch-llm-bench.mjs` の `MACHINES`（`machineShort` 更新・`label` 追加・`machine` は参考用化）も同じ値に同步
- **記事本文**: 「出典」行 → 「検証機」行（`machines[].label`。`.article-sources` → `.article-meta-list` に改名、リンク用の `a` スタイルは削除）。lead 段落・測定条件欄の機種名を公開向け呼称（`DGX Spark` / `Ubuntu 機` / `WSL 機`）へ置換し、`Gitea` / `WSL-llm` の言及を除去。ポップアップは「機種名」行の「検証機」改名以外従来どおり（`row.raw` の原文表記・API ポート行含む）
- **CSS**: `.bench-table` の `min-width` 1560px → 720px。孤立ルール（.bench-model-name / .bench-model-id / .bench-mem-kind / .bench-date / .bench-wrap / .bench-note / .bench-clip）を削除し `.bench-model-cell` / `.bench-model-link` を追加
- **`useBench.js` の競合修正**: 旧実装（effect ごとの `listeners` 集合 + import 解決時 `finally` 削除）は StrictMode の効果二重実行と複数コンポーネント購読の絡みで `setData` が取りこぼされ、dev 環境で「ベンチマークデータを読み込んでいます…」が間欠的に固まる事象を実測で確認。モジュールレベルの単一 pending promise + 購読ごとの alive フラグへ置換。本番ビルド（StrictMode の二重実行なし）では従来も顕在化しないバグ
- 検証（puppeteer・dev サーバー 1440px・`D:\cresome.tech\scratch\bench-verify-20261207.mjs`）: 全 50 行を表セル（順位 / モデル名 / HF リンク / decode / prefill / CTX / 検証機）で JSON と逐一行突合 → **ALL PASS**（fails 0・js errors 0）。meta「検証機」行 3 表記・「出典」行不在・記事ページ描画 DOM の固有名詞スキャン（旧機種名 / `WSL-llm` / `Gitea` / `Atom2LLM` / `192.168` 等）0 件・1440px で横スクロールなし・ポップアップ「検証機」行＋従来行（OS / CPU / 重み名 / 計測日 / 備考 / raw など）維持・CTX 降順ソートで先頭 `1M`。プローブ 4/4 回安定（useBench 修正後）
- `npm run build` 成功（llm-bench チャンク 86.63 kB / gzip 17.27 kB）。`dist/assets/*.js` + css の grep 実測: 旧機種名（`whitebear` / `AI TOP ATOM` / `GIGABYTE`）/ `WSL-llm` / `DGXSparkLLMEnv` / `192.168` / `gitadmin` / `cliclie` = **0 件**、`Atom2LLM` = 2 件（`wb2026:clef` の `engineText` / `raw` 由来）。公開（publish ブランチへのデプロイ）自体は未実施
- 残る既知の固有情報（既存・別タスク）: `wb2026:clef` の `engineText` / `raw` 内 `Atom2LLM`、`rows[].launcher`・ポップアップ `raw` のランチャー名、lead の除外環境名（`swift40` 等）。
- 記事日（`src/data/articles/index.js`）は 2026-11-25 → **2026-12-07** に更新（ユーザー指摘「記事のタイムスタンプが今日の日付になっていない」により。サイドメニューの `nav-sub` と一覧ペインの日付も追随）
- **リポジトリ側の新データ調査（2026-12-07・次項で反映済み）**: ユーザーの質問（「Qwen4 等の情報は wsl リポジトリにはなかったか」）を受けて 3 台の `LLMBENCHMARK.json` を実 Fetch したところ、**11-25 の監査時（atom1 35 / atom2 9 / wb2026 14 = 58 件）からリポジトリ側がスリム化され、現在は atom1 4 / atom2 3 / wb2026 7 = 14 件**になっていた。新着の実測は Qwen4-35B-A3B 2 件（wsl: basalt 0.7.0 NVFP4・decode 744.965 / prefill 14,852.5 / TTFT 0.209 / ctx 1,048,576 native・計測日 2026-12-07、atom1: turboderp EXL3 5.13bpw・decode 67.54 / prefill 2,482.37・計測日 2026-12-05）と、wsl の basalt 0.7.0 系 3 件（Qwen3.8-Flash-Next 125B decode 297.545 / Qwen3.8-27B decode 288.66・both 2026-12-07、Qwen3-VL-8B decode 153.7・2026-12-06）。**当時現行の一覧（50 行）は 2026-11-25 の README 解析スナップショットで、これらのデータは未反映だった**。反映方法はユーザーが **「JSON 統一移行」を選択** — 実施内容は次項「JSON 統一移行の実施」参照

### 2026-12-07 JSON 統一移行の実施（50 → 14 行・Qwen4-35B-A3B 等新データ反映）

- **`scripts/fetch-llm-bench.mjs` を全面書き換え**: Gitea 3 台の `LLMBENCHMARK.json`（`/raw/branch/main/`）取得 → 検証（`環境` の OS・CPU・GPU・RAM(GB) + 13 キー + 配列件数）→ 行変換。README 解析スタック（`buildSummaryRows` / `buildAtom2Rows` / `buildWslRows` / `extractTable` / `extractMeasuredDates` / `headerDate` / `parseRate` / `parseSize` / `sumWeighted` / `MODEL_IDS` / ランチャー機構 / 既存 JSON の `note`・`measuredAt` 維持ロジック）を削除。`parseEngine` は維持し、`ENGINE_NAMES` に `basalt` / `hipfire` / `Hibana` を追加（無いと engine が原文フォールバックになる）
- **行**: atom1 4 / atom2 3 / wb2026 7 = **14 行**（旧 50 行スナップショットを置換。`generatedAt` 2026-12-07）。順位は decode 降順で再採番（首位は WSL の Qwen4-35B-A3B 744.965）
- **行スキーマ**: `quantum` / `ttft` / `ttftText` を追加。`launcher` / `engineText` / `port` / `raw` を削除。`id` は `${machineKey}:${index}`。`note` は `port <番号>` 除去（「A / port N / B」→「A / B」「・port N」「. port N」の 3 パターン — 1 版目は atom1 の「。port N」4 件と wsl clef の末尾「 /」残存を実測で検出し修正）。`context` は `備考` の `ctx <数値>` から抽出。`os` / `cpu` / `gpu` はリポジトリ `環境` 値、`ram` は www 側表記継続
- **machines**: `memoryKind` は `VRAM(GB)` の有無で判定（atom1＝統合メモリ・他＝VRAM）。`memoryNote` はリポジトリ注記優先・wb2026 は www 側フォールバック（`maya` 参照の旧文は古いため「実測 VRAM（32GB 中）」へ簡略化）
- **`BenchDetailModal.jsx`**: `量子化` / `TTFT` 行を追加。「推論エンジン」行は `engine` 使用。「API ポート」行と `row.raw` 折りたたみブロックを削除（孤立した `.bench-modal-raw` CSS ルールも削除）。タイトルフォールバックを `row.machine` に
- **`LocalLlmBench.jsx`**: lead のみどころを刷新（Qwen4-35B-A3B の decode 744.965 / prefill 14,852.5 T/s 全件首位、basalt 0.7.0 の 2〜3 位、Strata 178.41 が 4 位、hipfire 0.4.8 等 — すべて JSON 実測値）。測定条件欄の「README の」除去。冒頭コメントの「README から生成」→ `LLMBENCHMARK.json`
- **`data.note` テンプレート**: LLMBENCHMARK.json 由来の文言へ更新（decode 500 トークン / prefill 約 10,800 トークン・temperature 0 基準。WSL 機の Strata 系別条件・Clef-Flash 非生成の文は維持）
- 検証: `json-sanity` / `port-scan`（port 残存 0・note 末尾整頓・decode 降順 OK）+ puppeteer dev サーバー 1440px **ALL PASS**（全 14 行を表セルで JSON 突合 / `nav-sub` と「更新日 2026-12-07」/ ポップアップの `量子化`・`TTFT` 行あり・`API ポート`・raw なし・title / engine / 量子化の値一致 / CTX 降順で先頭 `1M` / 固有名詞・ランチャー名スキャン 0 件 / js errors 0）+ `npm run build` 成功 + `dist` grep **全 0 件**（`Atom2LLM` 2→0・`strataQ3` / `swift40` 等）
- **未解決・要確認**: ① wsl の Qwen3-VL 行備考に「text は他環境と同一式（~3.5k tok 入力 / 256 tok 出力）」— WSL 機全体が「decode 500 / prefill 約 10,800」と別条件なら測定条件欄・`data.note` の修正要（ユーザー確認待ち）。② 搭載RAM 86（WSL 割当）vs リポジトリ `RAM(GB)` 96（ホスト搭載）。③ `備考` に `bench/2026-12-07*/` 等のリポジトリ相対パスが残る（ローカルパスではないため仕様どおり保持）。④ 公開は 2026-12-07 に実施済み（次項「ドキュメント整備と公開」参照）

### 2026-12-07 ドキュメント整備と公開（JSON 統一移行）

- **ドキュメント整備**: README.md の記事1説明を移行後の状態へ更新（14 環境 / 6 列 / `LLMBENCHMARK.json` 由来 / 検証機呼称 / decode・prefill 小数2桁固定表示）。ARTICLES.md の機種呼称変更手順（`patch-bench` ベース）を「`MACHINES[].machineShort` / `label` の差し替え + `npm run bench:fetch` のみ」へ廃止更新
- **公開（実施済み 2026-12-07）**: `main` へ `b97122e` を push（`23887bb..b97122e`・10 ファイル / +877 −3,221）。`npm run deploy` は vite 8.3.5 で再ビルド（JS 906.44 kB・gzip 247.31 kB / llm-bench チャンク 23.63 kB — 14 行化で旧 87 kB から縮小 / CSS 26.13 kB）後に `publish` へ `00b1ab8` を push（`9896cb1..00b1ab8`: `index-DJCmqzru.css` → `index-BdiVh5nm.css`、`index-zBj5S5UZ.js` → `index-DrK2xXm6.js`、`llm-bench-Cdi5gH62.js` → `llm-bench-DxTs3gXT.js`）
  - 本番 `index.html` の新ハッシュ参照を実測で確認（配信反映 約8秒・200）。main JS に `2026-12-07` / `DGX Spark` /「検証機」を含む。`llm-bench-DxTs3gXT.js` に `jesdga/Qwen4-35B-A3B-Basalt` / `744.965` / `14852.5` / 検証機 3 表記を含む。固有名詞 grep（`192.168` / `gitadmin` / `whitebear` / `AI TOP ATOM` / `DGXSparkLLMEnv` / `Atom2LLM` / `WSL-llm` / `cliclie` / `GIGABYTE` / ランチャー名 / `swift40` 等）は **main JS・llm-bench チャンクとも 0 件**
  - puppeteer を本番へ向けて再実行（`BASE_URL=https://www.cresome.tech`。検証スクリプトは BASE_URL パラメータ化済み）→ 表 14 行・全 14 行クリック突合 → **ALL PASS**（fails 0・js errors 0）

### 2026-12-18 WSL 環境の実機移植（14 → 27 行・検証機を GPU 表記へ）

- **契機**: これまで `wb2026`（WSL2・Core Ultra 7 270K Plus + RTX 5090）で運用していた LLM 環境を、実機 `verdandi`（Ubuntu 26.04.1 LTS + AMD Ryzen 9 9950X 128GB + RTX 5090 32GB・Gitea `verdandi-llm`）へ移植。4 台目の `LLMBENCHMARK.json` が公開され、エンジンも basalt 0.8.0 / Strata 0.2.33（engine 0.1.83）/ llama.cpp b13391 / ExLlamaV3 1.7.4 へ更新されていた。`npm run bench:fetch` を再実行
- **WSL 機の記録は保持**: `wb2026` をソースから外さず、`verdandi` を 4 台目として追加（`MACHINES` は atom1 / atom2 / wb2026 / verdandi の 4 件）。WSL 機は 7 → 9 行（basalt 0.7.2 の再測と Qwen4 派生 2 行が増加）で、移植前の行も同一機種として残る
- **行数**: atom1 4→6（Infernix 行と Qwen3-VL 行）/ atom2 3（エンジン版のみ更新: llama.cpp b13146・vLLM-Radiance 1.0.736）/ wb2026 7→9 / verdandi 9 = **27 行**（`generatedAt` 2026-12-18）。首位は実機の decode **1,154.9 T/s**（Qwen4-35B-A3B mlfix / basalt 0.8.0）、prefill 首位は実機の **41,680.4 T/s**
- **検証機呼称**: OS 表記の `Ubuntu` が 3 台（atom2 / wb2026 / verdandi）で重複するため GPU で書き分け — atom2 `Ubuntu` → **`Ubuntu(R9700)`**、実機 = **`Ubuntu(RTX5090)`**、WSL 機は **`WSL`** のまま。`MACHINES[].machineShort` / `label` の差し替え + 再生成で反映（JSON 手編集なし）
- **生成スクリプト（`scripts/fetch-llm-bench.mjs`）の追加**:
  - `MACHINES` に `verdandi`（`ram: 128GB` / `memoryNote` は www 側フォールバック）を追加。`ENGINE_NAMES` に **`Infernix`**（DGX Spark 機の GB10 フォーク。無いと engine が原文フォールバックになる）
  - **`scrubInternalNames()` を新設**: `verdandi-setup`→「環境設定スクリプト」、`verdandi`→「実機」、機種キー（`atom1`/`atom2`/`wb2026`/`verdandi`）→公開向け短称、リポジトリ名→「環境設定リポジトリ」、ランチャー名（`basaltQ4` / `basaltQ4ML` / `swift40` / `config-swift40.yml` / `qwen38flashnextexl3_4p05`）→「対照環境」。**長い語から置換**し、適用は行の自由記述欄（`model`/`weights`/`quantum`/`speculative`/`note`/`os`/`cpu`/`gpu`）と `machines[].memoryNote` のみ（`id`/`machineKey`/`machine` は www 側管理）
  - **`id` / `machineKey` / `machines[].key` の採番を公開向け短称へ変更**（`wb2026:6` → `WSL:6`）。**公開 JSON に社内機種キーが 19 件（verdandi）・13 件（atom1）漏れていた実測を解消**
  - **`HuggingFace` が「なし」の自建 pack 行を `modelId = null` 化**（一覧の HF リンクが `https://huggingface.co/なし` になるのを防止。2 件）
  - `data.note` を 4 台版へ（機種ごとの測定式を明記: DGX Spark / Ubuntu(R9700) は decode 500・prefill 約 10,800、実機は ~3,567 tok 入力 / 256 tok 出力の 7 ラウンド × 2 中央値、WSL 機の Strata 系は別条件）
- **記事本文**: `LocalLlmBench.jsx` の lead を 2026-12-18 版に刷新（実機の首位・WSL 機の残存・Infernix と ExLlamaV3 1.7.4・vLLM-Radiance 1.0.736）。測定条件欄を機種ごとの式写明記へ。`index.js` の `date` を 2026-12-18、`summary` を「自社内4台」に更新
- **検証**: `npm run build` 成功（JS 906.91 kB・gzip 247.49 kB / llm-bench チャンク 79.52 kB・gzip 26.37 kB）。`dist/assets/*.js+css` の grep（`192.168` / `gitadmin` / `whitebear` / `Whitebear` / `AI TOP ATOM` / `GIGABYTE` / `DGXSparkLLMEnv` / `Atom2LLM` / `WSL-llm` / `verdandi` / `atom1` / `atom2` / `wb2026` / `cliclie` / ランチャー名）= **0 件**、生成 JSON の同スキャンも 0 件・`port <番号>` 0 件。puppeteer（`vite preview`・1440px・`bench-verify-20261218.mjs`）で `nav-sub` と「更新日 2026-12-18」、6 列ヘッダー、**全 27 行**の表セル（順位 / モデル名 / HF リンク / decode / prefill / CTX / 検証機）を JSON と突合、検証機 4 表記・測定環境 4 台・メモリ凡例 4 件・記事 DOM の固有名詞 0 件、**全 27 行**を逐一行クリックしてポップアップ（検証機 / decode / prefill / TTFT / 量子化 / 推論エンジン / 計測日 / 備考 / ctx / 投機 / sub）を突合、CTX 降順先頭 `1M`、`.reveal` opacity 0 が 0 件 → **ALL PASS**（fails 0・js errors 0）
- **未解決・要確認**: ① 実機の decode 首位行（Qwen4-35B-A3B mlfix）は `備考` に ctx 表記が無く `context` が null（一覧の CTX 列は「—」。推測で埋めない） ② 搭載RAM の 86（WSL 割当）vs リポジトリ `RAM(GB)` 96（ホスト搭載）は未解決のまま（verdandi は 128 で一致） ③ 実機と WSL 機は測定式が違うため絶対値比較不可（`data.note` に注記済み） ④ 実機移植後も WSL 機を計測対象として残す運用が続く前提（将来 `wb2026` を正本から外すときは既存行の扱いを決める）
- **公開（実施済み 2026-12-18）**: `main` へ `2142344` を push（`1b3457c..2142344`・6 ファイル / +851 −282）。`npm run build` 済み（vite 8.3.5・275 ms、JS 906.91 kB・gzip 247.49 kB / llm-bench チャンク 79.52 kB・gzip 26.37 kB / CSS 26.13 kB）の dist を `node scripts/deploy.mjs` で publish worktree へ投入し、`publish` へ `b572173` を push（`assets/index-DrK2xXm6.js` → `index-FTfwiusR.js`、`assets/llm-bench-DxTs3gXT.js` → `llm-bench-CoX7Z0dm.js`、CSS は `index-BdiVh5nm.css` のまま）
  - 本番 `index.html`（2,359 B）が `./assets/index-FTfwiusR.js` を参照することを実測（push 後 約20〜40 秒で反映）。`index-FTfwiusR.js` / `index-BdiVh5nm.css` / `llm-bench-CoX7Z0dm.js`（58,499 B）が 200、旧 `index-DrK2xXm6.js` / `llm-bench-DxTs3gXT.js` / `index-DJCmqzru.css` が 404
  - 配信された llm-bench チャンクの内部: `rank:` が **27 件**（`rank:27` 1 件・`rank:28` 0 件）、`generatedAt = 2026-12-18`、`1154.9` / `41680.4` / `808.1` を含む、検証機は `Ubuntu(RTX5090)` 31 / `Ubuntu(R9700)` 16 / `DGX Spark` 22 / `WSL` 67、`Infernix` 5、自建 pack `cresome/Qwen4-35B-A3B-ja-clean` 2、`port <番号>` は **0 件**
  - 固有名詞 grep（`192.168` / `gitadmin` / `whitebear` / `Whitebear` / `AI TOP ATOM` / `GIGABYTE` / `DGXSparkLLMEnv` / `Atom2LLM` / `WSL-llm` / `verdandi` / `verdandi-llm` / `atom1` / `atom2` / `wb2026` / `cliclie` / `basaltQ4` / `swift40` / `strataQ3` / `qwen38flashnextexl3`）は **index.html・main JS・llm-bench チャンクとも 0 件**
  - puppeteer を本番へ向けて再実行（`BASE_URL=https://www.cresome.tech`・`bench-verify-20261218.mjs`）→ 更新日 2026-12-18・表 27 行・検証機 4 表記・**全 27 行**クリック突合 → **ALL PASS**（fails 0・js errors 0）

### 2026-12-19 2モデル追加・basalt 0.9.0更新・内部機種名変更（27 → 29 行）

- **契機**: `whitebearatom1 → Urd` / `whitebearatom2 → Skuld` の内部機種名変更に加え、各環境設定リポジトリの `LLMBENCHMARK.json` に2モデルの追加と実機 basalt の更新があったため、`npm run bench:fetch` を再実行
- **行数・追加**: atom1 6→7 / atom2 3 / wb2026 9 / verdandi 9→10 = **29 行**（`generatedAt` 2026-12-19）。新規は `jesdga/Mistral-5-Nano-Basalt`（basalt 0.9.0・decode 369.2 / prefill 6,183.2 T/s）と `mistralai/NemoChonk-Nano-95B-A7B-Preview`（vLLM フォーク 16916ca8・decode 62.68 / prefill 2,975.89 T/s）
- **エンジン更新**: 実機の既存 basalt 5 行を 0.8.0 → 0.9.0 で再測定。首位は自建 ja-clean の decode **1,186.4 T/s** / prefill **41,762.6 T/s**
- **内部機種名**: `MACHINES[].machine` を `GIGABYTE AI TOP ATOM（Urd）` / `Skuld（自作 / Radeon AI PRO R9700）` へ更新。公開向けの `machineShort` / `label` は従来どおり `DGX Spark` / `Ubuntu(R9700)` / `WSL` / `Ubuntu(RTX5090)` を維持
- **公開衛生**: `INTERNAL_NAME_MAP` に旧名・新名（`whitebearatom1` / `WhitebearATOM1` / `Urd` / `whitebearatom2` / `Skuld`）を追加。新規・既存備考の `8098/tcp` と確認済みの裸のポート番号も `<番号>/tcp` / `<番号>/udp` とあわせて `該当ポート` へ置換する規則を追加し、公開 JSON・dist からポート番号を除外
- **記事本文**: `LocalLlmBench.jsx` の lead を 2026-12-19 版へ刷新、`index.js` の `date` を 2026-12-19 に更新
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.16 kB・gzip 247.13 kB / llm-bench チャンク 87.20 kB・gzip 28.59 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**
- **公開**: `main` へ `023bf6e` / `4d37c21` を push。`npm run deploy` で `publish` へ `b353ec5` を push（最終版: `assets/index-Dx2AtVjU.js` / `llm-bench-BbJlco58.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-Dx2AtVjU.js` を参照し、`index-Dx2AtVjU.js` / `index-BdiVh5nm.css` / `llm-bench-BbJlco58.js` が 200 を返すことを確認
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-19、表 29 行、掲載件数 29 環境（データ生成日 2026-12-19）、新規2モデル、先頭行 decode 1,186.40 / prefill 41,762.60、詳細ポップアップ basalt 0.9.0 を確認。ページ・ポップアップの固有名詞・確認済みポート番号スキャン = **0 件**、JS errors = 0


### 2026-12-21 実機 basalt 0.10.0 再測定・正本変更（29 → 28 行）

- **契機**: 各環境設定リポジトリの `LLMBENCHMARK.json` に実機の再測定と正本変更があったため、`npm run bench:fetch` を再実行
- **行数・変更**: atom1 7 / atom2 3 / wb2026 9 / verdandi 9 = **28 行**（`generatedAt` 2026-12-21）。実機は 10→9 行で、正本から2行が外れ、新規1行 `meta-models/Muse-Glimmer-1.5-30B` を追加。WSL 機の測定記録は維持
- **エンジン更新**: 実機の掲載 basalt 5 行を 0.10.0 で再測定。首位は Qwen4-35B-A3B NVFP4 mlfix の decode **1,181.1 T/s** / prefill **41,656.9 T/s**、2 位は Muse-Glimmer-1.5-30B の decode **1,027.2 T/s**
- **測定条件**: 実機 basalt 0.10.0 系はウォームアップ 1 件除外の 7 サンプル中央値、それ以外の実機行は 7 ラウンド × 2 の 14 サンプル中央値へ、記事の測定条件欄と `data.note` テンプレートを更新
- **記事本文**: `LocalLlmBench.jsx` の lead を 2026-12-21 版へ刷新、`index.js` の `date` を 2026-12-21 に更新
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.24 kB・gzip 247.15 kB / llm-bench チャンク 75.38 kB・gzip 25.49 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**。puppeteer（preview・1440px）で全 28 行の表セルと詳細ポップアップを JSON と突合 → **ALL PASS**
- **公開**: `main` へ `dfd10fd` を push。`npm run deploy` で `publish` へ `870dc24` を push（最終版: `assets/index-DUf8KeAb.js` / `llm-bench-DDMk0tTK.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-DUf8KeAb.js` を参照し、新資産3点が 200、旧 `index-Dx2AtVjU.js` / `llm-bench-BbJlco58.js` が 404。配信 JS の固有名詞・ポート番号スキャン = **0 件**
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-21、表 28 行、掲載件数 28 環境（データ生成日 2026-12-21）、先頭行 decode 1,181.10 / prefill 41,656.90、新規 Muse-Glimmer を確認。ページ・ポップアップの固有名詞・確認済みポート番号スキャン = **0 件**、JS errors = 0

### 2026-12-27 DGX Spark Hibana 追加・basalt 0.11.0 / Strata 0.2.44 再測定（30 → 31 行）

- **契機**: 各環境設定リポジトリの `LLMBENCHMARK.json` に DGX Spark の Hibana 版追加と実機の再測定があったため、`npm run bench:fetch` を再実行。2026-12-22 の Strata 版追加（30 行）も含めて正本へ反映
- **行数・追加**: atom1 7→8 / atom2 4 / wb2026 9 / verdandi 10 = **31 行**（`generatedAt` 2026-12-27）。新規は `mistralai/NemoChonk-Nano-95B-A7B-Preview` の Hibana 0.5.0（decode **79.37 T/s** / prefill **5,431.51 T/s**）。実機の basalt 5 行を 0.11.0、Strata 2 行を 0.2.44 で再測定
- **代表値**: decode 首位は `meta-models/Muse-Glimmer-1.5-30B` の **1,546.1 T/s**、prefill 首位は Qwen4-35B-A3B NVFP4 mlfix の **40,057.02 T/s**。TTFT は 31 件中 26 件、計測日範囲は 2026-10-13 〜 2026-12-26
- **測定条件・公開衛生**: 記事の測定条件欄と `data.note` テンプレートを更新。新規ランチャー名 `mistral5hibana` / `mistral5nano` を `INTERNAL_NAME_MAP` の置換対象へ追加
- **記事本文・ドキュメント**: `LocalLlmBench.jsx` の lead を 2026-12-27 版へ刷新、`index.js` の `date` を更新。README の記事説明と ARTICLES.md の現状値・引用数値・更新手順を整備
- **検証**: `npm run bench:fetch` / `npm run build` 成功（JS 906.59 kB・gzip 247.31 kB / llm-bench チャンク 93.07 kB・gzip 30.04 kB / CSS 26.13 kB）。生成 JSON・dist の固有名詞・ポート番号スキャン = **0 件**。JSON の件数・内訳・引用値 assertions も **ALL PASS**
- **公開（実施済み 2026-12-27）**: `main` へ `278d8cd` を push（`b60db04..278d8cd`・4 ファイル / +281 −173）。`npm run deploy` で `publish` へ `4b634d7` を push（`870dc24..4b634d7`: `assets/index-DUf8KeAb.js` → `index-BiEGQtQ-.js`、`assets/llm-bench-DDMk0tTK.js` → `llm-bench-CEPDqi0T.js`、CSS は `index-BdiVh5nm.css` のまま）
  - https://www.cresome.tech/ が `./assets/index-BiEGQtQ-.js` を参照し、新資産3点が 200、旧 `index-DUf8KeAb.js` / `llm-bench-DDMk0tTK.js` が 404。配信 index.html・JS・CSS の固有名詞・ポート番号スキャン = **0 件**
  - puppeteer（本番・1440px）: `nav-sub` / `article-date` = 2026-12-27、表 31 行、掲載件数 31 環境（データ生成日 2026-12-27）、先頭行 decode 1,546.10 / prefill 40,057.02、新規 Hibana 版を確認。全 31 行クリック突合 → **ALL PASS**（fails 0・js errors 0・固有名詞スキャン 0 件）

