import type { User, TrackingRecord } from '../types'

const base = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
const key = 'patiyuva.token'
let token = localStorage.getItem(key) || sessionStorage.getItem(key)

export const assetUrl = (url: string) => url.startsWith('/uploads/') ? base + url : url
export const hasToken = () => Boolean(token)
export const showError = (error: unknown) =>
  window.alert(error instanceof Error ? error.message : 'İşlem başarısız oldu.')

export function logout() {
  token = null
  localStorage.removeItem(key)
  sessionStorage.removeItem(key)
  window.dispatchEvent(new Event('patiyuva:logout'))
}

export async function request<T>(path: string, method = 'GET', body?: unknown) {
  const headers = new Headers()
  const sentToken = token
  if (sentToken && path !== '/auth/token') headers.set('Authorization', 'Bearer ' + sentToken)
  const form = body instanceof URLSearchParams || body instanceof FormData
  if (body !== undefined && !form) headers.set('Content-Type', 'application/json')
  const response = await fetch(base + '/api/v1' + path, {
    method, headers, body: form ? body : JSON.stringify(body),
  })
  if (!response.ok) {
    if (response.status === 401 && sentToken && token === sentToken && path !== '/auth/token') logout()
    const detail = (await response.json().catch(() => ({}))).detail
    throw new Error(typeof detail === 'string' ? detail : 'İşlem başarısız oldu. Lütfen bilgileri kontrol edin.')
  }
  const total = response.headers.get('X-Total-Count')
  const data = response.status === 204 ? undefined : await response.json()
  return { data: data as T, total: total === null ? undefined : Number(total) }
}

export async function api<T>(path: string, method = 'GET', body?: unknown) {
  return (await request<T>(path, method, body)).data
}

export async function login(username: string, password: string, remember = true) {
  const result = await api<{ access_token: string; user: User }>(
    '/auth/token', 'POST', new URLSearchParams({ username, password }),
  )
  if (result.user.role === 'citizen') throw new Error('Personel yetkisi gerekli.')
  saveSession(result.access_token, remember)
}

export async function verifySms(phone: string, code: string) {
  const result = await api<{access_token?: string; records: TrackingRecord[]}>('/auth/sms/verify', 'POST', {phone, code})
  if (result.access_token) saveSession(result.access_token, true)
  return result.records
}

export async function saveContact(name: string, phone: string, email: string) {
  const result = await api<{ access_token: string; user: User }>('/auth/me/contact', 'PATCH', {
    full_name: name, phone, email,
  })
  saveSession(result.access_token, !!localStorage.getItem(key), false)
  return result.user
}

function saveSession(value: string, remember: boolean, notify = true) {
  localStorage.removeItem(key)
  sessionStorage.removeItem(key)
  token = value
  ;(remember ? localStorage : sessionStorage).setItem(key, value)
  if (notify) window.dispatchEvent(new Event('patiyuva:login'))
}

export async function createRequest(path: string, values: object) {
  const result = await api<{ id: string; status: string; target: string; date_label: string; access_token?: string }>(path, 'POST', values)
  if (result.access_token) saveSession(result.access_token, true)
  return result
}
