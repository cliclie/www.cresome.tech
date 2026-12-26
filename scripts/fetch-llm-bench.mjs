#!/usr/bin/env node
/**
 * ローカルLLMベンチマーク データ生成スクリプト
 *
 * データソース（自社内の環境設定リポジトリ 4台分。各リポジトリの main ブランチの
 * LLMBENCHMARK.json が正本。2026-12-07 の JSON 統一移行で README 解析を廃止）:
 *   1. atom1 = DGX Spark（GB10・統合メモリ 128GB）
 *      Gitea  http://192.168.0.101:3000/gitadmin/DGXSparkLLMEnv
 *   2. atom2 = Ubuntu(R9700) 機（i9-12900KF / AMD Radeon AI PRO R9700・VRAM 32GB）
 *      Gitea  http://192.168.0.101:3000/gitadmin/Atom2LLM
 *   3. wb2026 = WSL 機（Core Ultra 7 270K Plus / RTX 5090・WSL2）
 *      Gitea  http://192.168.0.101:3000/gitadmin/WSL-llm
 *   4. verdandi = Ubuntu(RTX5090) 機（AMD Ryzen9 9950X 128GB / RTX 5090・実機ネイティブ）
 *      Gitea  http://192.168.0.101:3000/gitadmin/verdandi-llm
 *      ※ 2026-12-18 に wb2026 の WSL2 環境を実機へ移植した。WSL 機の測定記録は
 *        そのまま残し（wb2026 を消さない）、実機を 4 台目として追加する。
 *   ※ 旧 GitHub cliclie/Whitebear2026-WSL2 は 2026-11-07 で停止（archived）。
 *     2026-11-08 以降は Gitea の WSL-llm が正本。
 *
 * 各リポジトリは `環境`（機種ごと 1 行: OS / CPU / GPU / RAM(GB) / VRAM(GB) /
 * メモリ使用量の注記）+ `LLM別ベンチマーク結果`（配列。13 キーが全機種共通）の構成で、
 * 本スクリプトがそれを記事用 JSON スナップショットへ変換する。
 * 旧 README 解析（buildSummaryRows / buildAtom2Rows / buildWslRows / extractTable /
 * extractMeasuredDates / headerDate / parseRate / parseSize / MODEL_IDS 等）は削除済み。
 *
 * 出力: src/data/articles/llm-bench.json（記事に同梱する静的データ）
 *   - 公開サイトに社内 IP への実行時リクエストは発生させない（ビルド時スナップショット方式）
 *   - 失敗時（既存 JSON を保持して非ゼロ終了）: JSON パース不能 / `環境`・`LLM別ベンチマーク結果`
 *     が無い / 13 キーに欠落 / `環境` に OS・CPU・GPU・RAM(GB) が無い / 配列が 0 件
 *   - 公開バンドルの衛生: 社内機種名は出力に含めない（www 側の machineShort / label を使用）、
 *     192.168.* は scrubLocalAddr() で「LAN 限定」へ置換、`備考` の `port <番号>` は除去し
 *     ポップアップの「API ポート」行は描画しない
 *
 * 使い方:
 *   node scripts/fetch-llm-bench.mjs
 *   node scripts/fetch-llm-bench.mjs --out <path>
 */

import { promises as fs, existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(ROOT, 'src', 'data', 'articles', 'llm-bench.json');

// ============================================================
// 出典 URL を記事（公開バンドル）に載せるかどうか
//   false: JSON・画面に出典 URL を含めない。Gitea 3台は社内 IP（192.168.0.101）のため、
//          公開サイトへ社内アドレスとリポジトリ名を漏らさない既定値。
//   true : 生成 JSON に sourceUrl を含め、詳細ポップアップに出典リンクを出す。
//          なお記事本文の「出典」行は 2026-12-07 に廃止し「検証機」行（machines[].label）へ置き換えた。
// ============================================================
const PUBLISH_SOURCE_URL = false;

// ============================================================
// 機種メタ情報（公開向けの呼称は www 側で持つ。ハードの諸元はリポジトリの `環境` が正本）
//   machine      : 社内用の機種名。参考用で出力 JSON には含めない（公開バンドル漏れ防止）
//   machineShort : 検証機短称 → machines[].short / rows[].machine
//                  （一覧「検証機」列・記事の測定環境/メモリ凡例・ポップアップ）
//   label        : 検証機表記 → machines[].label（記事の「検証機」行）
//   ram          : RAM の表記（www 側の手動運用。リポジトリ `環境` の RAM(GB) は
//                  機種ごとに定義が違う（atom1 は総量基準の実測・wb2026 はホスト搭載量）ため素直には載せない）
//   memoryNote   : `環境` に「メモリ使用量の注記」が無い機種（wb2026 / verdandi）のフォールバック。
//                  atom1 / atom2 はリポジトリ側の注記を優先する
//   検証機呼称（2026-12-18）: OS 表記の `Ubuntu` が 3 台で重複するため、GPU で書き分ける
//                  （atom2 → `Ubuntu(R9700)` / verdandi → `Ubuntu(RTX5090)`）。
//                  WSL 機は据え置き `WSL`。`rows[].machine`・測定環境・メモリ凡例も短称に追随
// ============================================================
const MACHINES = [
  {
    key: 'atom1',
    machine: 'GIGABYTE AI TOP ATOM（Urd）',
    machineShort: 'DGX Spark',
    label: 'DGX Spark (GB10 128GB)',
    ram: '128GB（CPU/GPU 共有）',
    memoryNote: '',
    sourceUrl: 'http://192.168.0.101:3000/gitadmin/DGXSparkLLMEnv',
  },
  {
    key: 'atom2',
    machine: 'Skuld（自作 / Radeon AI PRO R9700）',
    machineShort: 'Ubuntu(R9700)',
    label: 'Ubuntu(R9700) (26.04.1 LTS + Core i9-12900F 32GB + AMD R9700 32GB)',
    ram: '32GB',
    memoryNote: '',
    sourceUrl: 'http://192.168.0.101:3000/gitadmin/Atom2LLM',
  },
  {
    key: 'wb2026',
    machine: 'Whitebear2026（WSL2 / RTX 5090）',
    machineShort: 'WSL',
    label: 'WSL (Core Ultra7 270K Plus 96GB + RTX5090 32GB)',
    ram: '86GB（WSL 割当）',
    memoryNote: '実測 VRAM（32GB 中）',
    sourceUrl: 'http://192.168.0.101:3000/gitadmin/WSL-llm',
  },
  {
    key: 'verdandi',
    machine: 'verdandi（実機 / RTX 5090・WSL なしのネイティブ起動）',
    machineShort: 'Ubuntu(RTX5090)',
    label: 'Ubuntu(RTX5090) (26.04.1 LTS + Ryzen9 9950X 128GB + RTX5090 32GB)',
    ram: '128GB',
    memoryNote: '実測 VRAM（32GB 中・bench 中の nvidia-smi / metrics 実測）',
    sourceUrl: 'http://192.168.0.101:3000/gitadmin/verdandi-llm',
  },
];

// `LLM別ベンチマーク結果` の 13 キー（全機種共通。1 つでも欠落していれば失敗させる）
const BENCH_KEYS = [
  'モデル名',
  'HuggingFace',
  '重み名',
  '量子化',
  '重みサイズ(GB)',
  '推論エンジン',
  '投機実行',
  'prefill(tok/s)',
  'decode(tok/s)',
  'TTFT(s)',
  'メモリ使用量(GB)',
  '計測日',
  '備考',
];

// 推論エンジン名の候補（複合表記は parseEngine で寄せる）
//   2026-12-07: LLMBENCHMARK.json 期のエンジン（basalt / hipfire / Hibana）を追加
//   2026-12-18: DGX Spark 機に Infernix（GB10 フォーク）が加わったため追加
const ENGINE_NAMES = [
  'vLLM-Radiance',
  'TensorRT-LLM',
  'ExLlamaV3',
  'exllamav3',
  'SGLang',
  'llama.cpp',
  'Magnitude',
  'Strata',
  'TabbyAPI',
  'vLLM',
  'basalt',
  'hipfire',
  'Hibana',
  'Infernix',
];

// ============================================================
// 共通ユーティリティ
// ============================================================

/** Markdown / HTML の装飾を取り除いて可読な平文にする（リポジトリ JSON の `備考` 等に残る `**` / `` ` `` 対策） */
function stripMd(text) {
  return String(text ?? '')
    .replace(/<br\s*\/?>/gi, ' / ')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNum(raw) {
  const n = parseFloat(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 推論エンジン表記 → { engine, engineVersion } */
function parseEngine(text) {
  const plain = stripMd(text);
  if (!plain) return { engine: null, engineVersion: '' };
  const found = [];
  for (const name of ENGINE_NAMES) {
    const canon = name.toLowerCase() === 'exllamav3' ? 'ExLlamaV3' : name;
    const re = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (re.test(plain) && !found.includes(canon)) found.push(canon);
  }
  const labels = [];
  if (found.includes('ExLlamaV3') && found.includes('TabbyAPI')) {
    labels.push('TabbyAPI + ExLlamaV3');
  } else {
    if (found.includes('TabbyAPI')) labels.push('TabbyAPI');
    if (found.includes('ExLlamaV3')) labels.push('ExLlamaV3');
  }
  for (const name of [
    'vLLM-Radiance',
    'TensorRT-LLM',
    'SGLang',
    'llama.cpp',
    'Magnitude',
    'Strata',
    'vLLM',
    'basalt',
    'hipfire',
    'Hibana',
    'Infernix',
  ]) {
    if (!found.includes(name) || labels.includes(name)) continue;
    // 「vLLM-Radiance 1.0.394（vLLM 0.30.0 …）」は同一エンジンの別表記なので vLLM を並べない
    if (name === 'vLLM' && found.includes('vLLM-Radiance')) continue;
    labels.push(name);
  }
  const engine = labels.length ? labels.join(' + ') : plain;

  const primary = [...found].sort((a, b) => b.length - a.length)[0] || '';
  const esc = primary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const at = esc ? plain.search(new RegExp(esc, 'i')) : -1;
  const near = at >= 0 ? plain.slice(at, at + primary.length + 40) : plain;
  // イメージパス（ghcr.io/... 等）や括弧内の注記をバージョン候補から除外する
  const clean = near.replace(/[A-Za-z0-9._-]+\/[A-Za-z0-9._/:@-]+/g, ' ');
  const verRe =
    /(dev-[A-Za-z0-9][A-Za-z0-9-]*|v?\d+\.\d+(?:\.\d+)*(?:[-.][A-Za-z0-9]+)*|b\d{4,}|nightly-[A-Za-z0-9-]+|[a-f0-9]{7,8})/i;
  const outsideParen = clean.replace(/（[^）]*）?|\([^)]*\)?/g, ' ');
  const vm = outsideParen.match(verRe) || clean.match(verRe);
  return { engine, engineVersion: vm ? vm[1] : '' };
}

// ============================================================
// ソース取得（Gitea 匿名 HTTP）と検証
// ============================================================

const BENCH_PATH = '/raw/branch/main/LLMBENCHMARK.json';

async function fetchGiteaBenchmark(machine) {
  const url = machine.sourceUrl + BENCH_PATH;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  try {
    return JSON.parse(await res.text());
  } catch {
    throw new Error(`${url} が JSON としてパースできません`);
  }
}

/** `環境`（OS / CPU / GPU / RAM(GB)）と `LLM別ベンチマーク結果`（13 キー）を検証して返す */
function validateBenchmark(machine, data) {
  const env = data?.['環境'];
  const entries = data?.['LLM別ベンチマーク結果'];
  if (!env || typeof env !== 'object' || Array.isArray(env)) {
    throw new Error(`${machine.sourceUrl}: '環境' が無い・形が不正`);
  }
  for (const k of ['OS', 'CPU', 'GPU', 'RAM(GB)']) {
    if (env[k] === undefined) throw new Error(`${machine.sourceUrl}: '環境' に '${k}' が無い`);
  }
  if (!Array.isArray(entries)) {
    throw new Error(`${machine.sourceUrl}: 'LLM別ベンチマーク結果' が無い・配列でない`);
  }
  if (entries.length === 0) {
    throw new Error(`${machine.sourceUrl}: 'LLM別ベンチマーク結果' が 0 件`);
  }
  entries.forEach((e, i) => {
    for (const k of BENCH_KEYS) {
      if (!e || typeof e !== 'object' || !(k in e)) {
        throw new Error(`${machine.sourceUrl}: 'LLM別ベンチマーク結果'[${i}] にキー '${k}' が無い`);
      }
    }
  });
  return { env, entries };
}

// ============================================================
// 行ビルダー（13 キー → llm-bench.json の行スキーマ）
// ============================================================

/** メモリ種別: `環境` の VRAM(GB) が有 → 'VRAM'、無し → '統合メモリ'。注記はリポジトリ側を優先 */
function machineMemoryMeta(machine, env) {
  return {
    memoryKind: env['VRAM(GB)'] !== undefined ? 'VRAM' : '統合メモリ',
    memoryNote: env['メモリ使用量の注記'] ?? machine.memoryNote,
  };
}

/** リポジトリ側の数値は通常 number / null。万一文字列でも変換する */
const toNullableNum = (v) =>
  typeof v === 'number' ? v : v === null || v === undefined ? null : toNum(v);

function buildBenchmarkRows(machine, env, entries) {
  const { memoryKind, memoryNote } = machineMemoryMeta(machine, env);
  return entries.map((e, i) => {
    const decode = toNullableNum(e['decode(tok/s)']);
    const prefill = toNullableNum(e['prefill(tok/s)']);
    const ttft = toNullableNum(e['TTFT(s)']);
    const memory = toNullableNum(e['メモリ使用量(GB)']);
    const weightSize = toNullableNum(e['重みサイズ(GB)']);
    const eng = parseEngine(e['推論エンジン']);
    const noteRaw = stripMd(e['備考']);
    // 備考から ctx <数値> を抽出（最初の出現）。port 番号は公開しないため除去する
    const ctxMatch = noteRaw.match(/ctx\s*([\d,]+)/);
    const context = ctxMatch ? toNum(ctxMatch[1]) : null;
    const note = noteRaw
      .replace(/\s*\/\s*port\s+\d+\s*\/\s*/g, ' / ') // 「A / port N / B」→「A / B」
      .replace(/[\/・,、\s]\s*port\s+\d+/g, '') // 「・port N」「）/ port N」等の区切り付き
      .replace(/port\s+\d+/g, '') // 安全網（「。port N」等）
      .replace(/\s*\d{2,5}\/(?:tcp|udp)\b/gi, ' 該当ポート') // 「8098/tcp」等のポート指定
      .replace(/\b(?:5001|8013|8016|8035|8036|8037|8038|8092|8093|8096|8098)\b/g, '該当ポート') // 備考内の裸のポート番号
      .replace(/\s{2,}/g, ' ')
      .trim();
    // 2026-12-18: 自建 pack の行は `HuggingFace` が文字列「なし」で入る。
    // そのまま modelId にすると一覧の HF リンクが https://huggingface.co/なし になるため、
    // URL 接頭を除いた `提供者/モデル名` 形（英数字・スラッシュ 1 個）だけを採る
    const hfRaw =
      typeof e['HuggingFace'] === 'string'
        ? e['HuggingFace'].trim().replace(/^https?:\/\/huggingface\.co\//, '')
        : '';
    const modelId = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(hfRaw) ? hfRaw : null;
    const measuredAt =
      typeof e['計測日'] === 'string' ? e['計測日'].replaceAll('/', '-') : '';
    return {
      // 2026-12-18: `id` / `machineKey` は公開バンドルに載る。社内機種キー
      //（atom1 / atom2 / wb2026 / verdandi）を漏らさないため公開向け短称を採番に使う
      id: `${machine.machineShort}:${i}`,
      machineKey: machine.machineShort,
      machine: machine.machineShort,
      model: e['モデル名'] || null,
      modelId,
      weights: e['重み名'] || null,
      quantum: e['量子化'] || null,
      weightSize,
      decode,
      decodeText: decode === null ? '—' : `${decode} T/s`,
      prefill,
      prefillText: prefill === null ? '—' : `${prefill} T/s`,
      ttft,
      ttftText: ttft === null ? '—' : `${ttft} 秒`,
      context,
      contextText: context === null ? '—' : context.toLocaleString('ja-JP'),
      memoryKind,
      memoryNote,
      memory,
      memoryText: memory === null ? '—' : `${memory} GB`,
      engine: eng.engine,
      engineVersion: eng.engineVersion,
      speculative: e['投機実行'] ?? '—',
      measuredAt,
      note,
      os: env['OS'],
      cpu: env['CPU'],
      ram: machine.ram,
      gpu: env['GPU'],
      sourceUrl: PUBLISH_SOURCE_URL ? machine.sourceUrl : null,
    };
  });
}

// ============================================================
// 生成本体
// ============================================================

function argValue(name) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')
    ? process.argv[i + 1]
    : null;
}

/** 生成日をローカル時刻の YYYY-MM-DD で返す（`toISOString()` は UTC 基準なので、
 *   JST 朝の実行が前日になる。記事の「更新日」とズレるためローカル日を使う） */
function localIsoDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 公開バンドルに社内アドレスを残さない: 備考等の 192.168.* を文言に置換する。
 *  「192.168.0.0/24 限定」のように直後に「限定」が続く README 表記は、接尾も一緒に畳む */
function scrubLocalAddr(value) {
  if (typeof value === 'string')
    return value.replace(/192\.168\.[\d.]+(?:\/\d{1,2})?(?: 限定)?/g, 'LAN 限定');
  if (Array.isArray(value)) return value.map(scrubLocalAddr);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrubLocalAddr(v)]));
  return value;
}

// ============================================================
// 公開バンドルの衛生: リポジトリ原文に残る社内固有情報を文言へ置換する
//   2026-12-18: 実機（verdandi）の `備考` に環境設定スクリプトのディレクトリ名と
//   社内機種名が入ったため追加。DGX Spark 機の備考には社内キー名 `atom2` への
//   言及とランチャー名が混在する（ARTICLES.md「公開してはいけない内部固有情報」）。
//   ※ 置換は長い語から行う（`verdandi-setup` を先に潰さないと `verdandi` が先に消える）
// ============================================================
const INTERNAL_NAME_MAP = [
  // 社内機種名・機種キー
  // 2026-12-19: whitebearatom1 → Urd / whitebearatom2 → Skuld。
  // 旧名も残し、過去の備考に混入しても公開しない
  ['verdandi-setup', '環境設定スクリプト'],
  ['verdandi', '実機'],
  ['WhitebearATOM1', 'DGX Spark 機'],
  ['whitebearatom1', 'DGX Spark 機'],
  ['whitebearatom2', 'Ubuntu(R9700) 機'],
  ['Urd', 'DGX Spark 機'],
  ['Skuld', 'Ubuntu(R9700) 機'],
  ['Whitebear2026', 'WSL 機'],
  ['AI TOP ATOM', 'DGX Spark 機'],
  ['GIGABYTE', 'DGX Spark 機'],
  ['wb2026', 'WSL 機'],
  ['atom2', 'Ubuntu(R9700) 機'],
  ['atom1', 'DGX Spark 機'],
  // 環境設定リポジトリ名
  ['DGXSparkLLMEnv', '環境設定リポジトリ'],
  ['Atom2LLM', '環境設定リポジトリ'],
  ['WSL-llm', '環境設定リポジトリ'],
  ['verdandi-llm', '環境設定リポジトリ'],
  // ランチャー名・社内命名（2026-12-07 に一覧・ポップアップから除去済みの方針を継続）
  ['qwen38flashnextexl3_4p05', '対照環境'],
  ['config-swift40.yml', '設定ファイル'],
  ['swift40', '対照環境'],
  ['basaltQ4ML', '対照環境'],
  ['basaltQ4', '対照環境'],
  ['strataQ3', '対照環境'],
  ['strataI2', '対照環境'],
  ['strataK4', '対照環境'],
  ['strataN4', '対照環境'],
  // 2026-12-27: NemoChonk の Hibana / vLLM ランチャー名
  ['Hibana mistral5hibana', 'Hibana 版'],
  ['mistral5hibana', 'Hibana ターゲット'],
  ['custom vLLM mistral5nano', 'custom vLLM 版'],
  ['mistral5nano', 'vLLM 版'],
];

function scrubInternalNames(value) {
  if (typeof value === 'string') {
    let out = value;
    for (const [from, to] of INTERNAL_NAME_MAP) {
      out = out.split(from).join(to);
    }
    return out;
  }
  if (Array.isArray(value)) return value.map(scrubInternalNames);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, scrubInternalNames(v)]),
    );
  return value;
}

/** 行の自由記述欄（リポジトリ原文がそのまま入る箇所）だけを置換する。
 *  `id` / `machineKey` / `machine` は www 側の管理値なので触らない */
const SCRUB_FIELDS = ['model', 'weights', 'quantum', 'speculative', 'note', 'os', 'cpu', 'gpu'];

function scrubRow(row) {
  const out = { ...row };
  for (const k of SCRUB_FIELDS) {
    if (typeof out[k] === 'string') out[k] = scrubInternalNames(out[k]);
  }
  return out;
}

async function main() {
  const out = argValue('out') ? path.resolve(ROOT, argValue('out')) : DEFAULT_OUT;

  const rows = [];
  const machineMeta = [];
  for (const machine of MACHINES) {
    console.log('[bench] Gitea 取得: ' + machine.sourceUrl + BENCH_PATH);
    const fetched = await fetchGiteaBenchmark(machine);
    const { env, entries } = validateBenchmark(machine, fetched);
    const built = buildBenchmarkRows(machine, env, entries);
    console.log('[bench] ' + machine.machineShort + ': ' + built.length + ' 行');
    rows.push(...built);
    machineMeta.push({ machine, env });
  }

  // 順位: decode の降順（計測値の無い行は末尾）
  const ranked = [...rows].sort((a, b) => {
    const av = a.decode === null ? -1 : a.decode;
    const bv = b.decode === null ? -1 : b.decode;
    if (bv !== av) return bv - av;
    return String(a.model).localeCompare(String(b.model), 'ja');
  });
  const ranks = new Map();
  ranked.forEach((r, idx) => ranks.set(r.id, idx + 1));
  for (const r of ranked) r.rank = ranks.get(r.id);
  // 保存順も順位順（decode 降順）に揃える
  rows.length = 0;
  rows.push(...ranked);

  // 原文表記（備考など）に LAN 内アドレスが書かれていたので公開前に置換する
  // 2026-12-18: 社内機種名・機種キー・リポジトリ名・ランチャー名の置換もここで行う
  for (let i = 0; i < rows.length; i++) rows[i] = scrubRow(scrubLocalAddr(rows[i]));

  const data = {
    generatedAt: localIsoDate(),
    note:
      '自社内のローカルLLM環境 4台で実測した推論性能の一覧。数値は各環境設定リポジトリの LLMBENCHMARK.json（main ブランチ）の値で、測定式は機種により異なります。DGX Spark 機と Ubuntu(R9700) 機は decode 500 トークン / prefill 約 10,800 トークン・temperature 0 基準、Ubuntu(RTX5090) 機は約 3,567 トークン入力 / 256 トークン出力・temperature 0 基準で、basalt 0.11.0 系は 7 ラウンド × 2（各版 14 サンプル・ウォームアップ除外）、Strata 0.2.44 系は ABBA 2 ペア × 3 ラウンド（各側 6 サンプル・calibration 除外）の中央値、Mistral-5-Nano-Basalt の 0.11.0 行は loopback 比較（固定 2,500 語・256 トークン出力・ABBA 2 起動 × 7 ラウンド）、実機のそれ以外の行は 7 ラウンド × 2（ウォームアップを除く 14 サンプルの中央値）、WSL 機の Strata 系は別条件（bench_strata.py r7・256 tok 出力、prefill は 3.5K prompt）です。環境状態が異なる値は比較できないため、絶対値の比較は同一セッションの対測値に限る。判定専用（decision）モデルの Clef-Flash は生成しないため decode / prefill がありません。',
    machines: machineMeta.map(({ machine, env }) => {
      const { memoryKind, memoryNote } = machineMemoryMeta(machine, env);
      return {
        key: machine.machineShort,
        label: machine.label,
        short: machine.machineShort,
        os: env['OS'],
        cpu: env['CPU'],
        gpu: env['GPU'],
        ram: machine.ram,
        memoryKind,
        memoryNote: scrubInternalNames(memoryNote),
        url: PUBLISH_SOURCE_URL ? machine.sourceUrl : null,
      };
    }),
    rows,
  };

  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('[bench] 出力: ' + path.relative(ROOT, out) + '（' + rows.length + ' 行）');
}

// 直接実行時のみ生成を行う（パース関数をテストから import できるようにする）。
// ワークスペースがジョクション経由の場合、argv のパスと import.meta.url が実パスで食い違うため
// realpath を揃えて比較する。
if (process.argv[1]) {
  const self = path.resolve(fileURLToPath(import.meta.url));
  const invoked = path.resolve(process.argv[1]);
  const same =
    self === invoked ||
    (existsSync(self) && existsSync(invoked) && realpathSync(self) === realpathSync(invoked));
  if (same) {
    main().catch((err) => {
      console.error('[bench] 失敗しました:', err.message || err);
      process.exit(1);
    });
  }
}

export { parseEngine, stripMd, toNum, validateBenchmark, buildBenchmarkRows };