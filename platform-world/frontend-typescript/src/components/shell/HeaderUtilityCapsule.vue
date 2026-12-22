<!--
  文件路径: /frontend-typescript/src/components/shell/HeaderUtilityCapsule.vue
  功能描述: 登录前后复用的顶部工具胶囊
  主要功能:
    - 统一展示当前时间、主题切换、全屏切换和语言切换
    - 支持登录页悬浮模式和主布局内联模式
    - 为登录后用户菜单预留插槽
-->
<template>
  <div :class="['header-utility-capsule', `header-utility-capsule--${variant}`]">
    <div v-if="variant === 'floating'" class="header-glass-surface" aria-hidden="true" />
    <CurrentTime data-topbar-control />
    <ThemeToggle data-topbar-control />
    <FullscreenToggle data-topbar-control />
    <LangSwitch data-topbar-control />
    <slot />
  </div>
</template>

<script setup lang="ts">
import CurrentTime from '@/components/CurrentTime.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import FullscreenToggle from '@/components/FullscreenToggle.vue'
import LangSwitch from '@/components/LangSwitch.vue'

defineProps({
  variant: {
    type: String,
    default: 'floating'
  }
})
</script>

<style scoped>
.header-utility-capsule {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

.header-utility-capsule--floating {
  --topbar-radius: 27px;
  position: absolute;
  top: 10px;
  right: 20px;
  z-index: 10;
  padding: 11px 13px;
  border-radius: var(--topbar-radius);
  isolation: isolate;
}

@media (max-width: 768px) {
  .header-utility-capsule--floating {
    --topbar-radius: 22px;
    position: relative;
    inset: auto;
    align-self: stretch;
    margin-bottom: 20px;
    justify-content: center;
    gap: 8px;
    padding-inline: 9px;
  }

  .header-utility-capsule--inline {
    width: 100%;
    justify-content: space-between;
    gap: 8px;
  }
}
</style>
