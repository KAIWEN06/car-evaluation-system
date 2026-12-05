import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

// Timeout panjang: training dan cold start Render bisa lama.
export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 180000 })

export const getToken = () => sessionStorage.getItem('adminToken') || ''
export const setToken = (value) => sessionStorage.setItem('adminToken', value)

api.interceptors.request.use((config) => {
  if (getToken()) config.headers['X-Admin-Token'] = getToken()
  return config
})

export function errorMessage(error) {
  const detail = error.response?.data?.detail
  if (Array.isArray(detail)) return `Nilai tidak valid pada: ${detail.map((d) => d.loc?.at(-1)).join(', ')}.`
  if (detail) return detail
  if (!error.response) return `Server tidak dapat dihubungi di ${API_URL}. Pastikan server berjalan.`
  return `Terjadi kesalahan (${error.response.status}).`
}

/** GET dengan status loading/error; respons lama diabaikan bila parameter berubah. */
export function useApi(url, params) {
  const [state, setState] = useState({ data: null, error: null, status: null, loading: true })
  const [tick, setTick] = useState(0)
  const key = JSON.stringify(params || {})
  useEffect(() => {
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: true, error: null }))
    api.get(url, { params: JSON.parse(key), signal: controller.signal })
      .then(({ data }) => setState({ data, error: null, status: 200, loading: false }))
      .catch((e) => {
        if (!axios.isCancel(e)) setState({ data: null, error: errorMessage(e), status: e.response?.status, loading: false })
      })
    return () => controller.abort()
  }, [url, key, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { ...state, reload }
}

export async function download(url, filename, params) {
  const { data } = await api.get(url, { params, responseType: 'blob' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}
