<script setup lang="ts">
import { watch } from 'vue'

const props = defineProps<{
  enterAction: any
}>()

// Quick upload logic will be implemented in Phase 5
watch(() => props.enterAction, (action) => {
  if (!action?.payload) return
  // Placeholder: will handle upload + show result
  console.log('Quick upload triggered:', action.code, action.type)
})
</script>

<template>
  <div class="quick-upload">
    <p v-if="enterAction?.payload">Processing upload...</p>
    <p v-else>Uploading...</p>
  </div>
</template>
