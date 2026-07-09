# Pastebin Upload ZTools Plugin - Implementation Plan

## Context

The user has a Pastebin Worker deployed on Cloudflare (compatible with `shz.al` API) and wants a ZTools desktop plugin to streamline their workflow. Currently, the `pastebin-upload` project is a Vue 3 + Vite scaffold with three demo features (hello, read, write) and no actual pastebin integration. The goal is to convert it into a fully functional Pastebin Worker client.

**Why:** Uploading pastes requires opening a browser, navigating to the site, pasting content, configuring options, clicking upload, then copying the URL. A ZTools plugin reduces this to: copy content → invoke ZTools → one click → see result with URL + QR code.

**User's chosen features:**
- ✅ 上傳歷史 + Paste 管理（更新/刪除）
- ✅ 多組快速上傳預設（動態 features）
- ✅ QR Code 產生
- ✅ 簡潔單頁 UI
- ✅ Quick Upload 彈出簡易結果視窗

---

## Features Overview

### 1. Main Upload UI (`main`)
**Trigger:** `"pb"`, `"pastebin"`, `"paste"`, `"upload"`
**mainHide:** false

Single-page layout with these sections:

```
┌──────────────────────────────────────────┐
│  Pastebin Upload                    [⚙]  │
├──────────────────────────────────────────┤
│  ┌────────────────────────────────────┐  │
│  │  (Content textarea)                │  │
│  │  Paste or drop files here...       │  │
│  │  [📎 file info if dropped]         │  │
│  └────────────────────────────────────┘  │
│                                          │
│  ═══ Options ═══════════════════════    │
│  Expire: [7d___]  Language: [auto___]   │
│  URL:  ○ Short  ○ Long  ○ Custom: [_~]  │
│  Pass: [________] [🎲]  PIN: [auto/___] │
│  [ ] Client-side encrypt (AES-GCM)      │
│                                          │
│  [🚀 Upload]  [🗑 Clear]               │
│                                          │
│  ═══ Result ════════════════════════    │
│  URL: https://shz.al/BxWK               │
│  ┌──────────────────────────────┐       │
│  │     █▀▀▀▀▀▀█  █ ▄█▀▄█      │       │
│  │     █ ▄▄▄▄▄ █  ▀▀▀█▄▀▀     │  QR   │
│  │     █ █▄ █▄█  █▀█ █▄▀      │       │
│  └──────────────────────────────┘       │
│  [📋 Copy URL] [🌐 Open in Browser]     │
│  Manage: .../BxWK:abc... [📋]           │
│  Expires in 7d  |  PIN: 1234           │
│                                          │
│  ═══ History ══════════════════════    │
│  ┌────────────────────────────────────┐  │
│  │ 7d ago │ /BxWK │ 1.2KB │ [📋][🗑] │  │
│  │ 2h ago │ /abCd │ 0.5KB │ [📋][🗑] │  │
│  │ ...more...                        │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### 2. Quick Upload with Result Popup (`quick-upload`)
**Trigger:** `over` type (any text) or `img` type (image)
**mainHide:** false — shows compact result window

Flow:
```
Copy text → Invoke ZTools → "Upload to Pastebin"
  → Compact result view:
    ┌──────────────────────────┐
    │  ✅ Uploaded!            │
    │  https://shz.al/BxWK     │
    │  ┌──────────────┐        │
    │  │   QR Code     │        │
    │  └──────────────┘        │
    │  [📋 Copy] [🌐 Open]    │
    │  [✕ Close]              │
    └──────────────────────────┘
  → URL auto-copied to clipboard
  → Click notification → opens in browser
  → Manual close or auto-dismiss after 15s
```

### 3. File Upload (`quick-upload-file`)
**Trigger:** `files` type (single file dragged to ZTools)
**mainHide:** false — same compact result popup as quick-upload

### 4. Multiple Quick Upload Presets (Dynamic Features)
Stored in settings as array of presets. On plugin startup, dynamically registered via `window.ztools.setFeature()`.

Example presets:
| Label | Expiration | Private | Code |
|-------|-----------|---------|------|
| Upload (10min) | 10m | no | `quick-upload-0` |
| Upload (1 day) | 1d | no | `quick-upload-1` |
| Upload (7 days) | 7d | no | `quick-upload-2` |
| Upload (private) | 7d | yes | `quick-upload-3` |

All route to QuickUpload component which reads preset index from the code.

### 5. Settings (`settings`)
**Trigger:** `"pb-settings"`, `"pastebin-config"`, `"pb-config"`

Three configuration sections:
1. **Server** — base URL, Basic Auth credentials, "Test Connection" button
2. **Upload Defaults** — expiration, language, name type, PIN auto, encrypt
3. **Quick Upload Presets** — add/edit/remove presets (label, expiration, language, private, encrypt, PIN auto)

### 6. Upload History + Paste Management
- History stored in `dbStorage` key `"pb-history"` as array of entries
- Each entry: `{ name, url, manageUrl, pin, expireAt, createdAt, sizeBytes, filename, language }`
- Displayed in MainUpload bottom section (collapsible)
- Actions per entry: copy URL, copy manage URL, open in browser, update paste, delete paste
- Delete paste: calls `DELETE /<name>:<passwd>` via fetch
- Update paste: opens inline mini-form with new content + options, calls `PUT /<name>:<passwd>`
- History capped at 100 entries, oldest removed first

---

## File Changes

### New Files (9)

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All TS interfaces: `PasteResponse`, `PbSettings`, `QuickUploadPreset`, `HistoryEntry`, `UploadOptions`, `UploadResult` |
| `src/composables/useSettings.ts` | Settings CRUD via `dbStorage`, defaults merge, preset management, auth header |
| `src/composables/useUpload.ts` | `uploadPaste()`, `updatePaste()`, `deletePaste()` — FormData, fetch, errors, MPU placeholder |
| `src/composables/useHistory.ts` | History CRUD via `dbStorage`: add, list, remove, cap at 100 |
| `src/components/MainUpload.vue` | Full single-page UI: content input, options, result, history panel |
| `src/components/QuickUpload.vue` | Compact result popup for quick upload |
| `src/components/SettingsPanel.vue` | Settings form: server, auth, defaults, presets editor |
| `src/components/ResultDisplay.vue` | Reusable: URL, QR code, copy URL + open in browser, manage URL, expiration, PIN |
| `src/components/HistoryPanel.vue` | History list with actions: copy URL, copy manage URL, delete paste, inline update |

### Modified Files (5)

| File | Changes |
|------|---------|
| `public/plugin.json` | Replace 3 demo features with 4 base features; presets added dynamically |
| `src/App.vue` | Route on `code`: `main`, `quick-upload*`, `quick-upload-file`, `settings`; register dynamic preset features on mount |
| `src/main.css` | Full CSS variable system: bg, text, border, accent colors; form styles; button variants; dark mode; QR/result styles |
| `src/env.d.ts` | Update `Services` interface (add `readFileAsBase64`, `getFileInfo`) |
| `public/preload/services.js` | Add `readFileAsBase64`, `getFileInfo`; remove demo write methods |

### Removed Files (3)
- `src/Hello/index.vue`, `src/Read/index.vue`, `src/Write/index.vue`

### New npm Dependency
- `qrcode` (pure JS QR code generator, renders to canvas or SVG, no native deps)

---

## TypeScript Types (`src/types/index.ts`)

```typescript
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
  label: string           // e.g. "Upload (10min)"
  expiration: string      // e.g. "10m"
  language: string
  private: boolean        // uses 24-char name
  pinAuto: boolean
  encrypt: boolean
}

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

export interface HistoryEntry {
  name: string            // paste name (e.g. "BxWK")
  url: string
  manageUrl: string
  password: string        // extracted from manageUrl
  pin?: string
  expireAt: string
  createdAt: string
  sizeBytes: number
  filename?: string
  language?: string
}

export interface UploadOptions {
  content: string | Blob
  filename?: string
  expiration?: string
  password?: string
  name?: string
  private?: boolean
  encryptionScheme?: string
  language?: string
  pin?: string
}

export type UploadResult =
  | { success: true; data: PasteResponse }
  | { success: false; error: string }
```

---

## Data Flow

### Quick Upload with Preset
```
User copies text → ZTools → "Upload (7 days)" [preset index=2]
  → onPluginEnter({ code: "quick-upload-2", type: "over", payload: "<text>" })
  → QuickUpload reads settings.presets[2] → { exp: "7d", lang: "", ... }
  → Build FormData → fetch POST {baseUrl}/
  → Success → render compact result (URL + QR + copy buttons)
  → window.ztools.copyText(url) (auto)
  → window.ztools.showNotification("Uploaded: url") (click → opens browser)
  → Auto-dismiss timer (15s) or user clicks "Close"
```

### History + Paste Management
```
Main UI loads → useHistory().list() reads from dbStorage
  → Display history panel with entries
  → User clicks [🗑] on entry → confirm dialog
    → useUpload().deletePaste(name, password, baseUrl)
    → fetch DELETE /<name>:<passwd>
    → Remove from history
  → User clicks [✏] on entry → inline form appears
    → User edits content/options → "Update"
    → useUpload().updatePaste(name, password, content, options, baseUrl)
    → fetch PUT /<name>:<passwd> with FormData
    → Update history entry
```

### Dynamic Preset Registration (App.vue onMounted)
```
1. Load settings from dbStorage
2. For each preset in settings.quickUploadPresets:
   window.ztools.setFeature({
     code: `quick-upload-${index}`,
     explain: preset.label,
     mainHide: false,
     cmds: [
       { type: "over", label: preset.label },
       { type: "img", label: `${preset.label} (Image)` }
     ]
   })
3. On settings change → remove old dynamic features → register new ones
```

---

## Dependencies

```json
// package.json additions
{
  "dependencies": {
    "qrcode": "^1.5.4"    // Pure JS QR code generation (canvas/SVG)
  }
}
```

`qrcode` is a popular pure-JS library (no native deps, no node-gyp), renders to canvas or SVG. Perfect for ZTools plugin environment.

---

## Implementation Order

### Phase 1: Foundation
1. `src/types/index.ts` — all interfaces
2. `public/plugin.json` — 4 base features + placeholder for dynamic
3. `src/env.d.ts` — update Services interface
4. `public/preload/services.js` — add `readFileAsBase64`, `getFileInfo`

### Phase 2: Settings System
5. `src/composables/useSettings.ts` — dbStorage CRUD, defaults, presets, auth
6. `src/components/SettingsPanel.vue` — full settings form with presets editor
7. Update `src/App.vue` — add `settings` route

### Phase 3: Upload + History Core
8. `src/composables/useUpload.ts` — uploadPaste, updatePaste, deletePaste
9. `src/composables/useHistory.ts` — history CRUD
10. `src/components/ResultDisplay.vue` — URL, QR, copy + open, manage URL, expiration, PIN

### Phase 4: Main Upload UI
11. `src/components/HistoryPanel.vue` — history list with actions
12. `src/components/MainUpload.vue` — full single-page UI
13. Update `src/App.vue` — add `main` route

### Phase 5: Quick Upload
14. `src/components/QuickUpload.vue` — compact result popup
15. Update `src/App.vue` — add `quick-upload*` and `quick-upload-file` routes, dynamic preset registration

### Phase 6: Polish
16. Expand `src/main.css` — CSS variables, dark mode, all component styles
17. Remove demo components
18. Test all flows end-to-end

---

## Key Design Decisions

- **`fetch` for HTTP**: pastebin-worker sets `Access-Control-Allow-Origin: *` CORS headers. No need for Node.js HTTP in preload.
- **`qrcode` npm package**: Pure JS, renders to HTML5 Canvas. No native compilation needed.
- **Dynamic features for presets**: `ztools.setFeature()` registers each preset as a separate ZTools command entry so users see all options in search.
- **History in `dbStorage`**: Simple JSON array, keyed by `"pb-history"`, capped at 100 entries.
- **Single-page MainUpload**: All sections in one scrollable view. No tabs — user chose simplicity.
- **Simple result popup for quick upload**: Not fully silent, shows compact result with QR code. Auto-dismiss optional.
- **Auto git commits**: Each completed phase gets committed with a descriptive message. Progress is tracked incrementally.

## Out of Scope (Future)

- Client-side AES-GCM encryption/decryption (requires Web Crypto + key management)
- Multipart upload (MPU) for files >5 MB
- Sub-input search for inline language/password entry inside ZTools search bar
- Automatic language detection from file extension/content

## Verification

1. `npm run build` — must compile without errors
2. Load plugin in ZTools (copy dist/ to plugins directory)
3. **Main UI**: type "pb" → paste content → set options → upload → verify URL, QR, copy buttons, history entry
4. **Quick Upload with preset**: copy text → ZTools → "Upload (7 days)" → verify compact result popup, auto-copy, QR
5. **File upload**: drag file → "Upload File to Pastebin" → verify upload + result
6. **History management**: Main UI → click delete on history entry → verify paste deleted from server
7. **Settings**: "pb-settings" → change base URL + add/edit presets → save → verify new presets appear in ZTools search
8. **Dark mode**: toggle system dark mode → verify all components adapt
