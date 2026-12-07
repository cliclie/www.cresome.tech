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
        みどころは、今回の更新（2026-12-07）で 3 台分の測定データを統一 JSON
        （各環境設定リポジトリの <code>LLMBENCHMARK.json</code>）へ集約し、一覧を 14 環境に更新したこと。
        行をクリックしたときの詳細諸元に、TTFT（応答が始まるまでの時間）・量子化形式・投機実行の計測値が加わりました。
      </p>
      <p className="lead">
        Qwen4-35B-A3B が今回初めて計測されました。WSL 機（basalt 0.7.0・NVFP4・ctx 1,048,576 ネイティブ）は
        decode 744.965 T/s・prefill 14,852.5 T/s が全件首位、TTFT は 0.209 秒です。
        DGX Spark 機の同モデル（EXL3 5.13bpw・自己校正）は decode 67.54 T/s・prefill 2,482.37 T/s です。
        また WSL 機では basalt 0.7.0 が Qwen3.8 Flash-Next 125B を decode 297.545 T/s（prefill 5,285.4 T/s）、
        Qwen3.8-27B を 288.66 T/s（prefill 13,233.1 T/s）まで引き上げ、2 位・3 位になりました。
        前回首位の Strata IQ3_S（178.41 T/s）は 4 位です。
        Ubuntu 機の hipfire 0.4.8 は decode 154.26 T/s・prefill 4,148.75 T/s を記録しています。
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
        単一リクエスト・decode 500 トークン / prefill 約 10,800 トークン・temperature 0
        （各環境の実測集計値。機種により測定日が異なります。WSL 機の Strata 系は別条件で、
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