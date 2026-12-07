import { useEffect, useState } from 'react';

/**
 * ベンチマークデータ（scripts/fetch-llm-bench.mjs が生成する JSON）を遅延読み込みする。
 * 静的 import だとメインバンドル（three.js 由来で既に大きい）に 70KB 超が乗るため、
 * 記事を開いたときだけ別チャンクとして取得する。
 *
 * 読み込みはモジュールレベルの単一 pending promise に集約し、各購読は自前の alive
 * フラグで更新を受ける。旧実装は effect ごとの listeners 集合と import 解決時の
 * finally 削除使っていたため、StrictMode の効果二重実行や複数コンポーネント
 * （記事本文と一覧）の import が絡み合って setData が取りこぼされ、
 * dev 環境で「ベンチマークデータを読み込んでいます…」のまま固まる競合が起きていた
 * （2026-12-07 に修正。本番ビルドでは StrictMode の二重実行が無いため顕在化しない）。
 */
let cache = null;
let pending = null;

const loadBench = () => {
  if (!pending) {
    pending = import('./llm-bench.json')
      .then((m) => {
        cache = m.default || m;
      })
      .catch(() => {
        cache = null;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
};

export default function useBench() {
  const [data, setData] = useState(cache);

  useEffect(() => {
    if (cache !== null) {
      setData(cache);
      return undefined;
    }
    let alive = true;
    loadBench().then(() => {
      if (alive) setData(cache);
    });
    return () => {
      alive = false;
    };
  }, []);

  return data;
}