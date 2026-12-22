<!--
  文件路径: /frontend-typescript/src/components/ThemeToggle.vue
  功能描述: 主题切换组件 (日间/夜间模式)
  主要功能:
    - 切换日间极简模式和夜间工业模式
    - 持久化主题设置
    - 平滑过渡动画
-->
<template>
  <button
    type="button"
    class="theme-toggle"
    :class="{ 'is-dark': isDark }"
    :aria-label="$t('common.darkTheme')"
    :aria-pressed="isDark"
    @click="toggleTheme"
    :title="isDark ? $t('common.switchToLight') : $t('common.switchToDark')"
  >
    <span aria-hidden="true" class="pw-icon" :style="{ fontSize: (20) + 'px' }">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.4 15.4A8.5 8.5 0 0 1 8.6 3.6a8.6 8.6 0 1 0 11.8 11.8Z" /></svg>
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useThemeStore } from '@/store/theme'

const themeStore = useThemeStore()
const isDark = computed(() => themeStore.isDark)

const toggleTheme = () => {
  themeStore.toggleTheme()
}
</script>

<style scoped>
.theme-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  padding: 0;
  height: 44px;
  border: 1px solid var(--border-primary);
  border-radius: 999px;
  background: var(--card-bg);
  color: var(--text-secondary);
  cursor: pointer;
  box-sizing: border-box;
  transition: all var(--transition-normal);
  user-select: none;
}

.theme-toggle:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

.theme-toggle.is-dark {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-on-solid);
}

.theme-toggle.is-dark:hover {
  background: var(--primary-light);
  border-color: var(--primary-light);
  color: var(--primary-on-solid);
}
.theme-toggle.is-dark:active {
  background: var(--primary-dark);
  border-color: var(--primary-dark);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
</style>
