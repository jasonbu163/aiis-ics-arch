<!-- 文件路径: /frontend-typescript/src/components/navigation/ModuleNavigation.vue
     功能描述: 通用两级导航渲染；标题响应语言切换，图标未知或缺失时使用 Menu。 -->
<template>
  <a-sub-menu v-for="group in groups" :key="group.name">
    <template #title>
      <span class="module-nav-content">
        <span class="pw-icon"><component :is="iconFor(group.icon)" /></span>
        <span class="module-nav-label">{{ $t(group.titleKey) }}</span>
      </span>
    </template>
    <a-menu-item v-for="leaf in group.children" :key="leaf.path">
      <span class="module-nav-content">
        <span class="pw-icon"><component :is="iconFor(leaf.icon)" /></span>
        <span class="module-nav-label">{{ $t(leaf.titleKey) }}</span>
      </span>
    </a-menu-item>
  </a-sub-menu>
</template>

<script setup lang="ts">
import { navigationIcons } from './navigationIcons'
import { resolveNavigationIcon } from '@/app/moduleManifest'

defineProps({ groups: { type: Array as import('vue').PropType<import('@/app/moduleManifest').Registry['navigation']>, required: true } })
const iconFor = (name?: string) => resolveNavigationIcon(name, navigationIcons, navigationIcons.Menu)
</script>

<style scoped>
.module-nav-content { display: flex; align-items: center; gap: 9px; min-width: 0; }
.module-nav-content .pw-icon { flex: none; }
.module-nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
