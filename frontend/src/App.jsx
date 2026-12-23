/**
 * Kerangka aplikasi: sidebar navigasi + routing halaman. Tidak ada perhitungan.
 *
 * PETA BLOK:
 *  [A] Lazy import ......... tiap halaman dimuat saat dibuka
 *  [B] PAGES ............... SATU tabel [path, label, ikon, halaman] -> dipakai menu & route
 *  [C] Top bar mobile ...... tombol menu
 *  [D] Sidebar ............. navigasi (NavLink dari PAGES)
 *  [E] Konten & routes ..... <Routes> dibuat dari PAGES
 *
 * Mencari halaman: URL -> baris di PAGES -> file di pages/.
 */
import { BarChart3, BrainCircuit, Car, Database, History, Info, LayoutDashboard, Menu, SlidersHorizontal, X } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loading, Skeleton } from './components/ui'

// [A] Lazy import halaman
const About = lazy(() => import('./pages/About'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Dataset = lazy(() => import('./pages/Dataset'))
const Evaluation = lazy(() => import('./pages/Evaluation'))
const PredictionHistory = lazy(() => import('./pages/History'))
const Predict = lazy(() => import('./pages/Predict'))
const Preprocessing = lazy(() => import('./pages/Preprocessing'))
const Training = lazy(() => import('./pages/Training'))

// [B] Tabel halaman: [path, label menu, ikon, komponen]
const PAGES = [
  ['/', 'Beranda', LayoutDashboard, Dashboard],
  ['/dataset', 'Dataset', Database, Dataset],
  ['/preprocessing', 'Prapemrosesan Data', SlidersHorizontal, Preprocessing],
  ['/training', 'Pelatihan Model', BrainCircuit, Training],
  ['/evaluation', 'Evaluasi Performa', BarChart3, Evaluation],
  ['/predict', 'Klasifikasi Mobil', Car, Predict],
  ['/history', 'Riwayat Klasifikasi', History, PredictionHistory],
  ['/about', 'Tentang Sistem', Info, About],
]

export default function App() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen lg:pl-64">
      {/* [C] Top bar mobile */}
      <div className="flex items-center gap-3 bg-navy-900 p-3 text-white lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open} className="p-2"><Menu /></button>
        <span className="font-display text-lg font-semibold">Kelayakan Mobil MLP</span>
      </div>
      {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      {/* [D] Sidebar. invisible saat tertutup di mobile agar link tidak bisa difokus keyboard */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 overflow-y-auto bg-navy-900 p-4 text-slate-200 transition-all lg:visible lg:translate-x-0 ${open ? 'visible translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className="mb-6 flex items-start justify-between">
          <div>
            <div className="font-display text-xl font-bold text-white">Kelayakan Mobil</div>
            <div className="text-xs text-slate-400">Multilayer Perceptron, Kelompok 11</div>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="p-1 lg:hidden"><X size={20} /></button>
        </div>
        <nav className="space-y-1">
          {PAGES.map(([path, label, Icon]) => (
            <NavLink key={path} to={path} end onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-blue-600 font-semibold text-white' : 'hover:bg-navy-800'}`}>
              <Icon size={18} aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {/* [E] Konten & routes */}
      <main key={pathname} className="fade-in mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        <Suspense fallback={<Loading text="Memuat halaman…"><Skeleton className="h-8 w-56" /><Skeleton className="mt-2 mb-6 h-4 w-80 max-w-full" /><Skeleton className="h-64" /></Loading>}>
          <Routes>
            {PAGES.map(([path, , , Page]) => <Route key={path} path={path} element={<Page />} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}
