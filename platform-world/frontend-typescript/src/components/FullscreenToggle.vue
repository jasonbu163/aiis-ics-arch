<!--
  文件路径: /frontend-typescript/src/components/FullscreenToggle.vue
  功能描述: 浏览器全屏切换，挂载时同步实际状态并监听全屏变化。
-->
<template>
  <button
    class="fullscreen-toggle"
    type="button"
    :aria-label="label"
    :title="label"
    :aria-disabled="!canToggle"
    @click="toggleFullscreen"
  >
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"
      stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <path v-if="isFullscreen" d="M3 7h4V3m10 4h-4V3M3 13h4v4m10-4h-4v4" />
      <path v-else d="M3 7V3h4m10 4V3h-4M3 13v4h4m10-4v4h-4" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const isFullscreen = ref(Boolean(document.fullscreenElement))
const entryFailed = ref(false)
const canToggle = computed(() => isFullscreen.value
  ? typeof document.exitFullscreen === 'function'
  : !entryFailed.value && document.fullscreenEnabled
    && typeof document.documentElement.requestFullscreen === 'function')
const label = computed(() => t(!canToggle.value ? 'common.fullscreenUnavailable'
  : isFullscreen.value ? 'common.exitFullscreen' : 'common.enterFullscreen'))

const syncFullscreen = () => {
  isFullscreen.value = Boolean(document.fullscreenElement)
  entryFailed.value = false
}

const toggleFullscreen = async () => {
  if (!canToggle.value) return

  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else {
      await document.documentElement.requestFullscreen()
    }
  } catch {
    if (!document.fullscreenElement) entryFailed.value = true
  }
}

onMounted(() => {
  syncFullscreen()
  document.addEventListener('fullscreenchange', syncFullscreen)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<style scoped>
.fullscreen-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  padding: 0;
  background: var(--card-bg);
  border: 1px solid var(--border-primary);
  border-radius: 999px;
  cursor: pointer;
  box-sizing: border-box;
  color: var(--text-secondary);
}

.fullscreen-toggle[aria-disabled="true"] {
  cursor: default;
  opacity: 0.55;
}

.fullscreen-toggle[aria-disabled="false"]:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.fullscreen-toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
</style>
