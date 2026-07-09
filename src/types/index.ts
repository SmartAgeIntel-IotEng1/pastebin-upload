export interface PasteResponse {
  url: string
  manageUrl: string
  expirationSeconds: number
  pin?: string
  lastModifiedAt: string
  createdAt: string
  expireAt: string
  sizeBytes: number
  location: 'KV' | 'R2'
  filename?: string
  highlightLanguage?: string
  encryptionScheme?: string
}

export interface QuickUploadPreset {
  id: string
  label: string
  expiration: string
  language: string
  private: boolean
  pinAuto: boolean
  encrypt: boolean
}

let _presetIdCounter = 0
export function makePresetId(): string {
  return `p${Date.now().toString(36)}_${++_presetIdCounter}`
}

/** Number of fixed quick-upload feature slots */
export const MAX_PRESET_SLOTS = 10

export const DEFAULT_PRESETS: QuickUploadPreset[] = [
  { id: makePresetId(), label: 'Upload (10 min)', expiration: '10m', language: '', private: false, pinAuto: false, encrypt: false },
  { id: makePresetId(), label: 'Upload (1 day)', expiration: '1d', language: '', private: false, pinAuto: false, encrypt: false },
  { id: makePresetId(), label: 'Upload (7 days)', expiration: '7d', language: '', private: false, pinAuto: false, encrypt: false },
]

export interface PbSettings {
  baseUrl: string
  basicAuth: { username: string; password: string } | null
  defaultExpiration: string
  defaultNameType: 'short' | 'long'
  defaultLanguage: string
  defaultPinAuto: boolean
  defaultEncrypt: boolean
  quickUploadPresets: QuickUploadPreset[]
}

export const DEFAULT_SETTINGS: PbSettings = {
  baseUrl: 'https://shz.al',
  basicAuth: null,
  defaultExpiration: '7d',
  defaultNameType: 'short',
  defaultLanguage: '',
  defaultPinAuto: false,
  defaultEncrypt: false,
  quickUploadPresets: [...DEFAULT_PRESETS],
}

export interface HistoryEntry {
  name: string
  url: string
  manageUrl: string
  password: string
  pin?: string
  expireAt: string
  createdAt: string
  sizeBytes: number
  filename?: string
  language?: string
}

export const HISTORY_MAX = 100

export interface UploadOptions {
  content?: string | Blob
  filename?: string
  expiration?: string
  password?: string
  name?: string
  private?: boolean
  encryptionScheme?: string
  language?: string
  pin?: string
}

export interface UploadResult {
  success: boolean
  data?: PasteResponse
  error?: string
}
