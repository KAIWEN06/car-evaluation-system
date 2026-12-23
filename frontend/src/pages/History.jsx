/**
 * Halaman Riwayat Klasifikasi (/history). Data dari GET /history
 * (backend/services/history_service.py -> listing, export_csv, clear).
 *
 * PETA BLOK:
 *  [A] clear() ............. hapus seluruh riwayat
 *  [B] Header & tombol ..... ekspor CSV, hapus semua
 *  [C] Cari & filter ....... pencarian + filter hasil
 *  [D] Tabel riwayat ....... 10 baris/halaman + paginasi
 */
import { Download, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Alert, Badge, Card, ErrorState, Loading, TableSkeleton, PageHeader, Pagination } from '../components/ui'
import { api, download, errorMessage, useApi } from '../lib/api'
import { CLASSES, FEATURES, dateTime, percent } from '../lib/constants'

export default function PredictionHistory() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [result, setResult] = useState('')
  const [message, setMessage] = useState(null)
  const params = { search: search || undefined, result: result || undefined }
  const history = useApi('/history', { ...params, page, page_size: 10 })
  const fail = (e) => setMessage({ type: 'error', text: errorMessage(e) })

  // [A] Hapus seluruh riwayat
  async function clear() {
    if (!window.confirm('Hapus SELURUH riwayat klasifikasi (tanpa memandang filter)? Tindakan ini tidak dapat dibatalkan.')) return
    try {
      const { data } = await api.delete('/history')
      setMessage({ type: 'success', text: `${data.deleted} riwayat dihapus.` })
      setPage(1)
      history.reload()
    } catch (e) {
      fail(e)
    }
  }

  return (
    <>
      {/* [B] Header & tombol */}
      <PageHeader title="Riwayat Klasifikasi" description="Riwayat klasifikasi yang tersimpan di database.">
        <button className="btn btn-ghost" onClick={() => download('/history/export', 'riwayat_klasifikasi.csv', params).catch(fail)}><Download size={16} aria-hidden /> Ekspor CSV</button>
        <button className="btn btn-danger" disabled={!history.data?.total && !search && !result} onClick={clear}><Trash2 size={16} aria-hidden /> Hapus semua</button>
      </PageHeader>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <Card>
        {/* [C] Cari & filter */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="label">Cari</span>
            <input className="input" placeholder="atribut, hasil, atau tanggal" maxLength={100} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          </label>
          <label>
            <span className="label">Hasil klasifikasi</span>
            <select className="input" value={result} onChange={(e) => { setResult(e.target.value); setPage(1) }}>
              <option value="">Semua</option>
              {CLASSES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        {/* [D] Tabel riwayat */}
        {history.error && <ErrorState message={history.error} retry={history.reload} />}
        {!history.data && history.loading && <Loading><TableSkeleton /></Loading>}
        {history.data && (
          <>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Waktu</th>{FEATURES.map((f) => <th key={f.key}>{f.key}</th>)}<th>Hasil</th><th>Probabilitas</th></tr></thead>
                <tbody>
                  {history.data.items.map((item) => (
                    <tr key={item.id}>
                      <td>{dateTime(item.created_at)}</td>
                      {FEATURES.map((f) => <td key={f.key}>{item[f.key]}</td>)}
                      <td><Badge value={item.result} /></td>
                      <td>{percent(item.confidence)}</td>
                    </tr>
                  ))}
                  {!history.data.items.length && <tr><td colSpan={9}>Belum ada riwayat yang cocok.</td></tr>}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={10} total={history.data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  )
}
