import BenchTable from '../../components/articles/BenchTable.jsx';
import useBench from '../../data/articles/useBench.js';

/**
 * 記事1: ローカル環境でローカルLLMをローカルな条件でベンチマーク
 * 一覧データは scripts/fetch-llm-bench.mjs が各環境設定リポジトリの LLMBENCHMARK.json（main）から生成する。
 */
export default function LocalLlmBench() {
  const bench = useBench();

  return (
    <article className="article-body">
      <p className="lead">
        いままで測定してきた、自社内のローカル環境で動作させているローカルLLMモデルの性能を一覧で表示します。
        単位 T/s はトークン毎秒（decode = 生成速度、prefill = 入力読み込み速度）です。
      </p>
      <p className="lead">
        みどころは、今回の更新（2026-12-18）で、WSL2 上で動かしていた RTX 5090 環境を実機
        （Ubuntu 26.04.1 LTS + AMD Ryzen 9 9950X 128GB + RTX 5090 32GB）へ移植し、一覧を 27 環境に更新したこと。
        WSL 機の測定記録はそのまま残しています。検証機表記は OS 表記の <code>Ubuntu</code> が 3 台で重複するため、
        GPU で書き分けて <code>Ubuntu(RTX5090)</code> / <code>Ubuntu(R9700)</code> にしました。
      </p>
      <p className="lead">
        実機（Ubuntu(RTX5090) 機）では basalt 0.8.0 が Qwen4-35B-A3B の派生を decode 1,154.9 T/s まで引き上げ、全件首位です
        （WSL 機の 808.1 T/s の 1.43 倍）。prefill 首位も同機の 41,680.4 T/s でした。
        Strata は 0.2.33 / engine 0.1.83 で decode 268.53 T/s（WSL 機の 0.2.19 時点 178.41 T/s 比 +50%）。
        WSL 機から続く Qwen4 系は decode 792.6 T/s・743 T/s で 5 位・6 位に残っています。
        DGX Spark 機は Infernix 系エンジン（FastQ-RHT16）が decode 94.28 T/s（同日ベースライン 42.47 T/s の 2.22 倍）、
        Qwen4-35B-A3B は ExLlamaV3 1.7.4 採用で decode 83.24 T/s（1.7.0 時点 67.54 T/s から +23%）です。
        Ubuntu(R9700) 機は vLLM-Radiance 1.0.736 が Qwen3-VL-8B を decode 62.85 T/s（1.0.425 比 +22.3%）まで上げました。
      </p>

      {bench && (
        <div className="article-meta reveal">
          <div className="article-meta-row">
            <span className="article-meta-label">測定環境</span>
            <span className="article-meta-value">
        {bench.machines.map((m) => m.short + '（' + m.memoryKind + '）').join(' / ')}
            </span>
          </div>
          <div className="article-meta-row">
            <span className="article-meta-label">測定条件</span>
            <span className="article-meta-value">
        単一リクエスト・temperature 0 基準（各環境の実測集計値で、機種により測定日と測定式が異なります。
        DGX Spark 機と Ubuntu(R9700) 機は decode 500 トークン / prefill 約 10,800 トークン、
        Ubuntu(RTX5090) 機は約 3,567 トークン入力 / 256 トークン出力の 7 ラウンド × 2
        （ウォームアップを除く 14 サンプルの中央値）、WSL 機の Strata 系は別条件で、
        bench_strata.py r7・256 tok 出力・median（prefill は 3.5K prompt）です）
            </span>
          </div>
          <div className="article-meta-row">
            <span className="article-meta-label">掲載件数</span>
            <span className="article-meta-value">
        {bench.rows.length} 環境（データ生成日 {bench.generatedAt}）
            </span>
          </div>
          <div className="article-meta-row">
            <span className="article-meta-label">検証機</span>
            <span className="article-meta-value article-meta-list">
        {bench.machines.map((m) => (
          <span key={m.key}>{m.label}</span>
        ))}
            </span>
          </div>
        </div>
      )}

      <div className="reveal">
        <BenchTable />
      </div>

      {bench && (
        <>
          <p className="article-note reveal">{bench.note}</p>

          <h3 className="article-h3 reveal">メモリ値の読み方</h3>
          <div className="article-list reveal">
            {bench.machines.map((m) => (
        <p className="article-list-item" key={m.key}>
          <strong>{m.short}</strong>（{m.memoryKind}）: {m.memoryNote}
        </p>
            ))}
          </div>
        </>
      )}
    </article>
  );
}