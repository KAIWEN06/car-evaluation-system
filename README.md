# Klasifikasi Kelayakan Mobil Berdasarkan Karakteristik Kendaraan Menggunakan Multilayer Perceptron

Proyek Akhir Data Mining, Kelompok 11 (Universitas Katolik De La Salle Manado, 2026).
Dataset: [UCI Car Evaluation](https://archive.ics.uci.edu/dataset/19/car+evaluation) (1.728 instance, 6 atribut, 4 kelas).

> Hasil klasifikasi mencerminkan pola dataset, bukan sertifikasi kelayakan teknis atau keselamatan kendaraan.

## Struktur

```
car-evaluation-system/
├── backend/
│   ├── main.py            aplikasi FastAPI, CORS, health
│   ├── config.py, db.py   environment variables dan koneksi database
│   ├── routers/           dataset.py, model.py, predict.py
│   ├── services/          dataset_service.py, ml_service.py, history_service.py
│   ├── models/tables.py   tabel database (dataset, model, riwayat)
│   ├── schemas/           validasi Pydantic
│   ├── utils/             parser ARFF/CSV, token admin
│   ├── data/              car_evaluation.arff
│   ├── tests/             uji alur penuh
│   └── requirements.txt
├── frontend/
│   ├── src/               pages/, components/, lib/
│   ├── public/
│   ├── package.json, vite.config.js, vercel.json
├── render.yaml
└── README.md
```

## Menjalankan secara lokal

Butuh Python 3.13 dan Node.js 20.19+ atau 22.12+.

Terminal 1 (backend, PowerShell):

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1          # Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env              # opsional
uvicorn main:app --reload --port 8000
```

Terminal 2 (frontend):

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Buka http://localhost:5173. Dokumentasi API interaktif: http://localhost:8000/docs.

Urutan demo: Dataset Management → Data Preprocessing → Model Training → Model Evaluation → Vehicle Prediction → Prediction History.

Dependensi frontend tercatat di `frontend/package.json`, dependensi Python di `backend/requirements.txt`.

## Environment variables

| Lokasi | Nama | Keterangan |
|---|---|---|
| backend | `DATABASE_URL` | URL PostgreSQL. Kosong = SQLite lokal. |
| backend | `CORS_ORIGINS` | Origin frontend, dipisah koma, tanpa `/` di akhir. |
| backend | `CORS_ORIGIN_REGEX` | Opsional, untuk URL preview Vercel. |
| backend | `ADMIN_TOKEN` | Jika diisi, upload, training, dan hapus riwayat butuh token (diisi di menu About System). |
| frontend | `VITE_API_URL` | URL backend. Dibaca saat build. |

## Deployment backend (Render)

1. Push folder ini ke repository GitHub (isi folder menjadi root repository).
2. Di Render pilih **New → Blueprint**, pilih repository. `render.yaml` membuat web service dan PostgreSQL.
3. Isi `CORS_ORIGINS` dengan URL Vercel (boleh sementara, perbarui setelah frontend jadi).
4. Salin nilai `ADMIN_TOKEN` dari tab Environment.
5. Cek `https://<service>.onrender.com/api/health`; `database` harus `postgresql`.

Tanpa Blueprint: Web Service, Root Directory `backend`, Build `pip install -r requirements.txt`,
Start `uvicorn main:app --host 0.0.0.0 --port $PORT`, lalu buat PostgreSQL dan isi variabel di atas.

Catatan: paket gratis Render tidur saat tidak dipakai (request pertama lambat), dan PostgreSQL gratis punya masa berlaku. Periksa ketentuan terbaru di Render.

## Deployment frontend (Vercel)

1. **Add New → Project**, pilih repository, set **Root Directory** = `frontend` (preset Vite).
2. Tambahkan `VITE_API_URL=https://<service>.onrender.com`.
3. Deploy, lalu perbarui `CORS_ORIGINS` di Render dengan URL Vercel dan redeploy backend.

`vercel.json` sudah mengatur rewrite agar refresh di halaman seperti `/predict` tidak 404.

## Penyimpanan

Filesystem hosting bersifat sementara, jadi dataset unggahan, pipeline model (bytes Joblib), hasil evaluasi,
dan riwayat disimpan di database. Hanya model terbaru yang disimpan. Jika versi scikit-learn berubah,
model lama diabaikan dan perlu dilatih ulang.

## Machine Learning

- `Pipeline(ColumnTransformer(OneHotEncoder) → MLPClassifier)`, 21 fitur setelah encoding.
- Split stratified 80:20, `random_state=42` (1.382 training / 346 testing). Encoder hanya di-fit pada data training.
- Default: hidden (16), ReLU, Adam, learning rate 0.001, max_iter 1000, alpha 0.0001.
- Baris dengan missing value dibuang sebelum split.

Hasil konfigurasi default pada pengujian lokal: accuracy 98,55%, precision macro 95,47%, recall macro 95,68%,
F1 macro 95,57%, Cohen's Kappa 0,9686, 550 iterasi. Waktu training bergantung pada perangkat.

Parameter yang dipilih berdasarkan skor data testing membuat estimasi performa optimistis; untuk tuning,
gunakan validasi dari data training.

## Format unggahan

ARFF atau CSV, maksimal 2 MB, kolom `buying, maint, doors, persons, lug_boot, safety, class` dengan nilai
kategori yang sama seperti dataset UCI. Minimal 40 baris lengkap dan 5 baris per kelas. CSV tanpa header
dianggap berurutan seperti di atas.

## Pengujian API

Otomatis:

```powershell
cd backend
.venv\Scripts\python -m pytest -q tests
```

Manual (PowerShell; tambahkan `-Headers @{'X-Admin-Token'='...'}` bila token aktif):

```powershell
$api = 'http://localhost:8000/api'
Invoke-RestMethod "$api/health"
Invoke-RestMethod "$api/dataset"
Invoke-RestMethod "$api/dataset/preview?page=1&class=vgood"
curl.exe -F "file=@data/car_evaluation.arff" "$api/dataset/upload"   # jalankan dari folder backend
Invoke-RestMethod "$api/preprocessing" -Method Post -ContentType 'application/json' -Body '{}'
Invoke-RestMethod "$api/model/train" -Method Post -ContentType 'application/json' -Body '{}'
Invoke-RestMethod "$api/model/status"
Invoke-RestMethod "$api/model/evaluation"
$car = '{"buying":"low","maint":"low","doors":"4","persons":"4","lug_boot":"big","safety":"high"}'
Invoke-RestMethod "$api/predict" -Method Post -ContentType 'application/json' -Body $car
Invoke-RestMethod "$api/history"
Invoke-RestMethod "$api/history" -Method Delete
```

Endpoint tambahan: `GET /api/dataset/download` dan `GET /api/history/export` (CSV).
