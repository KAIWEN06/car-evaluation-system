import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CLASSES, CLASS_COLORS } from '../lib/constants'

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

export function Loading({ text = 'Memuat data…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-8 text-sm text-slate-600">
      <Loader2 size={18} className="animate-spin" aria-hidden /> {text}
    </div>
  )
}

export function ErrorState({ message, retry }) {
  return (
    <Alert type="error">
      {message}{' '}
      {retry && <button onClick={retry} className="font-semibold underline">Coba lagi</button>}
    </Alert>
  )
}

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
      <span>{total.toLocaleString('id-ID')} baris · halaman {page} dari {pages}</span>
      <div className="flex gap-2">
        <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Sebelumnya</button>
        <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
  )
}

export function ClassChart({ distribution, height = 260 }) {
  const data = CLASSES.map((name) => ({ name, jumlah: distribution[name] || 0 }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="jumlah" radius={[4, 4, 0, 0]}>
          {data.map((d) => <Cell key={d.name} fill={CLASS_COLORS[d.name]} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
