<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import type { PbSettings, QuickUploadPreset } from '../types'
import { makePresetId } from '../types'
import { useSettings } from '../composables/useSettings'

const { load, save, getAuthHeader, testConnection, syncFeatures } = useSettings()

const form = reactive<PbSettings>({
  baseUrl: 'https://shz.al',
  basicAuth: null,
  defaultExpiration: '7d',
  defaultNameType: 'short',
  defaultLanguage: '',
  defaultPinAuto: false,
  defaultEncrypt: false,
  quickUploadPresets: [],
})

const presets = reactive<QuickUploadPreset[]>([])
const saving = ref(false)
const testing = ref(false)
const testResult = ref<'idle' | 'ok' | 'fail'>('idle')
const saved = ref(false)
const authUsername = ref('')
const authPassword = ref('')

onMounted(() => {
  const s = load()
  Object.assign(form, s)
  presets.length = 0
  s.quickUploadPresets.forEach(p => presets.push({ ...p }))
  if (s.basicAuth) {
    authUsername.value = s.basicAuth.username
    authPassword.value = s.basicAuth.password
  }
})

function addPreset() {
  presets.push({ id: makePresetId(), label: '', expiration: '7d', language: '', private: false, pinAuto: false, encrypt: false })
}

function removePreset(index: number) {
  presets.splice(index, 1)
}

function updatePreset(index: number, field: keyof QuickUploadPreset, value: string | boolean) {
  presets[index] = { ...presets[index], [field]: value }
}

async function handleSave() {
  saving.value = true
  saved.value = false
  const settings: PbSettings = {
    ...form,
    basicAuth: authUsername.value ? { username: authUsername.value, password: authPassword.value } : null,
    quickUploadPresets: presets.filter(p => p.label && p.expiration),
  }
  save(settings)
  syncFeatures(settings)
  saved.value = true
  saving.value = false
  setTimeout(() => { saved.value = false }, 2000)
}

async function handleTest() {
  testing.value = true
  testResult.value = 'idle'
  const auth = authUsername.value ? getAuthHeader({
    ...form,
    basicAuth: { username: authUsername.value, password: authPassword.value },
  }) : null
  const ok = await testConnection(form.baseUrl.replace(/\/+$/, ''), auth)
  testResult.value = ok ? 'ok' : 'fail'
  testing.value = false
}

function goBack() {
  window.ztools.outPlugin()
}
</script>

<template>
  <div class="settings-panel">
    <div class="panel-header">
      <button class="btn btn-ghost" @click="goBack">← Back</button>
      <h2>Settings</h2>
    </div>

    <section class="settings-section">
      <h3>Server</h3>
      <div class="field">
        <label>Base URL</label>
        <input v-model="form.baseUrl" type="url" placeholder="https://shz.al" />
      </div>
      <div class="field-row">
        <div class="field flex-1">
          <label>Username</label>
          <input v-model="authUsername" type="text" placeholder="(optional)" />
        </div>
        <div class="field flex-1">
          <label>Password</label>
          <input v-model="authPassword" type="password" placeholder="(optional)" />
        </div>
      </div>
      <div class="field-actions">
        <button class="btn btn-secondary" :disabled="testing" @click="handleTest">
          {{ testing ? 'Testing...' : 'Test Connection' }}
        </button>
        <span v-if="testResult === 'ok'" class="tag tag-success">OK</span>
        <span v-else-if="testResult === 'fail'" class="tag tag-error">Failed</span>
      </div>
    </section>

    <section class="settings-section">
      <h3>Upload Defaults</h3>
      <div class="field-row">
        <div class="field flex-1">
          <label>Expiration</label>
          <input v-model="form.defaultExpiration" type="text" placeholder="7d" />
        </div>
        <div class="field flex-1">
          <label>Language</label>
          <input v-model="form.defaultLanguage" type="text" placeholder="auto" />
        </div>
      </div>
      <div class="field-row">
        <div class="field flex-1">
          <label>URL Name</label>
          <select v-model="form.defaultNameType">
            <option value="short">Short (4 chars)</option>
            <option value="long">Long (24 chars)</option>
          </select>
        </div>
        <div class="field flex-1">
          <label>PIN</label>
          <label class="toggle-label">
            <input v-model="form.defaultPinAuto" type="checkbox" />
            <span>Auto-generate PIN</span>
          </label>
        </div>
      </div>
      <div class="field">
        <label class="toggle-label">
          <input v-model="form.defaultEncrypt" type="checkbox" />
          <span>Client-side encryption (AES-GCM)</span>
        </label>
      </div>
    </section>

    <section class="settings-section">
      <h3>Quick Upload Presets</h3>
      <p class="section-desc">Each preset becomes a separate command in ZTools search.</p>
      <div v-for="(preset, i) in presets" :key="i" class="preset-card">
        <div class="preset-header">
          <span class="preset-index">#{{ i + 1 }}</span>
          <button class="btn btn-danger btn-sm" @click="removePreset(i)">✕</button>
        </div>
        <div class="field">
          <label>Label</label>
          <input :value="preset.label" @input="updatePreset(i, 'label', ($event.target as HTMLInputElement).value)" type="text" placeholder="Upload (10 min)" />
        </div>
        <div class="field-row">
          <div class="field flex-1">
            <label>Expiration</label>
            <input :value="preset.expiration" @input="updatePreset(i, 'expiration', ($event.target as HTMLInputElement).value)" type="text" placeholder="10m" />
          </div>
          <div class="field flex-1">
            <label>Language</label>
            <input :value="preset.language" @input="updatePreset(i, 'language', ($event.target as HTMLInputElement).value)" type="text" placeholder="auto" />
          </div>
        </div>
        <div class="field-row field-checkboxes">
          <label class="toggle-label">
            <input :checked="preset.private" @change="updatePreset(i, 'private', ($event.target as HTMLInputElement).checked)" type="checkbox" />
            <span>Long name</span>
          </label>
          <label class="toggle-label">
            <input :checked="preset.pinAuto" @change="updatePreset(i, 'pinAuto', ($event.target as HTMLInputElement).checked)" type="checkbox" />
            <span>PIN</span>
          </label>
          <label class="toggle-label">
            <input :checked="preset.encrypt" @change="updatePreset(i, 'encrypt', ($event.target as HTMLInputElement).checked)" type="checkbox" />
            <span>Encrypt</span>
          </label>
        </div>
      </div>
      <button class="btn btn-secondary btn-sm" @click="addPreset">+ Add Preset</button>
    </section>

    <div class="panel-footer">
      <button class="btn btn-primary" :disabled="saving" @click="handleSave">
        {{ saving ? 'Saving...' : 'Save Settings' }}
      </button>
      <span v-if="saved" class="tag tag-success">Saved!</span>
    </div>
  </div>
</template>

<style scoped>
.settings-panel {
  padding: 16px;
  max-width: 600px;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}
.panel-header h2 {
  margin: 0;
  font-size: 18px;
}
.panel-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}
.settings-section {
  margin-bottom: 24px;
}
.settings-section h3 {
  margin: 0 0 8px;
  font-size: 14px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.section-desc {
  margin: 0 0 12px;
  font-size: 12px;
  color: var(--text-muted);
}
.field {
  margin-bottom: 10px;
}
.field label {
  display: block;
  font-size: 12px;
  margin-bottom: 4px;
  color: var(--text-secondary);
}
.field-row {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}
.flex-1 {
  flex: 1;
}
.field-checkboxes {
  align-items: center;
  gap: 16px;
}
.field-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}
input, select, textarea {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-input);
  color: var(--text-primary);
  font-size: 13px;
  box-sizing: border-box;
}
input:focus, select:focus {
  border-color: var(--accent);
  outline: none;
}
.preset-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 10px;
}
.preset-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.preset-index {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}
.toggle-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 13px;
}
.toggle-label input[type="checkbox"] {
  width: auto;
}
button.btn { font-size: 13px; padding: 7px 14px; border-radius: 6px; cursor: pointer; }
button.btn-sm { font-size: 12px; padding: 4px 8px; }
.btn-primary { background: var(--accent); color: #fff; border: none; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary { background: var(--bg-secondary); color: var(--text-primary); border: 1px solid var(--border-color); }
.btn-ghost { background: transparent; border: none; color: var(--text-secondary); padding: 4px 8px; }
.btn-danger { background: transparent; border: 1px solid var(--danger); color: var(--danger); }
.tag { font-size: 12px; padding: 2px 8px; border-radius: 4px; }
.tag-success { background: #16a34a20; color: #16a34a; }
.tag-error { background: #dc262620; color: #dc2626; }
</style>
