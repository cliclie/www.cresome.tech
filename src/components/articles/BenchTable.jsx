import { useMemo, useState } from 'react';
import useBench from '../../data/articles/useBench.js';
import BenchDetailModal from './BenchDetailModal.jsx';

/**
 * ローカルLLMベンチマーク一覧
 *  - 全列ソート可能（ヘッダークリックで昇降順を切り替え）
 *  - ヘッダー行と先頭2列（順位・モデル名）を固定表示、それ以外は縦横スクロール
 *  - 行をクリックすると詳細諸元をポップアップ表示
 */
const COLUMNS = [
  { key: 'rank', label: '順位', kind: 'num', pin: 0, first: 1, width: '58px' },
  { key: 'model', label: 'モデル名', kind: 'text', pin: 1, first: -1, width: '240px' },
  { key: 'decode', label: 'decode (T/s)', kind: 'num', first: -1 },
  { key: 'prefill', label: 'prefill (T/s)', kind: 'num', first: -1 },
  { key: 'context', label: 'CTX', kind: 'num', first: -1 },
  { key: 'machine', label: '検証機', kind: 'text', first: 1 },
];

const PIN_OFFSET = ['0px', '58px'];

/** モデル名列の表示値。HuggingFace ID（提供者/モデル名）を優先し、無い行はモデル名にフォールバック */
const modelLabel = (r) => r.modelId || r.model || '';

/** K / M 換算値の小数末尾を詰める（最大1桁。256 → "256"、976.5625 → "976.6"） */
const trimCtx = (n) => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

function isEmpty(v) {
  return v === null || v === undefined || v === '';
}

/** decode / prefill ほか整数値の表示（桁区切り。右寄せは .bench-num） */
const num = (v) => (v === null || v === undefined ? '—' : v.toLocaleString('ja-JP'));

/** decode / prefill: 小数点第2位四捨五入（3位丸め）+ 桁区切り・**2桁固定表示**（71.2 → 71.20） */
const rate = (v) =>
  v === null || v === undefined
    ? '—'
    : (Math.round(v * 100) / 100).toLocaleString('ja-JP', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

/** CTX: 1024 基準の K / M 表記（262,144 → 256K / 1,048,576 → 1M）。ソートは生の数値で行う */
const ctx = (v) => {
  if (v === null || v === undefined) return '—';
  if (v >= 1048576) return trimCtx(v / 1048576) + 'M';
  if (v >= 1024) return trimCtx(v / 1024) + 'K';
  return String(v);
};

/**
 * 列ソート。値の無い行（未計測・未記載）は昇降順どちらでも常に末尾へ寄せる。
 * モデル名列は表示値（HF ID → モデル名）で比較する。
 */
function sortRows(list, col, dir) {
  const val = (x) => (col.key === 'model' ? modelLabel(x) : x[col.key]);
  const tie = (x, y) => {
    const r = String(x.model ?? '').localeCompare(String(y.model ?? ''), 'ja', {
      numeric: true,
    });
    return r !== 0 ? r : String(x.id).localeCompare(String(y.id));
  };
  return [...list].sort((x, y) => {
    const a = val(x);
    const b = val(y);
    if (isEmpty(a) && isEmpty(b)) return tie(x, y);
    if (isEmpty(a)) return 1;
    if (isEmpty(b)) return -1;
    const r =
      col.kind === 'num'
        ? Number(a) - Number(b)
        : String(a).localeCompare(String(b), 'ja', { numeric: true });
    return r !== 0 ? r * dir : tie(x, y);
  });
}

export default function BenchTable() {
  const bench = useBench();
  if (!bench) {
    return <p className="bench-hint">ベンチマークデータを読み込んでいます…</p>;
  }
  return <BenchTableInner bench={bench} />;
}

function BenchTableInner({ bench }) {
  const [sort, setSort] = useState({ key: 'rank', dir: 1 });
  const [detail, setDetail] = useState(null);

  const rows = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key) || COLUMNS[0];
    return sortRows(bench.rows, col, sort.dir);
  }, [bench, sort]);

  const onSort = (col) => {
    setSort((prev) =>
      prev.key === col.key
        ? { key: col.key, dir: -prev.dir }
        : { key: col.key, dir: col.first }
    );
  };

  return (
    <>
      <BenchTableBody rows={rows} sort={sort} onSort={onSort} onOpen={setDetail} />
      {detail && <BenchDetailModal row={detail} onClose={() => setDetail(null)} />}
    </>
  );
}

/** テーブル本体（ヘッダー行と先頭2列を固定する） */
function BenchTableBody({ rows, sort, onSort, onOpen }) {
  return (
    <>
      <div className="bench-scroll" role="region" aria-label="ベンチマーク一覧" tabIndex="0">
        <table className="bench-table">
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={
                    'bench-th' +
                    (col.pin !== undefined ? ' bench-pin bench-pin-' + col.pin : '') +
                    (col.pin === 0 ? ' bench-col-rank' : '')
                  }
                  style={{
                    left: col.pin !== undefined ? PIN_OFFSET[col.pin] : undefined,
                    minWidth: col.width,
                  }}
                  aria-sort={
                    sort.key === col.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    className="bench-sort"
                    onClick={() => onSort(col)}
                    title={col.label + ' でソート'}
                  >
                    <span>{col.label}</span>
                    <span className="bench-sort-mark">
                      {sort.key === col.key ? (sort.dir === 1 ? '▲' : '▼') : '⇅'}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className="bench-row"
                tabIndex={0}
                onClick={() => onOpen(r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpen(r);
                  }
                }}
              >
                <td className="bench-td bench-pin bench-pin-0 bench-col-rank">{num(r.rank)}</td>
                <td className="bench-td bench-pin bench-pin-1 bench-model">
                  <span className="bench-model-cell">
                    {r.modelId ? (
                      <a
                        className="bench-model-link"
                        href={'https://huggingface.co/' + r.modelId}
                        target="_blank"
                        rel="noreferrer noopener"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {r.modelId}
                      </a>
                    ) : (
                      r.model || '—'
                    )}
                  </span>
                </td>
                <td className="bench-td bench-num" title={r.decodeText}>
                  {rate(r.decode)}
                </td>
                <td className="bench-td bench-num" title={r.prefillText}>
                  {rate(r.prefill)}
                </td>
                <td className="bench-td bench-num">{ctx(r.context)}</td>
                <td className="bench-td">{r.machine}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="bench-hint">
        列ヘッダーでソート、行をクリックすると詳細諸元を表示します。「順位」は decode 速度の代表値順です。
        一覧はブラウザ幅に追従して広がりますが、6 列あるため横幅が約 720px を下回ると横向きスクロールが表示されます。
      </p>
    </>
  );
}