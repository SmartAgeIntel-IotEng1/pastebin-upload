<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import QRCode from 'qrcode'

const props = defineProps<{
  url: string
  manageUrl?: string
  pin?: string
  expirationSeconds?: number
  filename?: string
  language?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const copied = ref(false)
const qrDataUrl = ref('')
const manageCopied = ref(false)

const expirationText = computedExpiration()

function computedExpiration() {
  return () => {
    if (!props.expirationSeconds) return ''
    const s = props.expirationSeconds
    if (s < 60) return `${s}s`
    if (s < 3600) return `${Math.round(s / 60)}m`
    if (s < 86400) return `${Math.round(s / 3600)}h`
    return `${Math.round(s / 86400)}d`
  }
}

onMounted(async () => {
  if (props.url) {
    try {
      qrDataUrl.value = await QRCode.toDataURL(props.url, {
        width: 140,
        margin: 2,
        color: { dark: '#000', light: '#0000' },
      })
    } catch { /* QR generation failed silently */ }
  }
})

watch(() => props.url, async (url) => {
  if (url) {
    try {
      qrDataUrl.value = await QRCode.toDataURL(url, { width: 140, margin: 2, color: { dark: '#000', light: '#0000' } })
    } catch { /* */ }
    copied.value = false
    manageCopied.value = false
  }
})

function copyUrl() {
  window.ztools.copyText(props.url)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

function copyManageUrl() {
  if (props.manageUrl) {
    window.ztools.copyText(props.manageUrl)
    manageCopied.value = true
    setTimeout(() => { manageCopied.value = false }, 2000)
  }
}

function openUrl() {
  window.ztools.shellOpenExternal(props.url)
}

function handleClose() {
  emit('close')
}
</script>

<template>
  <div class="result-display">
    <div class="result-header">
      <span class="tag tag-success">✓ Uploaded</span>
    </div>

    <div class="result-body">
      <div class="result-info">
        <div class="url-row">
          <span class="url-text" :title="url">{{ url }}</span>
          <button class="btn btn-icon" :class="{ copied }" @click="copyUrl" :title="copied ? 'Copied!' : 'Copy URL'">
            {{ copied ? '✓' : '📋' }}
          </button>
          <button class="btn btn-icon" @click="openUrl" title="Open in browser">🌐</button>
        </div>

        <div v-if="manageUrl" class="url-row url-row-manage">
          <span class="url-text url-text-sm" :title="manageUrl">Manage: {{ manageUrl }}</span>
          <button class="btn btn-icon" :class="{ copied: manageCopied }" @click="copyManageUrl">
            {{ manageCopied ? '✓' : '📋' }}
          </button>
        </div>

        <div class="meta-row">
          <span v-if="expirationText" class="meta-item">Expires: {{ expirationText }}</span>
          <span v-if="pin" class="meta-item">PIN: {{ pin }}</span>
          <span v-if="filename" class="meta-item">{{ filename }}</span>
          <span v-if="language" class="meta-item">{{ language }}</span>
        </div>
      </div>

      <div v-if="qrDataUrl" class="qr-section">
        <img :src="qrDataUrl" alt="QR Code" class="qr-img" />
      </div>
    </div>

    <div class="result-actions">
      <button class="btn btn-ghost" @click="handleClose">✕ Close</button>
    </div>
  </div>
</template>

<style scoped>
.result-display {
  padding: 12px 16px;
}
.result-header {
  margin-bottom: 12px;
}
.tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}
.tag-success { background: #16a34a20; color: #16a34a; }
.result-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.result-info {
  flex: 1;
  min-width: 0;
}
.url-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.url-row-manage {
  opacity: 0.7;
  font-size: 12px;
}
.url-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-family: monospace;
  color: var(--text-primary);
}
.url-text-sm {
  font-size: 11px;
}
.btn-icon {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 2px 6px;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  color: var(--text-primary);
  flex-shrink: 0;
}
.btn-icon.copied {
  background: #16a34a20;
  border-color: #16a34a;
  color: #16a34a;
}
.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}
.meta-item {
  font-size: 11px;
  color: var(--text-muted);
  background: var(--bg-secondary);
  padding: 1px 6px;
  border-radius: 3px;
}
.qr-section {
  flex-shrink: 0;
}
.qr-img {
  width: 80px;
  height: 80px;
  border-radius: 4px;
  border: 1px solid var(--border-color);
}
.btn-ghost {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 13px;
  padding: 4px 8px;
}
.result-actions {
  margin-top: 8px;
  text-align: right;
}
</style>
