import type { UploadOptions, UploadResult, PasteResponse } from '../types'
import { useSettings } from './useSettings'

function buildFormData(opts: UploadOptions): FormData {
  const fd = new FormData()
  if (opts.content instanceof Blob || opts.content instanceof File) {
    fd.append('c', opts.content, opts.filename || 'paste')
  } else {
    fd.append('c', opts.content)
  }
  if (opts.expiration) fd.append('e', opts.expiration)
  if (opts.password) fd.append('s', opts.password)
  if (opts.name) fd.append('n', opts.name)
  if (opts.private) fd.append('p', '1')
  if (opts.language) fd.append('lang', opts.language)
  if (opts.pin) fd.append('pin', opts.pin)
  if (opts.encryptionScheme) fd.append('encryption-scheme', opts.encryptionScheme)
  return fd
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 30000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: controller.signal })
    return res
  } finally {
    clearTimeout(timer)
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const text = await res.text()
    return text || `HTTP ${res.status}`
  } catch {
    return `HTTP ${res.status}`
  }
}

export function useUpload() {
  const settings = useSettings()

  function baseUrl(): string {
    const s = settings.load()
    return s.baseUrl.replace(/\/+$/, '')
  }

  function authHeader(): string | null {
    return settings.getAuthHeader(settings.load())
  }

  async function uploadPaste(opts: UploadOptions): Promise<UploadResult> {
    const url = `${baseUrl()}/`
    const fd = buildFormData(opts)
    const headers: Record<string, string> = {}
    const auth = authHeader()
    if (auth) headers['Authorization'] = auth

    try {
      const res = await fetchWithTimeout(url, { method: 'POST', body: fd, headers })
      if (!res.ok) {
        const err = await parseError(res)
        return { success: false, error: `Upload failed: ${err}` }
      }
      const data: PasteResponse = await res.json()
      return { success: true, data }
    } catch (e: any) {
      const msg = e?.name === 'AbortError' ? 'Upload timed out (30s)' : `Network error: ${e?.message || e}`
      return { success: false, error: msg }
    }
  }

  async function updatePaste(name: string, password: string, opts: UploadOptions): Promise<UploadResult> {
    const url = `${baseUrl()}/${name}:${encodeURIComponent(password)}`
    const fd = buildFormData(opts)
    fd.delete('n')

    const headers: Record<string, string> = {}
    const auth = authHeader()
    if (auth) headers['Authorization'] = auth

    try {
      const res = await fetchWithTimeout(url, { method: 'PUT', body: fd, headers })
      if (!res.ok) {
        const err = await parseError(res)
        return { success: false, error: `Update failed: ${err}` }
      }
      const data: PasteResponse = await res.json()
      return { success: true, data }
    } catch (e: any) {
      const msg = e?.name === 'AbortError' ? 'Update timed out' : `Network error: ${e?.message || e}`
      return { success: false, error: msg }
    }
  }

  async function deletePaste(name: string, password: string): Promise<{ success: true } | { success: false; error: string }> {
    const url = `${baseUrl()}/${name}:${encodeURIComponent(password)}`

    const headers: Record<string, string> = {}
    const auth = authHeader()
    if (auth) headers['Authorization'] = auth

    try {
      const res = await fetchWithTimeout(url, { method: 'DELETE', headers })
      if (!res.ok) {
        const err = await parseError(res)
        return { success: false, error: `Delete failed: ${err}` }
      }
      return { success: true }
    } catch (e: any) {
      const msg = e?.name === 'AbortError' ? 'Delete timed out' : `Network error: ${e?.message || e}`
      return { success: false, error: msg }
    }
  }

  return { uploadPaste, updatePaste, deletePaste }
}
