/**
 * Halaman Dataset (/dataset). Data & filter diproses di backend:
 * GET /dataset (dataset_service.info), GET /dataset/preview (dataset_service.filtered),
 * POST /dataset/upload (dataset_service.save_upload).
 *
 * PETA BLOK:
 *  [A] FILTERS ............. daftar filter (6 fitur + kelas)
 *  [B] upload() ............ unggah ARFF/CSV
 *  [C] Header & tombol ..... unggah, unduh CSV
 *  [D] Cari & filter ....... input pencarian + dropdown
 *  [E] Tabel data .......... preview 15 baris/halaman + paginasi
 *  [F] Informasi atribut ... peran, nilai kategori, missing value
 */
import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Alert, Badge, Card, ErrorState, Loading, PageHeader, Pagination, TableSkeleton } from '../components/ui'
import { api, download, errorMessage, useApi } from '../lib/api'
import { CLASSES, FEATURES } from '../lib/constants'

// [A] Filter
const FILTERS = [...FEATURES, { key: 'class', label: 'Kelas', values: CLASSES }]

export default function Dataset() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({})
  const [message, setMessage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef(null)
  const info = useApi('/dataset')
  const preview = useApi('/dataset/preview', {
    page, page_size: 15, search: search || undefined,
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
  })

  // [B] Unggah dataset baru
  async function upload(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    setUploading(true)
    setMessage(null)
    try {
      const { data } = await api.post('/dataset/upload', body)
      setMessage({ type: 'success', text: `${data.name} berhasil diunggah (${data.instances} baris). Latih ulang model.` })
      setPage(1)
      info.reload()
      preview.reload()
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) })
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      {/* [C] Header & tombol */}
      <PageHeader title="Dataset" description={info.data ? `Dataset aktif: ${info.data.name}, ${info.data.instances} instance` : 'Car Evaluation Dataset'}>
        <input ref={fileInput} type="file" accept=".arff,.csv" className="hidden" onChange={upload} />
        <button className="btn" disabled={uploading} onClick={() => fileInput.current.click()}>
          <Upload size={16} aria-hidden /> {uploading ? 'Mengunggah…' : 'Unggah ARFF/CSV'}
        </button>
        <button className="btn btn-ghost" onClick={() => download('/dataset/download', 'car_evaluation.csv').catch((e) => setMessage({ type: 'error', text: errorMessage(e) }))}>
          <Download size={16} aria-hidden /> Unduh CSV
        </button>
      </PageHeader>
      {message && <Alert type={message.type}>{message.text}</Alert>}

      <Card title="Data">
        {/* [D] Cari & filter */}
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="col-span-2 md:col-span-1">
            <span className="label">Cari</span>
            <input className="input" placeholder="mis. vhigh big" maxLength={100} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          </label>
          {FILTERS.map((f) => (
            <label key={f.key}>
              <span className="label">{f.label}{f.key !== 'class' && <span className="font-normal text-slate-500"> ({f.key})</span>}</span>
              <select className="input" value={filters[f.key] || ''} onChange={(e) => { setFilters({ ...filters, [f.key]: e.target.value }); setPage(1) }}>
                <option value="">Semua</option>
                {f.values.map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
          ))}
        </div>
        {/* [E] Tabel data */}
        {preview.error && <ErrorState message={preview.error} retry={preview.reload} />}
        {!preview.data && preview.loading && <Loading><TableSkeleton rows={15} /></Loading>}
        {preview.data && (
          <>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>#</th>{preview.data.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>
                  {preview.data.rows.map((row, i) => (
                    <tr key={i}>
                      <td>{(page - 1) * 15 + i + 1}</td>
                      {preview.data.columns.map((c) => <td key={c}>{c === 'class' && row[c] !== '?' ? <Badge value={row[c]} /> : row[c]}</td>)}
                    </tr>
                  ))}
                  {!preview.data.rows.length && <tr><td colSpan={8}>Tidak ada data yang cocok.</td></tr>}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={15} total={preview.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {/* [F] Informasi atribut */}
      {!info.data && info.loading && (
        <Card title="Informasi atribut" className="mt-4"><Loading><TableSkeleton rows={7} /></Loading></Card>
      )}
      {info.data && (
        <Card title="Informasi atribut" className="mt-4">
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Atribut</th><th>Peran</th><th>Keterangan</th><th>Nilai kategori</th><th>Missing value</th></tr></thead>
              <tbody>
                {info.data.attributes.map((a) => (
                  <tr key={a.name}><td className="font-semibold">{a.name}</td><td>{a.role}</td><td>{a.description}</td><td>{a.values.join(', ')}</td><td>{a.missing}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  )
}
