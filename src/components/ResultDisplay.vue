<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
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
const manageCopied = ref(false)
const qrDataUrl = ref('')

const expirationText = computed(() => {
  if (!props.expirationSeconds) return ''
  const s = props.expirationSeconds
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.round(s / 60)}m`
  if (s < 86400) return `${Math.round(s / 3600)}h`
  return `${Math.round(s / 86400)}d`
})

async function generateQr(url: string) {
  try {
    qrDataUrl.value = await QRCode.toDataURL(url, { width: 140, margin: 1, color: { dark: '#000', light: '#0000' } })
  } catch { /* */ }
}

onMounted(() => { if (props.url) generateQr(props.url) })
watch(() => props.url, (url) => { if (url) { generateQr(url); copied.value = false; manageCopied.value = false } })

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
  <div class="rd">
    <!-- Header -->
    <div class="rd-header">
      <div class="rd-badge">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        Uploaded
      </div>
    </div>

    <!-- PIN (big, when present) -->
    <div v-if="pin" class="rd-pin-row">
      <span class="rd-pin-label">PIN</span>
      <span class="rd-pin-value">{{ pin }}</span>
    </div>

    <!-- URL -->
    <div class="rd-url-row">
      <div class="rd-url-box">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
        <span class="rd-url-text">{{ url }}</span>
      </div>
      <div class="rd-url-actions">
        <button class="rd-btn rd-btn-ghost" :class="{ copied }" @click="copyUrl" :title="copied ? 'Copied!' : 'Copy'">
          <svg v-if="!copied" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          <span v-else class="rd-copied-icon">✓</span>
        </button>
        <button class="rd-btn rd-btn-ghost" @click="openUrl" title="Open">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        </button>
      </div>
    </div>

    <!-- Manage URL -->
    <div v-if="manageUrl" class="rd-manage-row">
      <div class="rd-url-box rd-url-box-sm">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
        <span class="rd-url-text rd-url-text-sm">{{ manageUrl }}</span>
      </div>
      <button class="rd-btn rd-btn-ghost rd-btn-xs" :class="{ copied: manageCopied }" @click="copyManageUrl" :title="manageCopied ? 'Copied!' : 'Copy manage URL'">
        <svg v-if="!manageCopied" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        <span v-else class="rd-copied-icon">✓</span>
      </button>
    </div>

    <!-- Meta chips + QR -->
    <div class="rd-body">
      <div class="rd-meta">
        <span v-if="expirationText" class="rd-chip rd-chip-muted">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          {{ expirationText }}
        </span>
        <span v-if="filename" class="rd-chip rd-chip-muted">{{ filename }}</span>
        <span v-if="language" class="rd-chip rd-chip-muted">{{ language }}</span>
      </div>

      <div v-if="qrDataUrl" class="rd-qr">
        <img :src="qrDataUrl" alt="QR" />
      </div>
    </div>

    <!-- Actions -->
    <div class="rd-footer">
      <button class="rd-btn rd-btn-ghost rd-btn-sm" @click="handleClose">Close</button>
    </div>
  </div>
</template>

<style scoped>
/* ── Container ── */
.rd {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px 10px;
}

/* ── Header ── */
.rd-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rd-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
}
.rd-pin-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
}
.rd-pin-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.rd-pin-value {
  font-size: 24px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--text-primary);
  letter-spacing: 4px;
}

/* ── URL row ── */
.rd-url-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rd-url-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  min-width: 0;
}
.rd-url-box svg {
  flex-shrink: 0;
  color: var(--text-muted);
}
.rd-url-text {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 1.5;
  font-family: var(--font-mono);
  color: var(--text-primary);
}
.rd-url-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

/* ── Manage row ── */
.rd-manage-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rd-url-box-sm {
  padding: 5px 8px;
  border-radius: 8px;
}
.rd-url-text-sm {
  font-size: 11px;
  color: var(--text-muted);
}

/* ── Body: meta + QR ── */
.rd-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.rd-meta {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.rd-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
}
.rd-chip svg {
  color: var(--text-muted);
}

/* ── QR ── */
.rd-qr {
  flex-shrink: 0;
}
.rd-qr img {
  width: 96px;
  height: 96px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: block;
}

/* ── Buttons ── */
.rd-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.15s;
  color: var(--text-secondary);
}
.rd-btn-ghost {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  padding: 6px;
}
.rd-btn-ghost:hover {
  border-color: var(--text-muted);
  color: var(--text-primary);
}
.rd-btn-ghost.copied {
  background: color-mix(in srgb, var(--success) 12%, transparent);
  border-color: var(--success);
  color: var(--success);
}
.rd-btn-xs {
  padding: 4px;
}
.rd-btn-sm {
  padding: 3px 10px;
  font-size: 12px;
}
.rd-copied-icon {
  font-weight: 700;
  font-size: 14px;
}

/* ── Footer ── */
.rd-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
