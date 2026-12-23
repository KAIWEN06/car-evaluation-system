/**
 * Halaman Klasifikasi Mobil (/predict). Tidak ada perhitungan di sini:
 * form 6 fitur -> POST /predict -> backend/routers/predict.py (predict)
 * -> backend/services/ml_service.py (predict: One-Hot + MLP predict_proba).
 *
 * PETA BLOK:
 *  [A] submit() ............ kirim fitur ke backend, simpan hasil/error
 *  [B] Form karakteristik .. 6 dropdown (FEATURES di lib/constants.js)
 *  [C] Hasil klasifikasi ... kelas hasil + probabilitas
 *  [D] Bar probabilitas .... probabilitas tiap kelas (CLASSES)
 */
import { Car } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Badge, Card, Loading, PageHeader } from '../components/ui'
import { api, errorMessage } from '../lib/api'
import { CLASSES, CLASS_COLORS, CLASS_NAMES, DISCLAIMER, FEATURES, percent } from '../lib/constants'

export default function Predict() {
  const [form, setForm] = useState({})
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  // [A] Kirim fitur ke backend
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      setResult((await api.post('/predict', form)).data)
    } catch (e) {
      setError({ text: errorMessage(e), untrained: e.response?.status === 409 })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Klasifikasi Mobil" description="Isi enam karakteristik kendaraan untuk diklasifikasikan oleh model MLP yang tersimpan." />
      <Alert>{DISCLAIMER}</Alert>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* [B] Form karakteristik kendaraan */}
        <Card title="Karakteristik kendaraan">
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <label key={f.key}>
                <span className="label">{f.label} <span className="font-normal text-slate-500">({f.key})</span></span>
                <select className="input" required disabled={busy} value={form[f.key] || ''} onChange={(e) => { setForm({ ...form, [f.key]: e.target.value }); setResult(null) }}>
                  <option value="" disabled>Pilih…</option>
                  {f.values.map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
            ))}
            <button className="btn sm:col-span-2" disabled={busy}><Car size={16} aria-hidden /> Klasifikasikan</button>
          </form>
        </Card>
        {/* [C] Hasil klasifikasi */}
        <Card title="Hasil klasifikasi">
          {busy && <Loading text="Mengklasifikasikan…" />}
          {error && <Alert type="error">{error.text} {error.untrained && <Link to="/training" className="font-semibold underline">Latih model</Link>}</Alert>}
          {!busy && !error && !result && <p className="text-sm text-slate-500">Belum ada hasil klasifikasi.</p>}
          {result && (
            <div className="fade-in" aria-live="polite">
              <div className="mb-5 text-center">
                <div className="font-display text-5xl font-bold uppercase" style={{ color: CLASS_COLORS[result.result] }}>{result.result}</div>
                <div className="mt-1 text-sm text-slate-600">{CLASS_NAMES[result.result]} , probabilitas {percent(result.confidence)}</div>
              </div>
              {/* [D] Probabilitas per kelas */}
              <div className="space-y-3">
                {CLASSES.map((c) => (
                  <div key={c}>
                    <div className="mb-1 flex justify-between text-sm"><Badge value={c} /><span className="tabular-nums">{percent(result.probabilities[c])}</span></div>
                    <div className="h-2 rounded bg-slate-100"><div className="h-2 rounded" style={{ width: `${result.probabilities[c] * 100}%`, background: CLASS_COLORS[c] }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
