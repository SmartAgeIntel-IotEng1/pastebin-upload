<script setup lang="ts">
import { ref, watch, nextTick, onUnmounted } from 'vue'
import { useSettings } from '../composables/useSettings'
import { useUpload } from '../composables/useUpload'
import { useHistory } from '../composables/useHistory'
import type { UploadOptions, UploadResult, QuickUploadPreset } from '../types'
import ResultDisplay from './ResultDisplay.vue'

const props = defineProps<{
  enterAction: any
}>()

const { load } = useSettings()
const { uploadPaste } = useUpload()
const { add: addToHistory } = useHistory()

const state = ref<'idle' | 'uploading' | 'success' | 'error'>('idle')
const result = ref<{ url: string; manageUrl?: string; pin?: string; expirationSeconds?: number } | null>(null)
const errorMsg = ref('')
const presetLabel = ref('')

let dismissTimer: ReturnType<typeof setTimeout> | null = null

function getPresetForCode(code: string): QuickUploadPreset | null {
  const match = code.match(/^quick-upload-(\d+)$/)
  if (!match) return null
  const idx = parseInt(match[1], 10)
  const settings = load()
  return settings.quickUploadPresets[idx] || null
}

async function doUpload() {
  const action = props.enterAction
  if (!action?.payload && action?.type !== 'files') return

  state.value = 'uploading'
  errorMsg.value = ''
  result.value = null

  const settings = load()
  const preset = getPresetForCode(action.code)
  presetLabel.value = preset?.label || ''

  // Build upload options
  const opts: UploadOptions = {}

  if (action.type === 'over') {
    opts.content = action.payload
  } else if (action.type === 'img') {
    // Convert base64 data URI to Blob
    try {
      const res = await fetch(action.payload)
      const blob = await res.blob()
      opts.content = blob
      opts.filename = 'clipboard.png'
    } catch {
      errorMsg.value = 'Failed to process image data'
      state.value = 'error'
      return
    }
  } else if (action.type === 'files') {
    const fileInfo = action.payload?.[0]
    if (!fileInfo?.path) {
      errorMsg.value = 'No file path provided'
      state.value = 'error'
      return
    }
    try {
      const base64 = window.services.readFileAsBase64(fileInfo.path)
      const info = window.services.getFileInfo(fileInfo.path)
      const res = await fetch(`data:application/octet-stream;base64,${base64}`)
      const blob = await res.blob()
      opts.content = blob
      opts.filename = info.name
    } catch {
      errorMsg.value = 'Failed to read file'
      state.value = 'error'
      return
    }
  }

  // Apply preset or default settings
  if (preset) {
    opts.expiration = preset.expiration
    opts.language = preset.language || undefined
    opts.private = preset.private || undefined
    if (preset.pinAuto) opts.pin = 'auto'
    if (preset.encrypt) opts.encryptionScheme = 'AES-GCM'
  } else {
    opts.expiration = settings.defaultExpiration
    opts.language = settings.defaultLanguage || undefined
    opts.private = settings.defaultNameType === 'long' || undefined
    if (settings.defaultPinAuto) opts.pin = 'auto'
    if (settings.defaultEncrypt) opts.encryptionScheme = 'AES-GCM'
  }

  const uploadResult: UploadResult = await uploadPaste(opts)

  if (uploadResult.success) {
    const data = uploadResult.data
    result.value = {
      url: data.url,
      manageUrl: data.manageUrl,
      pin: data.pin,
      expirationSeconds: data.expirationSeconds,
    }
    state.value = 'success'
    window.ztools.copyText(data.url)
    window.ztools.showNotification(`Paste uploaded: ${data.url}`)
    // Add to history with auto-generated password
    addToHistory(data, action.payload?.password || '')

    // Auto-dismiss after 15s
    dismissTimer = setTimeout(() => {
      window.ztools.outPlugin()
    }, 15000)
  } else {
    errorMsg.value = uploadResult.error || 'Upload failed'
    state.value = 'error'
    window.ztools.showNotification(`Upload failed: ${uploadResult.error || 'Unknown error'}`)
  }
}

function handleClose() {
  if (dismissTimer) clearTimeout(dismissTimer)
  window.ztools.outPlugin()
}

onUnmounted(() => {
  if (dismissTimer) clearTimeout(dismissTimer)
})

// Trigger upload on mount when enterAction is already set
watch(() => props.enterAction, (action) => {
  if (action?.payload || action?.type === 'files') {
    nextTick(doUpload)
  }
}, { immediate: true })
</script>

<template>
  <div class="quick-upload">
    <div v-if="state === 'idle' || state === 'uploading'" class="loading-state">
      <div class="spinner"></div>
      <p>{{ state === 'uploading' ? `Uploading${presetLabel ? ` (${presetLabel})` : ''}...` : 'Preparing...' }}</p>
    </div>

    <div v-else-if="state === 'success' && result" class="success-state">
      <ResultDisplay
        :url="result.url"
        :manage-url="result.manageUrl"
        :pin="result.pin"
        :expiration-seconds="result.expirationSeconds"
        @close="handleClose"
      />
    </div>

    <div v-else-if="state === 'error'" class="error-state">
      <p class="error-text">❌ {{ errorMsg }}</p>
      <div class="error-actions">
        <button class="btn btn-secondary" @click="handleClose">Close</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.quick-upload {
  padding: 20px;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.loading-state {
  text-align: center;
  color: var(--text-secondary);
}
.loading-state p {
  margin: 10px 0 0;
  font-size: 14px;
}
.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--border-color);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto;
}
@keyframes spin { to { transform: rotate(360deg); } }
.success-state {
  width: 100%;
}
.error-state {
  text-align: center;
}
.error-text {
  color: #dc2626;
  font-size: 13px;
  margin-bottom: 12px;
}
.error-actions {
  display: flex;
  gap: 8px;
  justify-content: center;
}
.btn-secondary {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
</style>
