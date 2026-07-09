import type { HistoryEntry, PasteResponse } from '../types'
import { HISTORY_MAX } from '../types'

const STORAGE_KEY = 'pb-history'

export function useHistory() {
  function list(): HistoryEntry[] {
    try {
      const raw = window.ztools.dbStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      return JSON.parse(raw)
    } catch {
      return []
    }
  }

  function add(response: PasteResponse, password: string): void {
    const entries = list()
    const name = extractName(response.url)

    const entry: HistoryEntry = {
      name,
      url: response.url,
      manageUrl: response.manageUrl,
      password: password || extractPassword(response.manageUrl) || '',
      pin: response.pin,
      expireAt: response.expireAt,
      createdAt: response.createdAt,
      sizeBytes: response.sizeBytes,
      filename: response.filename,
      language: response.highlightLanguage,
    }

    entries.unshift(entry)
    if (entries.length > HISTORY_MAX) entries.length = HISTORY_MAX
    save(entries)
  }

  function remove(name: string, manageUrl?: string): void {
    const entries = list().filter(e => e.name !== name || (manageUrl && e.manageUrl !== manageUrl))
    save(entries)
  }

  function clear(): void {
    window.ztools.dbStorage.setItem(STORAGE_KEY, '[]')
  }

  function save(entries: HistoryEntry[]): void {
    window.ztools.dbStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }

  return { list, add, remove, clear }
}

function extractName(url: string): string {
  return url.split('/').pop() || url
}

/** Extract password from manageUrl like https://shz.al/abc:secret */
function extractPassword(manageUrl: string): string {
  try {
    const path = new URL(manageUrl).pathname.slice(1) // "abc:secret"
    const colonIdx = path.indexOf(':')
    return colonIdx > 0 ? path.slice(colonIdx + 1) : ''
  } catch {
    return ''
  }
}
