<!--
  文件路径: /frontend-typescript/src/components/common/ActionButton.vue
  功能描述: 通用操作按钮组件，统一页面级、卡片级与表格行内按钮语义
  主要功能:
    - 提供 primary / secondary / refresh / row / danger / success / warning 语义
    - 统一大按钮与小按钮两档尺寸
    - 避免页面重复定义按钮高度、圆角、间距与字号
-->
<template>
  <span v-if="$attrs.tag === 'span'" :class="buttonClass"><slot /></span>
  <a-button v-else v-bind="$attrs" :disabled="disabled" :loading="loading" :title="title" :aria-label="ariaLabel" @click="$emit('click', $event)" :type="antType" :html-type="htmlType || nativeType || 'button'" :danger="variant === 'danger'" :class="buttonClass">
    <slot />
  </a-button>
</template>

<script setup lang="ts">
import { computed, type PropType } from 'vue'

defineEmits<{ click: [event: MouseEvent] }>()
const props = defineProps({
  disabled: Boolean, loading: Boolean, title: String, ariaLabel: String,
  htmlType: { type: String as PropType<'button' | 'submit' | 'reset'>, validator: value => ['button', 'submit', 'reset'].includes(String(value)) },
  nativeType: { type: String as PropType<'button' | 'submit' | 'reset'>, validator: value => ['button', 'submit', 'reset'].includes(String(value)) },
  variant: {
    type: String,
    default: 'secondary',
    validator: (value) => ['primary', 'secondary', 'refresh', 'row', 'danger', 'success', 'warning'].includes(String(value))
  },
  size: {
    type: String,
    default: 'large',
    validator: (value) => ['large', 'small'].includes(String(value))
  }
})

const antType = computed(() => {
  if (props.variant === 'primary') return 'primary'
  if (props.variant === 'danger' && props.size === 'small') return 'text'
  return undefined
})

const resolvedSize = computed(() => {
  if (props.variant === 'row') return 'small'
  return props.size
})

const buttonClass = computed(() => ['action-button', `action-button--${props.variant}`, `action-button--${resolvedSize.value}`])
</script>
