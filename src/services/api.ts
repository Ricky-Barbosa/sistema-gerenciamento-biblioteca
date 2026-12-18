import axios, { AxiosError } from 'axios'
import { env } from '../config/env'
export const api = axios.create({ baseURL: env.apiUrl, withCredentials: true, headers: { 'Content-Type': 'application/json' } })
api.interceptors.request.use(c => { const t = sessionStorage.getItem('token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c })
api.interceptors.response.use(r => r, (e: AxiosError<{ message?: string }>) => {
  if (e.response?.status === 401 && !/\/auth\/(login|me)/.test(e.config?.url ?? '')) { sessionStorage.removeItem('token'); window.location.href = '/login' }
  return Promise.reject(new Error(e.response?.data?.message ?? (e.response ? 'Erro ao processar a requisição.' : 'Servidor indisponível.')))
})
