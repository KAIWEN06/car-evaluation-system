import { useState } from 'react'
import { Alert, Card, PageHeader } from '../components/ui'
import { API_URL, getToken, setToken, useApi } from '../lib/api'
import { DISCLAIMER } from '../lib/constants'

export default function About() {
  const health = useApi('/health')
  const [token, setValue] = useState(getToken())
  return (
    <>
      <PageHeader title="About System" description="Proyek Akhir Data Mining · Universitas Katolik De La Salle Manado · 2026" />
      <Alert>{DISCLAIMER}</Alert>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Penelitian">
          <p className="text-sm font-semibold">Klasifikasi Kelayakan Mobil Berdasarkan Karakteristik Kendaraan Menggunakan Multilayer Perceptron</p>
          <p className="mt-3 text-sm">Kelompok 11</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            <li>Kevin Sondakh (24013023)</li>
            <li>Andriano Darinding (24013011)</li>
            <li>Timothy Mumek (24013017)</li>
          </ul>
          <p className="mt-3 text-sm">Dataset: <a className="text-blue-700 underline" href="https://archive.ics.uci.edu/dataset/19/car+evaluation" target="_blank" rel="noreferrer">UCI Car Evaluation</a> (M. Bohanec, 1997).</p>
        </Card>
        <Card title="Teknologi">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Frontend: React, Vite, Tailwind CSS, Recharts, Lucide, Axios</li>
            <li>Backend: FastAPI, Pandas, NumPy, Scikit-learn, Joblib</li>
            <li>Database: PostgreSQL (SQLite untuk pengembangan lokal)</li>
            <li>Metode: One-Hot Encoding + MLPClassifier, split stratified 80:20</li>
          </ul>
        </Card>
        <Card title="Status backend">
          <p className="text-sm break-all">API: {API_URL}</p>
          <p className="mt-1 text-sm">{health.loading ? 'Memeriksa…' : health.error ? health.error : `Online · database ${health.data.database} · model ${health.data.model_trained ? 'terlatih' : 'belum dilatih'}`}</p>
        </Card>
        <Card title="Token admin">
          <label>
            <span className="label">{health.data?.admin_token_required ? 'Diperlukan untuk upload, training, dan hapus riwayat' : 'Server ini tidak mewajibkan token'}</span>
            <input className="input" type="password" autoComplete="off" value={token} onChange={(e) => { setValue(e.target.value); setToken(e.target.value) }} />
          </label>
          <p className="mt-2 text-xs text-slate-500">Disimpan hanya selama tab browser ini terbuka.</p>
        </Card>
      </div>
    </>
  )
}
