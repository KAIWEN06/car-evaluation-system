export const CLASSES = ['unacc', 'acc', 'good', 'vgood']
export const CLASS_NAMES = { unacc: 'Unacceptable', acc: 'Acceptable', good: 'Good', vgood: 'Very Good' }
export const CLASS_COLORS = { unacc: '#64748b', acc: '#2563eb', good: '#0891b2', vgood: '#0f1f3d' }

export const FEATURES = [
  { key: 'buying', label: 'Buying', hint: 'Harga pembelian', values: ['vhigh', 'high', 'med', 'low'] },
  { key: 'maint', label: 'Maintenance', hint: 'Biaya perawatan', values: ['vhigh', 'high', 'med', 'low'] },
  { key: 'doors', label: 'Doors', hint: 'Jumlah pintu', values: ['2', '3', '4', '5more'] },
  { key: 'persons', label: 'Persons', hint: 'Kapasitas penumpang', values: ['2', '4', 'more'] },
  { key: 'lug_boot', label: 'Lug Boot', hint: 'Ukuran bagasi', values: ['small', 'med', 'big'] },
  { key: 'safety', label: 'Safety', hint: 'Tingkat keselamatan', values: ['low', 'med', 'high'] },
]

export const DISCLAIMER =
  'Hasil klasifikasi merepresentasikan kategori penerimaan menurut pola Car Evaluation Dataset, bukan hasil inspeksi atau sertifikasi kelayakan teknis dan keselamatan kendaraan.'

export const percent = (v) => `${(v * 100).toFixed(2)}%`
export const seconds = (v) => (v < 1 ? `${(v * 1000).toFixed(2)} ms` : `${v.toFixed(2)} s`)
export const dateTime = (v) => new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' })
