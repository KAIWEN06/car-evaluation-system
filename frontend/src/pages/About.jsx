/**
 * Halaman Tentang Sistem (/about). Informasi statis + status server (GET /health).
 *
 * PETA BLOK:
 *  [A] TEAM ................ anggota kelompok
 *  [B] Preload foto ........ tunggu foto selesai di-decode
 *  [C] Foto tim
 *  [D] Penelitian & Teknologi
 *  [E] Status server ....... hasil /health
 *  [F] Token admin ......... disimpan di sessionStorage
 */
import { useEffect, useState } from 'react'
import ano from '../assets/ano.png'
import kevin from '../assets/kevin.png'
import moti from '../assets/moti.png'
import { Alert, Card, Loading, PageHeader, Skeleton } from '../components/ui'
import { API_URL, getToken, setToken, useApi } from '../lib/api'
import { DISCLAIMER } from '../lib/constants'

// [A] Anggota kelompok
const TEAM = [
  { name: 'Kevin Sondakh', nim: '24013023', photo: kevin },
  { name: 'Andriano Darinding', nim: '24013011', photo: ano },
  { name: 'Timothy Mumek', nim: '24013017', photo: moti },
]

export default function About() {
  const health = useApi('/health')
  const [token, setValue] = useState(getToken())
  const [photosReady, setPhotosReady] = useState(false)
  // [B] Tunggu ketiga foto selesai di-decode agar muncul serentak.
  useEffect(() => {
    let active = true
    Promise.allSettled(TEAM.map(({ photo }) => {
      const image = new Image()
      image.src = photo
      return image.decode()
    })).then(() => active && setPhotosReady(true))
    return () => { active = false }
  }, [])
  return (
    <>
      <PageHeader title="Tentang Sistem" description="Proyek Akhir Data Mining, Universitas Katolik De La Salle Manado, 2026" />
      <Alert>{DISCLAIMER}</Alert>
      {/* multiply melebur latar putih foto ke warna halaman; mask memudarkan bagian bawah badan. */}
      {/* [C] Foto tim */}
      <ul className="isolate mx-auto my-6 grid max-w-2xl grid-cols-3 gap-2 bg-slate-100 sm:gap-6">
        {TEAM.map(({ name, nim, photo }) => (
          <li key={nim} className="text-center">
            {photosReady
              ? <img src={photo} alt={name} className="fade-in aspect-[3/4] w-full object-cover object-top mix-blend-multiply brightness-[1.02] [mask-image:linear-gradient(to_bottom,black_70%,transparent)]" />
              : <Skeleton className="aspect-[3/4] w-full" />}
            <p className="text-sm font-semibold text-navy-900">{name}</p>
            <p className="text-xs tabular-nums text-slate-600">{nim}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* [D] Penelitian & teknologi */}
        <Card title="Penelitian">
          <p className="text-sm font-semibold">Klasifikasi Kelayakan Mobil Berdasarkan Karakteristik Kendaraan Menggunakan Multilayer Perceptron</p>
          <p className="mt-3 text-sm">Kelompok 11</p>
          <p className="mt-3 text-sm">Dataset: <a className="text-blue-700 underline" href="https://archive.ics.uci.edu/dataset/19/car+evaluation" target="_blank" rel="noreferrer">UCI Car Evaluation</a> (M. Bohanec, 1997).</p>
        </Card>
        <Card title="Teknologi">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Antarmuka: React, Vite, Tailwind CSS, Recharts, Lucide, Axios</li>
            <li>Server: FastAPI, Pandas, NumPy, Scikit-learn, Joblib</li>
            <li>Basis data: PostgreSQL (SQLite untuk pengembangan lokal)</li>
            <li>Metode: One-Hot Encoding + MLPClassifier, pembagian stratified 80:20</li>
          </ul>
        </Card>
        {/* [E] Status server */}
        <Card title="Status server">
          <p className="text-sm break-all">API: {API_URL}</p>
          {health.loading
            ? <Loading text="Memeriksa server…"><Skeleton className="mt-2 h-4 w-3/4" /></Loading>
            : <p className="mt-1 text-sm">{health.error || `Terhubung, basis data ${health.data.database}, model ${health.data.model_trained ? 'terlatih' : 'belum dilatih'}`}</p>}
        </Card>
        {/* [F] Token admin */}
        <Card title="Token admin">
          <label>
            <span className="label">{health.data?.admin_token_required ? 'Diperlukan untuk unggah dataset, pelatihan model, dan hapus riwayat' : 'Server ini tidak mewajibkan token'}</span>
            <input className="input" type="password" autoComplete="off" value={token} onChange={(e) => { setValue(e.target.value); setToken(e.target.value) }} />
          </label>
        </Card>
      </div>
    </>
  )
}
