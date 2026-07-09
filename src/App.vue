<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSettings } from './composables/useSettings'
import SettingsPanel from './components/SettingsPanel.vue'
import MainUpload from './components/MainUpload.vue'
import QuickUpload from './components/QuickUpload.vue'

const route = ref('')
const enterAction = ref<any>({})

function handleEnter(action: any) {
  route.value = action.code
  enterAction.value = action
}

onMounted(() => {
  window.ztools.onPluginEnter((action) => {
    handleEnter(action)
  })
  window.ztools.onPluginOut(() => {
    route.value = ''
  })

  // Register fixed feature slots for quick-upload presets
  const { syncFeatures } = useSettings()
  syncFeatures()
})
</script>

<template>
  <SettingsPanel v-if="route === 'settings'" />
  <QuickUpload v-else-if="route.startsWith('quick-upload')" :enter-action="enterAction" />
  <MainUpload v-else-if="route === 'main'" @navigate="route = $event" />
  <div v-else-if="!route" class="empty-state">
    <p>Open ZTools and type a command:</p>
    <code>pb</code> <code>pb-settings</code>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 16px;
  color: var(--text-muted);
  font-size: 14px;
}
.empty-state p { margin: 0 0 12px; }
.empty-state code {
  background: var(--bg-secondary);
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 13px;
  margin: 0 4px;
}
</style>
