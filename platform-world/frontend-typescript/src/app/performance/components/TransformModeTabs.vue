<!--
  文件路径: /frontend-typescript/src/app/performance/components/TransformModeTabs.vue
  功能描述: 实绩分卷 / 合卷模式切换控件
  主要功能:
    - 提供 split 与 merge 两个稳定模式
    - 通过 v-model 向工作台同步当前 transform 类型
-->
<template>
  <div class="transform-mode-tabs">
    <a-radio-group :value="modelValue" @update:value="changeMode($event)">
      <a-radio-button value="split">{{ $t('performance.splitWorkbench.modes.split') }}</a-radio-button>
      <a-radio-button value="merge">{{ $t('performance.splitWorkbench.modes.merge') }}</a-radio-button>
    </a-radio-group>
  </div>
</template>

<script setup lang="ts">
defineProps({
  modelValue: {
    type: String as import('vue').PropType<'split' | 'merge'>,
    required: true,
    validator: (value) => typeof value === 'string' && ['split', 'merge'].includes(value)
  }
})

const emit = defineEmits<{ 'update:modelValue': [mode: 'split' | 'merge'] }>()
function changeMode(value: unknown) {
  if (value === 'split' || value === 'merge') emit('update:modelValue', value)
}
</script>

<style scoped>
.transform-mode-tabs {
  display: flex;
  align-items: center;
  min-width: 0;
}
</style>
