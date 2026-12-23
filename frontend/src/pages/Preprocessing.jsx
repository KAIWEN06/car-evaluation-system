/**
 * Halaman Prapemrosesan (/preprocessing). Perhitungan ada di backend:
 * backend/services/ml_service.py -> split (stratified), build_encoder (One-Hot), preprocess.
 *
 * PETA BLOK:
 *  [A] run() ............... kirim test_size & random_state ke POST /preprocessing
 *  [B] Form parameter ...... proporsi testing, random state
 *  [C] Kartu ringkasan ..... missing value, duplikat, jumlah fitur, train/test
 *  [D] Distribusi kelas .... jumlah per kelas pada train & test
 *  [E] Contoh One-Hot ...... 5 baris training setelah encoding
 */
import { Play } from 'lucide-react'
import { useState } from 'react'
import { Alert, Card, Loading, PageHeader, Stat, CardSkeletons, StatSkeletons } from '../components/ui'
import { api, errorMessage } from '../lib/api'
import { CLASSES } from '../lib/constants'

export default function Preprocessing() {
  const [testSize, setTestSize] = useState(0.2)
  const [seed, setSeed] = useState(42)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  // [A] Jalankan prapemrosesan di backend
  async function run(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setData((await api.post('/preprocessing', { test_size: Number(testSize), random_state: Number(seed) })).data)
    } catch (e) {
      setData(null)
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Prapemrosesan Data" description="Pemeriksaan kualitas data, pembagian data stratified, lalu One-Hot Encoding yang hanya dipelajari dari data training." />
      {/* [B] Form parameter */}
      <form onSubmit={run} className="card mb-4 flex flex-wrap items-end gap-3">
        <label>
          <span className="label">Proporsi testing (0,1–0,4)</span>
          <input className="input" type="number" step="0.05" min="0.1" max="0.4" required value={testSize} onChange={(e) => setTestSize(e.target.value)} />
        </label>
        <label>
          <span className="label">Random state</span>
          <input className="input" type="number" min="0" required value={seed} onChange={(e) => setSeed(e.target.value)} />
        </label>
        <button className="btn" disabled={busy}><Play size={16} aria-hidden /> Jalankan prapemrosesan</button>
      </form>
      {error && <Alert type="error">{error}</Alert>}
      {busy && <Loading text="Memproses data…"><StatSkeletons /><CardSkeletons className="mt-4 space-y-4" /></Loading>}
      {!busy && data && (
        <div className="fade-in space-y-4">
          {/* [C] Kartu ringkasan */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Missing value" value={data.total_missing} note={data.total_missing ? 'Baris terkait dibuang sebelum pembagian' : 'Tidak ada nilai kosong'} />
            <Stat label="Baris duplikat" value={data.duplicate_rows} />
            <Stat label="Fitur sebelum → sesudah" value={`${data.raw_features} → ${data.encoded_features}`} note="One-Hot Encoding" />
            <Stat label="Data training / testing" value={`${data.train_count} / ${data.test_count}`} note="Stratified sampling" />
          </div>
          {/* [D] Distribusi kelas */}
          <Card title="Distribusi kelas setelah pembagian data">
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Kelas</th><th>Training</th><th>Testing</th></tr></thead>
                <tbody>
                  {CLASSES.map((c) => <tr key={c}><td>{c}</td><td>{data.train_distribution[c]}</td><td>{data.test_distribution[c]}</td></tr>)}
                </tbody>
              </table>
            </div>
          </Card>
          {/* [E] Contoh One-Hot Encoding */}
          <Card title="Contoh hasil One-Hot Encoding (5 baris training)">
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr>{data.feature_names.map((n) => <th key={n}>{n}</th>)}</tr></thead>
                <tbody>
                  {data.encoded_sample.map((row, i) => <tr key={i}>{data.feature_names.map((n) => <td key={n}>{row[n]}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}
