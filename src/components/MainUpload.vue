<script setup lang="ts">
import { ref } from 'vue'
import { useSettings } from '../composables/useSettings'
import { useUpload } from '../composables/useUpload'
import { useHistory } from '../composables/useHistory'
import type { UploadOptions, HistoryEntry } from '../types'
import ResultDisplay from './ResultDisplay.vue'
import HistoryPanel from './HistoryPanel.vue'

const { load } = useSettings()
const { uploadPaste, updatePaste } = useUpload()
const historyMgmt = useHistory()

const defaults = load()
const content = ref('')
const expiration = ref(defaults.defaultExpiration)
const language = ref(defaults.defaultLanguage || '')
const nameType = ref<'short' | 'long' | 'custom'>(defaults.defaultNameType === 'long' ? 'long' : 'short')
const customName = ref('')
const password = ref('')
const pin = ref('')
const pinAuto = ref(defaults.defaultPinAuto)
const encrypt = ref(defaults.defaultEncrypt)
const uploading = ref(false)
const result = ref<{ url: string; manageUrl?: string; pin?: string; expirationSeconds?: number; filename?: string; language?: string } | null>(null)
const error = ref('')
const isUpdateMode = ref(false)
const updatePasteName = ref('')
const updatePastePassword = ref('')

const fileName = ref('')
const fileData = ref<string | Blob>('')
const historyRefreshKey = ref(0)

function readFileAsText(file: File) {
  fileName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    fileData.value = reader.result as string || ''
    content.value = `[File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)]`
  }
  reader.readAsText(file)
}

function handleFileDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0]
  if (file) readFileAsText(file)
}

function onFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) readFileAsText(file)
}

function clearForm() {
  content.value = ''
  expiration.value = '7d'
  language.value = ''
  nameType.value = 'short'
  customName.value = ''
  password.value = ''
  pin.value = ''
  pinAuto.value = false
  encrypt.value = false
  fileName.value = ''
  fileData.value = ''
  result.value = null
  error.value = ''
  isUpdateMode.value = false
  updatePasteName.value = ''
  updatePastePassword.value = ''
}

async function handleUpload() {
  if (!content.value && !fileData.value) return

  uploading.value = true
  error.value = ''
  result.value = null

  const settings = load()
  const opts: UploadOptions = {
    content: fileData.value || content.value,
    filename: fileName.value || undefined,
    expiration: expiration.value || settings.defaultExpiration,
    password: password.value || undefined,
    language: language.value || settings.defaultLanguage || undefined,
    encryptionScheme: encrypt.value || settings.defaultEncrypt ? 'AES-GCM' : undefined,
    pin: pinAuto.value ? 'auto' : pin.value || undefined,
  }

  if (nameType.value === 'long') opts.private = true
  else if (nameType.value === 'custom' && customName.value) opts.name = customName.value

  if (isUpdateMode.value && updatePasteName.value && updatePastePassword.value) {
    const res = await updatePaste(updatePasteName.value, updatePastePassword.value, opts)
    if (res.success) {
      result.value = {
        url: res.data!.url,
        manageUrl: res.data!.manageUrl,
        pin: res.data!.pin,
        expirationSeconds: res.data!.expirationSeconds,
        filename: res.data!.filename,
        language: res.data!.highlightLanguage,
      }
    } else {
      error.value = res.error || 'Update failed'
    }
  } else {
    const res = await uploadPaste(opts)
    if (res.success) {
      result.value = {
        url: res.data!.url,
        manageUrl: res.data!.manageUrl,
        pin: res.data!.pin,
        expirationSeconds: res.data!.expirationSeconds,
        filename: res.data!.filename,
        language: res.data!.highlightLanguage,
      }
      historyMgmt.add(res.data!, password.value || '')
      historyRefreshKey.value++
      window.ztools.copyText(res.data!.url)
    } else {
      error.value = res.error || 'Upload failed'
    }
  }

  uploading.value = false
}

function handleUpdateFromHistory(entry: HistoryEntry) {
  isUpdateMode.value = true
  updatePasteName.value = entry.name
  updatePastePassword.value = entry.password
  content.value = `[Updating "${entry.name}" — paste new content below]`
  error.value = ''
  result.value = null
}

const emit = defineEmits<{
  navigate: [route: string]
}>()

function goToSettings() {
  emit('navigate', 'settings')
}
</script>

<template>
  <div class="pb-page">

    <!-- Top bar: minimal -->
    <header class="pb-topbar">
      <span class="pb-topbar-title">
        <span class="pb-logo">{ }</span>
        <span v-if="isUpdateMode" class="pb-mode-badge">updating</span>
      </span>
      <div class="pb-topbar-actions">
        <button v-if="isUpdateMode" class="pb-btn pb-btn-ghost" @click="isUpdateMode = false">Cancel</button>
        <button class="pb-btn pb-btn-ghost pb-btn-icon" @click="goToSettings" title="Settings">⚙</button>
      </div>
    </header>

    <!-- Content editor -->
    <section class="pb-editor">
      <div class="pb-editor-header">
        <span class="pb-editor-label">content</span>
        <span v-if="fileName" class="pb-file-tag">{{ fileName }}</span>
        <label class="pb-file-btn" title="Browse file">
          <input type="file" @change="onFileSelected" hidden />
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <span>Attach</span>
        </label>
        <button v-if="fileName" class="pb-btn pb-btn-icon-sm" @click="fileName = ''; fileData = ''" title="Remove file">✕</button>
      </div>
      <div
        class="pb-editor-area"
        :class="{ 'is-dragover': false }"
        @dragover.prevent
        @drop.prevent="handleFileDrop"
      >
        <textarea
          v-model="content"
          placeholder="Paste code, log output, config files…"
          rows="9"
        ></textarea>
      </div>
    </section>

    <!-- Options panel -->
    <section class="pb-options">
      <div class="pb-options-grid">
        <div class="pb-field">
          <label>Expires</label>
          <input v-model="expiration" type="text" placeholder="7d" />
          <div class="pb-expiry-chips">
            <button v-for="t in ['10m','30m','1h','6h','1d','7d','30d']" :key="t"
              :class="['pb-chip', { active: expiration === t }]"
              @click="expiration = t">{{ t }}</button>
          </div>
        </div>
        <div class="pb-field">
          <label>Language</label>
          <input v-model="language" type="text" placeholder="auto" />
        </div>
        <div class="pb-field">
          <label>URL</label>
          <div class="pb-chip-group">
            <button :class="['pb-chip', { active: nameType === 'short' }]" @click="nameType = 'short'">Short</button>
            <button :class="['pb-chip', { active: nameType === 'long' }]" @click="nameType = 'long'">Long</button>
            <button :class="['pb-chip', { active: nameType === 'custom' }]" @click="nameType = 'custom'">Custom</button>
          </div>
        </div>
        <div v-if="nameType === 'custom'" class="pb-field">
          <label>Name</label>
          <input v-model="customName" type="text" placeholder="my-paste" />
        </div>
        <div class="pb-field">
          <label>Password</label>
          <input v-model="password" type="text" placeholder="auto" />
        </div>
        <div class="pb-field">
          <label>PIN</label>
          <div class="pb-inline-group">
            <input v-model="pin" type="text" placeholder="1234" :disabled="pinAuto" />
            <label class="pb-toggle"><input v-model="pinAuto" type="checkbox" /> auto</label>
          </div>
        </div>
        <div class="pb-field pb-field-full">
          <label class="pb-toggle pb-toggle-wide">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            <input v-model="encrypt" type="checkbox" />
            <span>AES-GCM encryption</span>
          </label>
        </div>
      </div>
    </section>

    <!-- Upload button -->
    <div class="pb-action-row">
      <button
        class="pb-btn pb-btn-upload"
        :class="{ loading: uploading, success: result && !error }"
        :disabled="!content || uploading"
        @click="handleUpload"
      >
        <span v-if="uploading" class="pb-spinner"></span>
        <span v-else-if="result && !error">✓</span>
        <span v-else>→</span>
        <span>{{ uploading ? 'Uploading…' : isUpdateMode ? 'Update' : 'Upload' }}</span>
      </button>
    </div>

    <!-- Error -->
    <div v-if="error && !uploading" class="pb-error">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      {{ error }}
    </div>

    <!-- Result -->
    <div v-if="result && !uploading" class="pb-result-card">
      <ResultDisplay
        :url="result.url"
        :manage-url="result.manageUrl"
        :pin="result.pin"
        :expiration-seconds="result.expirationSeconds"
        :filename="result.filename"
        :language="result.language"
        @close="result = null"
      />
    </div>

    <!-- History -->
    <section class="pb-history">
      <HistoryPanel :refresh-key="historyRefreshKey" @paste-for-update="handleUpdateFromHistory" />
    </section>

  </div>
</template>

<style scoped>
/* ── Layout ── */
.pb-page {
  padding: 0;
  display: flex;
  flex-direction: column;
}

/* ── Top bar ── */
.pb-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}
.pb-topbar-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pb-logo {
  font-family: var(--font-mono);
  font-weight: 600;
  font-size: 15px;
  color: var(--accent);
  letter-spacing: -0.5px;
}
.pb-mode-badge {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  background: var(--warning);
  color: #fff;
  padding: 1px 6px;
  border-radius: 3px;
  font-weight: 600;
}
.pb-topbar-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ── Content editor ── */
.pb-editor {
  padding: 0 12px;
  margin: 12px 0 10px;
  flex-shrink: 0;
}
.pb-editor-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 2px 6px;
}
.pb-editor-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--text-muted);
  font-weight: 600;
}
.pb-file-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: var(--font-mono);
}
.pb-file-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-secondary);
  cursor: pointer;
  margin-left: auto;
  padding: 2px 6px;
  border-radius: 4px;
  transition: background 0.15s;
}
.pb-file-btn:hover {
  background: var(--bg-secondary);
  color: var(--text-primary);
}
.pb-editor-area textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.6;
  resize: vertical;
  min-height: 140px;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.pb-editor-area textarea:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
  outline: none;
}
.pb-editor-area.is-dragover textarea {
  border-color: var(--accent);
  border-style: dashed;
}

/* ── Options panel ── */
.pb-options {
  padding: 0 12px;
  flex-shrink: 0;
}
.pb-options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 10px;
}
.pb-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pb-field label {
  font-size: 11px;
  color: var(--text-secondary);
  font-weight: 500;
}
.pb-field input,
.pb-field select {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12px;
  font-family: var(--font-mono);
  box-sizing: border-box;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.pb-field input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 12%, transparent);
  outline: none;
}
.pb-field input:disabled {
  opacity: 0.4;
}

/* ── Expiry preset chips ── */
.pb-expiry-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.pb-expiry-chips .pb-chip {
  flex: none;
  padding: 3px 8px;
  font-size: 10px;
  min-width: 32px;
}

/* ── Chip group (URL type selector) ── */
.pb-chip-group {
  display: flex;
  gap: 4px;
}
.pb-chip {
  flex: 1;
  font-size: 11px;
  padding: 5px 0;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  background: var(--bg-input);
  color: var(--text-secondary);
  cursor: pointer;
  font-family: var(--font-mono);
  text-align: center;
  transition: all 0.15s;
}
.pb-chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.pb-chip:not(.active):hover {
  border-color: var(--text-muted);
  color: var(--text-primary);
}

/* ── Inline group (PIN + auto) ── */
.pb-inline-group {
  display: flex;
  gap: 6px;
  align-items: center;
}
.pb-inline-group input {
  flex: 1;
  min-width: 0;
}
.pb-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
}
.pb-toggle input[type="checkbox"] {
  width: auto;
  accent-color: var(--accent);
}
.pb-field-full {
  grid-column: 1 / -1;
  padding-top: 10px;
}
.pb-toggle-wide {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px 0;
}
.pb-toggle-wide:hover {
  color: var(--text-secondary);
}

/* ── Upload button ── */
.pb-action-row {
  padding: 0 12px;
  margin: 10px 0;
}
.pb-btn-upload {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 0;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  background: var(--accent);
  color: #fff;
}
.pb-btn-upload:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.pb-btn-upload:not(:disabled):hover {
  background: var(--accent-hover);
}
.pb-btn-upload:not(:disabled):active {
  transform: scale(0.98);
}
.pb-btn-upload.loading {
  background: var(--accent);
  opacity: 0.8;
}
.pb-btn-upload.success {
  background: var(--success);
}
.pb-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: pb-spin 0.6s linear infinite;
}
@keyframes pb-spin { to { transform: rotate(360deg); } }

/* ── Topbar buttons ── */
.pb-btn {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.pb-btn-ghost {
  background: transparent;
  border: none;
  color: var(--text-secondary);
}
.pb-btn-ghost:hover {
  color: var(--text-primary);
  background: var(--bg-secondary);
}
.pb-btn-icon {
  font-size: 16px;
  padding: 4px 8px;
  line-height: 1;
}
.pb-btn-icon-sm {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 2px 4px;
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1;
}
.pb-btn-icon-sm:hover { color: var(--danger); }

/* ── Error ── */
.pb-error {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  margin: 0 12px 10px;
  font-size: 12px;
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger) 25%, transparent);
  border-radius: 6px;
}

/* ── Result card ── */
.pb-result-card {
  margin: 0 12px 10px;
  border: 1px solid color-mix(in srgb, var(--success) 30%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--success) 5%, var(--bg-primary));
}

/* ── History ── */
.pb-history {
  border-top: 1px solid var(--border-color);
  padding: 8px 12px 0;
}
</style>
