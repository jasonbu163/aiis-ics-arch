<!-- 能耗配置字段的双语提示，沿用 PW 弹窗的 Tooltip 与 Escape 行为。 -->
<template>
  <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="hint">
    <span v-bind="$attrs" class="energy-field-help" role="img" tabindex="0" :aria-label="t('energy.fieldHelp.label', { label, hint })"
      @click.prevent.stop>
      <QuestionCircleOutlined aria-hidden="true" />
    </span>
  </a-tooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { QuestionCircleOutlined } from '@ant-design/icons-vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  label: { type: String, required: true },
  helpKey: { type: String, required: true }
})

const { t } = useI18n()
const hint = computed(() => t(`energy.fieldHelp.${props.helpKey}`))
</script>

<style scoped>
.energy-field-help {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  inline-size: 14px;
  block-size: 14px;
  margin-inline-start: 4px;
  border-radius: 50%;
  color: var(--text-secondary);
  cursor: help;
  line-height: 1;
  vertical-align: middle;
}
.energy-field-help:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
</style>
