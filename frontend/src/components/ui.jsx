/**
 * Komponen UI bersama (dipakai semua halaman). Tanpa logika ML.
 *
 * PETA BLOK (cari nama komponen dengan Ctrl+F):
 *  [A] Tata letak ... PageHeader (judul halaman), Card (kotak berjudul)
 *  [B] Data ......... Stat (kartu angka), Badge (label kelas berwarna), Pagination
 *  [C] Pesan ........ Alert (info/sukses/error), ErrorState (error + tombol coba lagi)
 *  [D] Loading ...... Skeleton, Loading, StatSkeletons, CardSkeletons, TableSkeleton
 */
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { CLASS_COLORS } from '../lib/constants'

// ============================ [A] TATA LETAK ============================
export function PageHeader({ title, description, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  )
}

export function Card({ title, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {title && <h2 className="mb-4 font-semibold text-navy-900">{title}</h2>}
      {children}
    </section>
  )
}

// ================================ [B] DATA ==============================
export function Stat({ label, value, note, icon: Icon }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2 text-sm text-slate-600">
        {label}
        {Icon && <Icon size={18} className="shrink-0 text-blue-600" aria-hidden />}
      </div>
      <div className="mt-2 text-2xl font-bold break-words text-navy-900 tabular-nums">{value}</div>
      {note && <div className="mt-1 text-xs text-slate-500">{note}</div>}
    </div>
  )
}

// =============================== [C] PESAN ==============================
const STYLES = {
  error: ['border-red-200 bg-red-50 text-red-800', AlertCircle],
  success: ['border-emerald-200 bg-emerald-50 text-emerald-800', CheckCircle2],
  info: ['border-blue-200 bg-blue-50 text-blue-900', Info],
}

export function Alert({ type = 'info', children }) {
  const [style, Icon] = STYLES[type]
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`mb-4 flex gap-2 rounded-lg border p-3 text-sm ${style}`}>
      <Icon size={18} className="shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

// ============================== [D] LOADING =============================
export function Skeleton({ className = '' }) {
  return <div aria-hidden className={`rounded-md bg-slate-200 motion-safe:animate-pulse ${className}`} />
}

/** Pembungkus skeleton: teksnya hanya dibacakan pembaca layar. */
export function Loading({ text = 'Memuat data…', className = '', children }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{text}</span>
      {children}
    </div>
  )
}

export function StatSkeletons({ count = 4, className = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-4' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="mt-2 h-8 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}

export function CardSkeletons({ count = 2, className = 'mt-4 grid gap-4 lg:grid-cols-2' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card">
          <Skeleton className="mb-4 h-6 w-40" />
          <Skeleton className="h-[260px]" />
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 10 }) {
  return (
    <div className="space-y-2">
      <Skeleton className="h-9" />
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-7 opacity-70" />)}
    </div>
  )
}

// (Pesan, lanjutan)
export function ErrorState({ message, retry }) {
  return (
    <Alert type="error">
      {message}{' '}
      {retry && <button onClick={retry} className="font-semibold underline">Coba lagi</button>}
    </Alert>
  )
}

// (Data, lanjutan)
export function Badge({ value }) {
  return (
    <span className="inline-block rounded-md px-2 py-0.5 text-xs font-bold text-white uppercase" style={{ background: CLASS_COLORS[value] }}>
      {value}
    </span>
  )
}

export function Pagination({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
      <span>{total.toLocaleString('id-ID')} baris, halaman {page} dari {pages}</span>
      <div className="flex gap-2">
        <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
  )
}
