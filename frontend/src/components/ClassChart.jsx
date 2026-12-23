/** Grafik batang distribusi kelas (unacc/acc/good/vgood). Dipakai di Dashboard [D]. Data dari dataset_service.distribution. */
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CLASSES, CLASS_COLORS } from '../lib/constants'

export default function ClassChart({ distribution, height = 260 }) {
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
