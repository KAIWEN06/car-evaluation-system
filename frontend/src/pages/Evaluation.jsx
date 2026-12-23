/**
 * Halaman Evaluasi Performa (/evaluation). Semua angka dihitung di backend
 * (backend/services/ml_service.py -> compute_metrics); halaman ini hanya menampilkan.
 *
 * PETA BLOK:
 *  [A] cellStyle ........... pewarnaan sel confusion matrix
 *  [B] Kartu metrik ........ accuracy, precision, recall, F1, Kappa, waktu
 *  [C] Confusion matrix .... tabel aktual vs prediksi
 *  [D] Performa per kelas .. grafik batang precision/recall/F1
 *  [E] Laporan klasifikasi . tabel per kelas + rata-rata macro
 *  [F] Analisis ............ narasi dari ml_service.analyse
 */
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Alert, Card, ErrorState, Loading, PageHeader, Stat, CardSkeletons, StatSkeletons } from '../components/ui'
import { useApi } from '../lib/api'
import { percent, seconds } from '../lib/constants'

// [A] Dua rentang warna agar kontras teks tetap terbaca. ratio = nilai sel / nilai sel terbesar.
const cellStyle = (ratio) =>
  ratio > 0.5 ? { background: '#0f1f3d', color: '#fff' } : { background: `rgba(37,99,235,${0.05 + ratio * 0.7})`, color: '#0f172a' }

export default function Evaluation() {
  const { data: e, error, status, loading, reload } = useApi('/model/evaluation')
  const header = <PageHeader title="Evaluasi Performa" description="Hasil pengujian model MLP pada data testing." />
  if (status === 409) return <>{header}<Alert>{error} <Link to="/training" className="font-semibold underline">Buka Pelatihan Model</Link></Alert></>
  if (error) return <>{header}<ErrorState message={error} retry={reload} /></>
  if (loading || !e) return <>{header}<Loading text="Memuat evaluasi…"><StatSkeletons count={8} className="grid grid-cols-2 gap-4 lg:grid-cols-4" /><CardSkeletons /></Loading></>
  const max = Math.max(...e.confusion_matrix.flat(), 1)
  return (
    <>
      {header}
      {e.dataset_changed && <Alert>Dataset aktif berubah sejak pelatihan. Hasil di bawah milik dataset {e.dataset_name}.</Alert>}
      {/* [B] Kartu metrik */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Accuracy" value={percent(e.accuracy)} />
        <Stat label="Precision (macro)" value={percent(e.precision_macro)} />
        <Stat label="Recall (macro)" value={percent(e.recall_macro)} />
        <Stat label="F1-Score (macro)" value={percent(e.f1_macro)} />
        <Stat label="Cohen's Kappa" value={e.cohen_kappa.toFixed(4)} />
        <Stat label="Waktu pelatihan" value={seconds(e.training_time)} />
        <Stat label="Waktu prediksi" value={seconds(e.prediction_time)} note={`${e.test_count} data testing`} />
        <Stat label="Data training / testing" value={`${e.train_count} / ${e.test_count}`} note={`Hidden ${e.params.hidden_layers.join(', ')}, ${e.params.activation}, ${e.params.solver}`} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* [C] Confusion matrix */}
        <Card title="Confusion matrix">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm tabular-nums">
              <caption className="mb-2 text-xs text-slate-500">Baris: kelas aktual. Kolom: kelas prediksi.</caption>
              <thead><tr><td />{e.labels.map((l) => <th key={l} scope="col" className="p-2">{l}</th>)}</tr></thead>
              <tbody>
                {e.confusion_matrix.map((row, i) => (
                  <tr key={e.labels[i]}>
                    <th scope="row" className="p-2 text-left">{e.labels[i]}</th>
                    {row.map((v, j) => (
                                      <td key={j} className="border-2 border-white p-3 font-semibold" style={cellStyle(v / max)}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        {/* [D] Performa per kelas */}
        <Card title="Performa per kelas">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={e.classification_report} margin={{ left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" />
              <YAxis domain={[0, 1]} />
              <Tooltip formatter={(v) => percent(v)} />
              <Legend />
              <Bar dataKey="precision" name="Precision" fill="#0f1f3d" />
              <Bar dataKey="recall" name="Recall" fill="#2563eb" />
              <Bar dataKey="f1" name="F1" fill="#93c5fd" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      {/* [E] Laporan klasifikasi */}
      <Card title="Laporan klasifikasi" className="mt-4">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Kelas</th><th>Precision</th><th>Recall</th><th>F1-Score</th><th>Jumlah data</th></tr></thead>
            <tbody>
              {e.classification_report.map((r) => (
                <tr key={r.label}><td className="font-semibold">{r.label}</td><td>{percent(r.precision)}</td><td>{percent(r.recall)}</td><td>{percent(r.f1)}</td><td>{r.support}</td></tr>
              ))}
              <tr className="font-semibold"><td>Rata-rata macro</td><td>{percent(e.precision_macro)}</td><td>{percent(e.recall_macro)}</td><td>{percent(e.f1_macro)}</td><td>{e.test_count}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
      {/* [F] Analisis */}
      <Card title="Analisis hasil pengujian" className="mt-4">
        <ul className="list-disc space-y-2 pl-5 text-sm">{e.analysis.map((line) => <li key={line}>{line}</li>)}</ul>
      </Card>
    </>
  )
}
