import type { PbSettings, QuickUploadPreset } from '../types'
import { DEFAULT_SETTINGS, makePresetId, MAX_PRESET_SLOTS } from '../types'

const STORAGE_KEY = 'pb-settings'

export function useSettings() {
  function migratePresets(presets: QuickUploadPreset[]): QuickUploadPreset[] {
    return presets.map(p => ({ ...p, id: p.id || makePresetId() }))
  }

  function load(): PbSettings {
    try {
      const raw = window.ztools.dbStorage.getItem(STORAGE_KEY)
      if (!raw) return { ...DEFAULT_SETTINGS, quickUploadPresets: [...DEFAULT_SETTINGS.quickUploadPresets] }
      const parsed = JSON.parse(raw)
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        basicAuth: parsed.basicAuth ?? null,
        quickUploadPresets: migratePresets(parsed.quickUploadPresets ?? [...DEFAULT_SETTINGS.quickUploadPresets]),
      }
    } catch {
      return { ...DEFAULT_SETTINGS, quickUploadPresets: [...DEFAULT_SETTINGS.quickUploadPresets] }
    }
  }

  function save(settings: PbSettings): void {
    const cleaned = {
      ...settings,
      basicAuth: settings.basicAuth?.username ? settings.basicAuth : null,
    }
    window.ztools.dbStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned))
  }

  function getAuthHeader(settings: PbSettings): string | null {
    if (!settings.basicAuth?.username) return null
    const encoded = btoa(`${settings.basicAuth.username}:${settings.basicAuth.password}`)
    return `Basic ${encoded}`
  }

  async function testConnection(baseUrl: string, authHeader: string | null): Promise<boolean> {
    try {
      const headers: Record<string, string> = {}
      if (authHeader) headers['Authorization'] = authHeader
      const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/auth/check`, { headers })
      return res.ok
    } catch {
      return false
    }
  }

  function getPresets(settings: PbSettings) {
    return settings.quickUploadPresets ?? []
  }

  /** Register fixed feature slots for quick-upload presets */
  function syncFeatures(settings?: PbSettings): void {
    const s = settings || load()
    for (let i = 0; i < MAX_PRESET_SLOTS; i++) {
      const preset = s.quickUploadPresets[i]
      if (preset?.label) {
        window.ztools.setFeature({
          code: `quick-upload-${i}`,
          explain: preset.label,
          mainHide: false,
          icon: 'logo.png',
          cmds: [{ type: 'over', label: preset.label }],
        })
      } else {
        window.ztools.setFeature({
          code: `quick-upload-${i}`,
          explain: '(empty)',
          mainHide: true,
          icon: 'logo.png',
          cmds: [],
        })
      }
    }
  }

  return { load, save, getAuthHeader, testConnection, getPresets, syncFeatures }
}
