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

function loadHistory() {
  history.value = list()
}

watch(() => props.refreshKey, loadHistory, { immediate: true })

function confirmAndDelete(entry: HistoryEntry) {
  if (!confirm(`Delete paste "${entry.name}"? This cannot be undone.`)) return
  deleting.value = entry.name
  deletePaste(entry.name, entry.password).then(result => {
    if (result.success) {
      remove(entry.name, entry.manageUrl)
      loadHistory()
    } else {
      alert(result.error || 'Delete failed')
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
        </div>
        <div class="item-actions">
          <button class="btn btn-icon" title="Copy URL" @click="copyUrl(entry.url)">📋</button>
          <button class="btn btn-icon" title="Open in browser" @click="openUrl(entry.url)">🌐</button>
          <button v-if="!isExpired(entry.expireAt)" class="btn btn-icon" title="Update paste" @click="handleUpdate(entry)">✏</button>
          <button class="btn btn-icon btn-icon-danger" title="Delete" :disabled="deleting === entry.name" @click="confirmAndDelete(entry)">
            {{ deleting === entry.name ? '...' : '🗑' }}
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
.item-actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
}
.btn-icon {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 2px 5px;
  font-size: 13px;
  border-radius: 4px;
  color: var(--text-secondary);
}
.btn-icon:hover {
  background: var(--bg-secondary);
}
.btn-icon-danger:hover {
  background: #dc262620;
  color: #dc2626;
}
.btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.history-empty {
  text-align: center;
  padding: 16px;
  color: var(--text-muted);
  font-size: 13px;
}
.history-empty p { margin: 0; }
</style>
