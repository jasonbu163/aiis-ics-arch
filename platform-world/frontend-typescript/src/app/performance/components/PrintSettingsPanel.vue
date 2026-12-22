<!--
  文件路径: /frontend-typescript/src/app/performance/components/PrintSettingsPanel.vue
  功能描述: Performance 打印模板设置面板
  主要功能:
    - 设置纸张、方向、边距、字号和缩放
    - 设置标签区块显示开关
    - 国际化 (i18n) 支持
-->
<template>
  <div class="print-settings-panel">
    <section class="settings-section">
      <h3>{{ $t('performance.printSettings.layout') }}</h3>
      <div class="settings-grid">
        <a-form-item class="setting-field-wide" :label="$t('performance.printSettings.labelTitle')">
          <a-input :maxlength="40" :placeholder="$t('performance.common.productionLabel')" :value="template.title" @update:value="updateField('title', $event)" allow-clear />
        </a-form-item>

        <a-form-item :label="$t('performance.printSettings.paper')">
          <a-select :value="template.paper" @update:value="updateField('paper', $event)">
            <a-select-option v-for="option in paperOptions" :key="option.value" :value="option.value">{{ option.label }}</a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item :label="$t('performance.printSettings.orientation')">
          <a-radio-group :value="template.orientation" @update:value="updateField('orientation', $event)">
            <a-radio-button value="portrait">{{ $t('performance.printSettings.portrait') }}</a-radio-button>
            <a-radio-button value="landscape">{{ $t('performance.printSettings.landscape') }}</a-radio-button>
          </a-radio-group>
        </a-form-item>

        <a-form-item :label="$t('performance.printSettings.fontSize')">
          <a-input-number :min="9" :max="18" :step="1" :value="template.fontSize" @update:value="updateField('fontSize', $event)" />
        </a-form-item>

        <a-form-item :label="$t('performance.printSettings.scale')">
          <a-slider :min="70" :max="130" :step="5" :value="template.scale" @update:value="updateField('scale', $event)" />
        </a-form-item>
      </div>
    </section>

    <section class="settings-section">
      <h3>{{ $t('performance.printSettings.margin') }}</h3>
      <div class="margin-grid">
        <a-form-item v-for="item in marginItems" :key="item.key" :label="item.label">
          <a-input-number :min="0" :max="50" :step="1" :value="template.margin[item.key]" @update:value="updateMargin(item.key, $event)" />
        </a-form-item>
      </div>
    </section>

    <section class="settings-section">
      <h3>{{ $t('performance.printSettings.appearance') }}</h3>
      <a-form-item class="appearance-switch" :label="$t('performance.printSettings.enhancedStyle')">
        <a-switch :checked="template.appearance.enhanced" @update:checked="updateAppearance('enhanced', $event)" />
      </a-form-item>
    </section>

    <section class="settings-section">
      <h3>{{ $t('performance.printSettings.sections') }}</h3>
      <div class="section-switches">
        <a-checkbox v-for="section in sectionOptions" :key="section.key" :checked="template.sections[section.key]" @update:checked="updateSection(section.key, $event)">
          {{ section.label }}
        </a-checkbox>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { PrintTemplate } from '../utils/print-template'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  PRINT_SECTION_KEYS,
  getSectionTitle,
  normalizePrintTemplate
} from '@/app/performance/utils/print-template.ts'

const props = defineProps({
  modelValue: {
    type: Object as import('vue').PropType<PrintTemplate>,
    default: () => ({})
  }
})

const emit = defineEmits<{ 'update:modelValue': [template: PrintTemplate] }>()

const { t } = useI18n()

const template = computed(() => normalizePrintTemplate(props.modelValue))

const paperOptions = computed(() => [
  { label: 'A4', value: 'A4' },
  { label: 'A5', value: 'A5' },
  { label: t('performance.printSettings.labelPaper'), value: 'label' }
])

const marginItems = computed(() => [
  { key: 'top', label: t('performance.printSettings.marginTop') },
  { key: 'right', label: t('performance.printSettings.marginRight') },
  { key: 'bottom', label: t('performance.printSettings.marginBottom') },
  { key: 'left', label: t('performance.printSettings.marginLeft') }
] as const)

const sectionOptions = computed(() => PRINT_SECTION_KEYS.map(sectionKey => ({
  key: sectionKey,
  label: getSectionTitle(sectionKey, t)
})))

const emitTemplate = (nextTemplate: ReturnType<typeof normalizePrintTemplate>) => {
  emit('update:modelValue', normalizePrintTemplate(nextTemplate))
}

const updateField = (key: string, value: unknown) => {
  emitTemplate({
    ...template.value,
    [key]: value
  })
}

const updateMargin = (key: string, value: unknown) => {
  emitTemplate({
    ...template.value,
    margin: {
      ...template.value.margin,
      [key]: value
    }
  })
}

const updateAppearance = (key: string, value: unknown) => {
  emitTemplate({
    ...template.value,
    appearance: {
      ...template.value.appearance,
      [key]: Boolean(value)
    }
  })
}

const updateSection = (key: string, value: unknown) => {
  emitTemplate({
    ...template.value,
    sections: {
      ...template.value.sections,
      [key]: Boolean(value)
    }
  })
}
</script>

<style scoped>
.print-settings-panel {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.settings-section h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 650;
}

.settings-grid,
.margin-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.settings-grid :deep(.ant-form-item),
.margin-grid :deep(.ant-form-item) {
  margin-bottom: 0;
}

.settings-grid :deep(.ant-slider) {
  width: 100%;
}

.setting-field-wide {
  grid-column: 1 / -1;
}

.section-switches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
}

.section-switches :deep(.ant-checkbox-wrapper) {
  margin-right: 0;
}

.appearance-switch {
  margin-bottom: 0;
}

@media (max-width: 768px) {
  .settings-grid,
  .margin-grid,
  .section-switches {
    grid-template-columns: 1fr;
  }
}
</style>
