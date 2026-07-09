<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useSettings } from '../composables/useSettings'
import { useUpload } from '../composables/useUpload'
import { useHistory } from '../composables/useHistory'
import type { UploadOptions, UploadResult, HistoryEntry } from '../types'
import ResultDisplay from './ResultDisplay.vue'
import HistoryPanel from './HistoryPanel.vue'

const { load } = useSettings()
const { uploadPaste, updatePaste } = useUpload()
const historyMgmt = useHistory()

// State
const content = ref('')
const expiration = ref('7d')
const language = ref('')
const nameType = ref<'short' | 'long' | 'custom'>('short')
const customName = ref('')
const password = ref('')
const pin = ref('')
const pinAuto = ref(false)
const encrypt = ref(false)
const uploading = ref(false)
const result = ref<{ url: string; manageUrl?: string; pin?: string; expirationSeconds?: number; filename?: string; language?: string } | null>(null)
const error = ref('')
const isUpdateMode = ref(false)
const updatePasteName = ref('')
const updatePastePassword = ref('')

// File
const fileName = ref('')
const fileData = ref<string | Blob>('')

function handleFileDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0]
  if (!file) return
  fileName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    fileData.value = reader.result as string || ''
    content.value = `[File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)]`
  }
  reader.readAsText(file)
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

  // Build upload options
  const opts: UploadOptions = {
    content: fileData.value || content.value,
    filename: fileName.value || undefined,
    expiration: expiration.value || settings.defaultExpiration,
    password: password.value || undefined,
    language: language.value || settings.defaultLanguage || undefined,
    encryptionScheme: encrypt.value || settings.defaultEncrypt ? 'AES-GCM' : undefined,
    pin: pinAuto.value ? 'auto' : pin.value || undefined,
  }

  if (nameType.value === 'short') {
    opts.private = false
  } else if (nameType.value === 'long') {
    opts.private = true
  } else if (nameType.value === 'custom' && customName.value) {
    opts.name = customName.value
  }

  if (isUpdateMode.value && updatePasteName.value && updatePastePassword.value) {
    // Update existing paste
    const res = await updatePaste(updatePasteName.value, updatePastePassword.value, opts)
    if (res.success) {
      result.value = {
        url: res.data.url,
        manageUrl: res.data.manageUrl,
        pin: res.data.pin,
        expirationSeconds: res.data.expirationSeconds,
        filename: res.data.filename,
        language: res.data.highlightLanguage,
      }
    } else {
      error.value = res.error || 'Upload failed'
    }
  } else {
    // Create new paste
    const res = await uploadPaste(opts)
    if (res.success) {
      result.value = {
        url: res.data.url,
        manageUrl: res.data.manageUrl,
        pin: res.data.pin,
        expirationSeconds: res.data.expirationSeconds,
        filename: res.data.filename,
        language: res.data.highlightLanguage,
      }
      // Add to history
      historyMgmt.add(res.data, password.value || '')
      window.ztools.copyText(res.data.url)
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
  content.value = `[Updating paste "${entry.name}" - paste new content below]`
  error.value = ''
  result.value = null
}

function goToSettings() {
  window.ztools.outPlugin()
  // User can type pb-settings
}

function onFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  fileName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    fileData.value = reader.result as string || ''
    content.value = `[File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)]`
  }
  reader.readAsText(file)
}

function clearResult() {
  result.value = null
}
</script>

<template>
  <div class="main-upload">
    <div class="panel-header">
      <h2>{{ isUpdateMode ? `Update "${updatePasteName}"` : 'Pastebin Upload' }}</h2>
      <button class="btn btn-ghost btn-sm" @click="goToSettings" title="Settings">⚙</button>
    </div>

    <div v-if="isUpdateMode" class="update-banner">
      Updating: <strong>{{ updatePasteName }}</strong>
      <button class="btn btn-sm btn-ghost" @click="isUpdateMode = false">Cancel</button>
    </div>

    <!-- Content input -->
    <div class="section">
      <div
        class="content-area"
        @dragover.prevent
        @drop.prevent="handleFileDrop"
      >
        <textarea
          v-model="content"
          placeholder="Paste your content here, or drop a file..."
          rows="8"
        ></textarea>
        <div v-if="fileName" class="file-info">
          📎 {{ fileName }}
          <button class="btn btn-sm btn-ghost" @click="fileName = ''; fileData = ''">✕</button>
        </div>
      </div>
      <label class="file-picker">
        <input type="file" @change="onFileSelected" hidden />
        <span class="btn btn-secondary btn-sm">📁 Browse file</span>
      </label>
    </div>

    <!-- Options -->
    <div class="section options-section">
      <h3 class="section-title">Options</h3>

      <div class="option-row">
        <div class="option-field">
          <label>Expiration</label>
          <input v-model="expiration" type="text" placeholder="7d" class="input-sm" />
        </div>
        <div class="option-field">
          <label>Language</label>
          <input v-model="language" type="text" placeholder="auto" class="input-sm" />
        </div>
      </div>

      <div class="option-row">
        <div class="option-field">
          <label>URL</label>
          <div class="radio-group">
            <label class="radio-label"><input v-model="nameType" type="radio" value="short" /> Short</label>
            <label class="radio-label"><input v-model="nameType" type="radio" value="long" /> Long</label>
            <label class="radio-label"><input v-model="nameType" type="radio" value="custom" /> Custom</label>
          </div>
        </div>
      </div>

      <div v-if="nameType === 'custom'" class="option-row">
        <div class="option-field">
          <label>Custom name</label>
          <input v-model="customName" type="text" placeholder="my-paste-name" class="input-sm" />
        </div>
      </div>

      <div class="option-row">
        <div class="option-field">
          <label>Password</label>
          <input v-model="password" type="text" placeholder="(auto-generated if empty)" class="input-sm" />
        </div>
        <div class="option-field">
          <label>PIN</label>
          <div class="pin-group">
            <input v-model="pin" type="text" placeholder="1234" class="input-sm" :disabled="pinAuto" />
            <label class="toggle-sm"><input v-model="pinAuto" type="checkbox" /> auto</label>
          </div>
        </div>
      </div>

      <div class="option-row">
        <label class="toggle-sm"><input v-model="encrypt" type="checkbox" /> Client-side encrypt (AES-GCM)</label>
      </div>
    </div>

    <!-- Actions -->
    <div class="section actions">
      <button class="btn btn-primary" :disabled="!content || uploading" @click="handleUpload">
        {{ uploading ? 'Uploading...' : isUpdateMode ? 'Update Paste' : 'Upload' }}
      </button>
      <button class="btn btn-secondary btn-sm" @click="clearForm">Clear</button>
    </div>

    <!-- Error -->
    <div v-if="error" class="error-banner">
      {{ error }}
    </div>

    <!-- Result -->
    <div v-if="result" class="section">
      <ResultDisplay
        :url="result.url"
        :manage-url="result.manageUrl"
        :pin="result.pin"
        :expiration-seconds="result.expirationSeconds"
        :filename="result.filename"
        :language="result.language"
        @close="clearResult"
      />
    </div>

    <!-- History -->
    <div class="section">
      <HistoryPanel @paste-for-update="handleUpdateFromHistory" />
    </div>
  </div>
</template>

<style scoped>
.main-upload {
  padding: 12px 16px;
  max-width: 600px;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.panel-header h2 {
  margin: 0;
  font-size: 16px;
}
.section {
  margin-bottom: 14px;
}
.section-title {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 8px;
}
.content-area textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 13px;
  font-family: monospace;
  resize: vertical;
  box-sizing: border-box;
}
.content-area textarea:focus {
  border-color: var(--accent);
  outline: none;
}
.file-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 4px;
}
.file-picker {
  display: inline-block;
  margin-top: 6px;
}
.options-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 12px;
}
.option-row {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
}
.option-row:last-child {
  margin-bottom: 0;
}
.option-field {
  flex: 1;
}
.option-field label {
  display: block;
  font-size: 11px;
  color: var(--text-muted);
  margin-bottom: 2px;
}
.input-sm {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 12px;
  font-family: monospace;
  box-sizing: border-box;
}
.input-sm:focus {
  border-color: var(--accent);
  outline: none;
}
.radio-group {
  display: flex;
  gap: 10px;
}
.radio-label {
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 3px;
  cursor: pointer;
}
.pin-group {
  display: flex;
  gap: 6px;
  align-items: center;
}
.pin-group .input-sm {
  flex: 1;
}
.toggle-sm {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
.update-banner {
  background: #f59e0b20;
  border: 1px solid #f59e0b;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12px;
  margin-bottom: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.error-banner {
  background: #dc262620;
  border: 1px solid #dc2626;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
  color: #dc2626;
  margin-bottom: 12px;
}
/* Button overrides */
button.btn { font-size: 13px; padding: 7px 14px; border-radius: 6px; cursor: pointer; }
button.btn-sm { font-size: 12px; padding: 4px 8px; }
.btn-primary { background: var(--accent); color: #fff; border: none; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary { background: var(--bg-secondary); color: var(--text-primary); border: 1px solid var(--border-color); }
.btn-ghost { background: transparent; border: none; color: var(--text-secondary); }
</style>
