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
        みどころは、今回の更新（2026-12-27）で、DGX Spark に NemoChonk-Nano-95B-A7B-Preview の
        Hibana 版を追加し、実機の basalt 5 行を 0.11.0 へ、Strata 2 行を 0.2.44 へ再測定して、
        一覧を 31 環境に更新したことです。WSL 機の測定記録はそのまま残しています。
      </p>
      <p className="lead">
        実機（Ubuntu(RTX5090) 機）では、Muse-Glimmer-1.5-30B が decode 1,546.1 T/s で全件首位、
        Qwen4-35B-A3B の NVFP4 mlfix が prefill 40,057.02 T/s で全件首位です。DGX Spark の新規 Hibana 版は
        decode 79.37 T/s、prefill 5,431.51 T/s、実機の Strata 0.2.44 版（NemoChonk）は decode 442.5 T/s でした。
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
        Ubuntu(RTX5090) 機は約 3,567 トークン入力 / 256 トークン出力基準で、
        basalt 0.11.0 系は 7 ラウンド × 2（各版 14 サンプル・ウォームアップ除外）、
        Strata 0.2.44 系は ABBA 2 ペア × 3 ラウンド（各側 6 サンプル・calibration 除外）の中央値、
        Mistral-5-Nano-Basalt の 0.11.0 行は loopback 比較（固定 2,500 語・256 トークン出力、
        ABBA 2 起動 × 7 ラウンド）、実機のそれ以外の行は 7 ラウンド × 2
        （ウォームアップを除く 14 サンプルの中央値）、
        WSL 機の Strata 系は別条件で、bench_strata.py r7・256 tok 出力・median（prefill は 3.5K prompt）です）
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