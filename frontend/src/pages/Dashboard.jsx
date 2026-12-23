/**
 * Halaman Beranda (/). Hanya menampilkan ringkasan dari GET /dataset
 * (backend/services/dataset_service.py -> info) dan GET /model/status
 * (backend/services/ml_service.py -> status). Tidak ada perhitungan model.
 *
 * PETA BLOK:
 *  [A] Pengambilan data .... dataset + status model, loading/error
 *  [B] Peringatan .......... model belum dilatih / dataset berubah
 *  [C] Kartu ringkasan ..... instance, training, testing, status model
 *  [D] Distribusi kelas .... grafik batang (ClassChart)
 *  [E] Proporsi kelas ...... pie chart
 */
import { BrainCircuit, Database, FlaskConical, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import ClassChart from '../components/ClassChart'
import { Alert, Card, ErrorState, Loading, PageHeader, Stat, CardSkeletons, StatSkeletons } from '../components/ui'
import { useApi } from '../lib/api'
import { CLASSES, CLASS_COLORS, dateTime, percent } from '../lib/constants'

export default function Dashboard() {
  // [A] Pengambilan data & state loading/error
  const dataset = useApi('/dataset')
  const model = useApi('/model/status')
  const error = dataset.error || model.error
  if (error) return <ErrorState message={error} retry={() => { dataset.reload(); model.reload() }} />
  const header = <PageHeader title="Beranda" description="Klasifikasi kelayakan mobil berdasarkan karakteristik kendaraan menggunakan Multilayer Perceptron." />
  if (!dataset.data || !model.data) return <>{header}<Loading text="Memuat beranda…"><StatSkeletons /><CardSkeletons /></Loading></>
  const d = dataset.data
  const m = model.data
  const pie = CLASSES.map((name) => ({ name, value: d.class_distribution[name] }))
  return (
    <>
      {header}
      {/* [B] Peringatan */}
      {!m.trained && <Alert>Model belum dilatih. <Link to="/training" className="font-semibold underline">Latih model sekarang</Link>.</Alert>}
      {m.dataset_changed && <Alert>Dataset aktif berubah sejak pelatihan terakhir. Latih ulang agar model sesuai.</Alert>}
      {/* [C] Kartu ringkasan */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Jumlah instance" value={d.instances.toLocaleString('id-ID')} note={`${d.n_features} prediktor, ${d.classes.length} kelas`} icon={Database} />
        <Stat label="Data training" value={m.trained ? m.train_count.toLocaleString('id-ID') : '–'} note={m.trained ? percent(1 - m.params.test_size) : 'Menunggu pelatihan'} icon={GraduationCap} />
        <Stat label="Data testing" value={m.trained ? m.test_count.toLocaleString('id-ID') : '–'} note={m.trained ? percent(m.params.test_size) : 'Menunggu pelatihan'} icon={FlaskConical} />
        <Stat label="Status model" value={m.trained ? 'Terlatih' : 'Belum dilatih'} note={m.trained ? dateTime(m.trained_at) : d.name} icon={BrainCircuit} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* [D] Distribusi kelas */}
        <Card title="Distribusi kelas"><ClassChart distribution={d.class_distribution} /></Card>
        {/* [E] Proporsi kelas */}
        <Card title="Proporsi kelas">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                {pie.map((p) => <Cell key={p.name} fill={CLASS_COLORS[p.name]} />)}
              </Pie>
              <Tooltip formatter={(v) => `${v} (${percent(v / d.instances)})`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}
