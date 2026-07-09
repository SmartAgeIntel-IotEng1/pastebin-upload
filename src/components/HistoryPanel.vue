<script setup lang="ts">
import { ref, watch } from 'vue'
import type { HistoryEntry } from '../types'
import { useHistory } from '../composables/useHistory'
import { useUpload } from '../composables/useUpload'

const props = defineProps<{
  refreshKey?: number
}>()

const emit = defineEmits<{
  pasteForUpdate: [entry: HistoryEntry]
}>()

const { list, remove } = useHistory()
const { deletePaste } = useUpload()
const history = ref<HistoryEntry[]>([])
const deleting = ref<string | null>(null)
const confirmDelete = ref<HistoryEntry | null>(null)

function loadHistory() {
  history.value = list()
}

watch(() => props.refreshKey, loadHistory, { immediate: true })

function requestDelete(entry: HistoryEntry) {
  confirmDelete.value = entry
}

function cancelDelete() {
  confirmDelete.value = null
}

function confirmAndDelete() {
  const entry = confirmDelete.value
  if (!entry) return
  confirmDelete.value = null

  // If already expired, remove locally without server call
  if (isExpired(entry.expireAt)) {
    remove(entry.name, entry.manageUrl)
    loadHistory()
    return
  }

  deleting.value = entry.name
  deletePaste(entry.name, entry.password).then(result => {
    if (result.success) {
      remove(entry.name, entry.manageUrl)
      loadHistory()
    }
  }).finally(() => {
    deleting.value = null
  })
}

function copyUrl(url: string) {
  window.ztools.copyText(url)
}

function openUrl(url: string) {
  window.ztools.shellOpenExternal(url)
}

function handleUpdate(entry: HistoryEntry) {
  emit('pasteForUpdate', entry)
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = Date.now()
  const diff = now - d.getTime()
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`
  return d.toLocaleDateString()
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / 1048576).toFixed(1)}MB`
}

function isExpired(expireAt: string): boolean {
  return new Date(expireAt).getTime() < Date.now()
}

function formatExpireIn(expireAt: string): string {
  const ms = new Date(expireAt).getTime() - Date.now()
  if (ms <= 0) return 'expired'
  if (ms < 3600000) return `expire in ${Math.round(ms / 60000)}m`
  if (ms < 86400000) return `expire in ${Math.round(ms / 3600000)}h`
  return `expire in ${Math.round(ms / 86400000)}d`
}
</script>

<template>
  <div v-if="history.length > 0" class="history-panel">
    <div class="history-header">
      <h3>History ({{ history.length }})</h3>
    </div>
    <div class="history-list">
      <div
        v-for="entry in history"
        :key="entry.name + entry.createdAt"
        class="history-item"
        :class="{ expired: isExpired(entry.expireAt) }"
      >
        <div class="item-main" @click="openUrl(entry.url)">
          <span class="item-name">{{ entry.name }}</span>
          <span class="item-meta">
            {{ formatTime(entry.createdAt) }} · {{ formatSize(entry.sizeBytes) }}
          </span>
          <span v-if="isExpired(entry.expireAt)" class="tag tag-expired">expired</span>
          <span v-else class="tag tag-expire-in">{{ formatExpireIn(entry.expireAt) }}</span>
        </div>
        <div class="item-actions">
          <button class="hb" title="Copy URL" @click="copyUrl(entry.url)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          </button>
          <button class="hb" title="Open in browser" @click="openUrl(entry.url)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </button>
          <button v-if="!isExpired(entry.expireAt)" class="hb" title="Update paste" @click="handleUpdate(entry)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <template v-if="confirmDelete?.name === entry.name && confirmDelete?.manageUrl === entry.manageUrl">
            <button class="hb hb-confirm" title="Confirm delete" @click="confirmAndDelete()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
            <button class="hb" title="Cancel" @click="cancelDelete()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </template>
          <button v-else class="hb hb-danger" title="Delete" :disabled="deleting === entry.name" @click="requestDelete(entry)">
            <svg v-if="deleting !== entry.name" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            <span v-else class="hb-spinner"></span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="history-empty">
    <p>No upload history yet.</p>
  </div>
</template>

<style scoped>
.history-panel {
  margin-top: 16px;
  border-top: 1px solid var(--border-color);
  padding-top: 12px;
}
.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.history-header h3 {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.history-list {
  max-height: 240px;
  overflow-y: auto;
}
.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}
.history-item:hover {
  background: var(--bg-secondary);
}
.history-item.expired {
  opacity: 0.5;
}
.item-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}
.item-name {
  font-family: monospace;
  font-size: 13px;
  color: var(--text-primary);
}
.item-meta {
  font-size: 11px;
  color: var(--text-muted);
}
.tag-expired {
  font-size: 10px;
  padding: 1px 4px;
  background: #dc262620;
  color: #dc2626;
  border-radius: 3px;
}
.tag-expire-in {
  font-size: 10px;
  padding: 1px 5px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--accent);
  border-radius: 3px;
}
.item-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.hb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary);
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.15s;
  padding: 0;
}
.hb:hover {
  border-color: var(--text-muted);
  color: var(--text-primary);
  background: var(--bg-secondary);
}
.hb-danger:hover {
  border-color: var(--danger);
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 8%, transparent);
}
.hb-confirm {
  border-color: var(--success);
  color: var(--success);
}
.hb-confirm:hover {
  background: color-mix(in srgb, var(--success) 10%, transparent);
}
.hb:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.hb-spinner {
  display: block;
  width: 12px;
  height: 12px;
  border: 2px solid var(--border-color);
  border-top-color: var(--text-muted);
  border-radius: 50%;
  animation: hb-spin 0.6s linear infinite;
}
@keyframes hb-spin { to { transform: rotate(360deg); } }
.history-empty {
  text-align: center;
  padding: 16px;
  color: var(--text-muted);
  font-size: 13px;
}
.history-empty p { margin: 0; }
</style>
