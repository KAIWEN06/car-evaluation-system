/**
 * Halaman Pelatihan Model (/training). Tidak ada perhitungan ML di sini:
 * hanya form parameter -> POST /model/train -> training sebenarnya di
 * backend/services/ml_service.py (train, build_pipeline, fit_pipeline).
 *
 * PETA BLOK:
 *  [A] DEFAULTS, NUMBERS ... nilai awal & daftar input angka
 *  [B] parseHiddenLayers ... validasi "16" / "32,16" -> [32, 16]
 *  [C] train() ............. kirim parameter ke backend
 *  [D] Form Parameter MLP .. input hyperparameter
 *  [E] Panel status ........ status, waktu, iterasi, konvergen
 *  [F] Kurva loss .......... grafik loss per iterasi
 */
import { Loader2, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Alert, Card, ErrorState, Loading, PageHeader, Stat, StatSkeletons } from '../components/ui'
import { api, errorMessage, useApi } from '../lib/api'
import { dateTime, seconds } from '../lib/constants'

// [A] Nilai awal & input angka
const DEFAULTS = { hidden_layers: '16', activation: 'relu', solver: 'adam', learning_rate: 0.001, max_iter: 1000, alpha: 0.0001, test_size: 0.2, random_state: 42 }

const NUMBERS = [
  ['learning_rate', 'Learning rate', { min: 0.00001, max: 1, step: 'any' }],
  ['max_iter', 'Max iteration', { min: 10, max: 5000, step: 1 }],
  ['alpha', 'Alpha (regularisasi L2)', { min: 0, max: 10, step: 'any' }],
  ['test_size', 'Proporsi testing', { min: 0.1, max: 0.4, step: 'any' }],
  ['random_state', 'Random state', { min: 0, step: 1 }],
]

// [B] Validasi hidden layer: 1-3 bilangan bulat 1-256. Return array angka, atau null bila tidak valid.
function parseHiddenLayers(text) {
  const layers = text.split(',').map((v) => Number(v.trim()))
  const invalid = layers.length > 3 || layers.some((n) => !Number.isInteger(n) || n < 1 || n > 256)
  return invalid ? null : layers
}

export default function Training() {
  const [form, setForm] = useState(DEFAULTS)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const status = useApi('/model/status')
  const evaluation = useApi('/model/evaluation')
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // [C] Kirim parameter ke backend untuk dilatih
  async function train(event) {
    event.preventDefault()
    const layers = parseHiddenLayers(form.hidden_layers)
    if (!layers) {
      setMessage({ type: 'error', text: 'Hidden layer: 1–3 angka (1–256), pisahkan dengan koma.' })
      return
    }
    const body = { hidden_layers: layers, activation: form.activation, solver: form.solver }
    NUMBERS.forEach(([key]) => { body[key] = Number(form[key]) })
    setBusy(true)
    setMessage(null)
    try {
      const { data } = await api.post('/model/train', body)
      setMessage({ type: 'success', text: `Pelatihan selesai dalam ${seconds(data.training_time)}.` })
      status.reload()
      evaluation.reload()
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) })
    } finally {
      setBusy(false)
    }
  }

  const m = status.data
  const loss = evaluation.data?.loss_curve.map((value, i) => ({ iterasi: i + 1, loss: value }))
  return (
    <>
      <PageHeader title="Pelatihan Model" description="Atur parameter lalu latih Multilayer Perceptron melalui API Python." />
      {message && <Alert type={message.type}>{message.text} {message.type === 'success' && <Link to="/evaluation" className="font-semibold underline">Lihat evaluasi performa</Link>}</Alert>}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* [D] Form parameter MLP */}
        <Card title="Parameter MLP" className="lg:col-span-2">
          <form onSubmit={train}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className="label">Neuron hidden layer</span>
                <input className="input" required value={form.hidden_layers} onChange={set('hidden_layers')} placeholder="16 atau 32,16" />
              </label>
              <label>
                <span className="label">Fungsi aktivasi</span>
                <select className="input" value={form.activation} onChange={set('activation')}>
                  {['relu', 'tanh', 'logistic', 'identity'].map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
              <label>
                <span className="label">Solver</span>
                <select className="input" value={form.solver} onChange={set('solver')}>
                  {['adam', 'sgd', 'lbfgs'].map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
              {NUMBERS.map(([key, label, props]) => (
                <label key={key}>
                  <span className="label">{label}</span>
                  <input className="input" type="number" required {...props} value={form[key]} onChange={set(key)} />
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">Hindari memilih parameter hanya berdasarkan skor data testing, karena membuat estimasi performa menjadi optimistis.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn px-6" disabled={busy}>
                {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Play size={16} aria-hidden />}
                {busy ? 'Melatih model…' : 'Latih Model'}
              </button>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setForm(DEFAULTS)}>
                <RotateCcw size={16} aria-hidden /> Konfigurasi awal
              </button>
            </div>
          </form>
        </Card>
        {/* [E] Panel status pelatihan */}
        <div className="space-y-4">
          {status.error && <ErrorState message={status.error} retry={status.reload} />}
          {!m && status.loading && <Loading><StatSkeletons count={3} className="space-y-4" /></Loading>}
          {m && (
            <>
              <Stat label="Status pelatihan" value={busy || m.training ? 'Berjalan…' : m.trained ? 'Terlatih' : 'Belum dilatih'} note={m.trained ? dateTime(m.trained_at) : null} />
              <Stat label="Waktu pelatihan" value={m.trained ? seconds(m.training_time) : '–'} />
              <Stat label="Iterasi" value={m.trained ? m.n_iter : '–'} note={m.trained ? (m.converged ? 'Konvergen' : 'Belum konvergen') : null} />
            </>
          )}
        </div>
      </div>
      {/* [F] Kurva loss */}
      {loss?.length > 0 && (
        <Card title="Kurva loss pelatihan (model tersimpan)" className="mt-4">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={loss}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="iterasi" />
              <YAxis />
              <Tooltip formatter={(v) => v.toFixed(4)} labelFormatter={(v) => `Iterasi ${v}`} />
              <Line dataKey="loss" stroke="#2563eb" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}
    </>
  )
}
