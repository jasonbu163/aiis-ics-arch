<!-- 质量字段定义表单。已定义字段的键、类型和单位固定。 -->
<template>
  <div class="quality-field-form">
    <section class="dialog-section">
      <h3 class="dialog-section__title">{{ label('definition') }}</h3>
      <dl v-if="readonly" class="dialog-form-grid pw-detail-fields">
        <div v-for="row in definitionRows" :key="row.key">
          <dt>{{ label(row.key) }}</dt><dd>{{ row.value || label('emptyValue') }}</dd>
        </div>
      </dl>
      <div v-else class="dialog-form-grid">
        <a-form-item :label="label('name')" v-bind="errorField?.('name')">
          <a-input :disabled="disabled || !isNew" :maxlength="64" v-model:value="field.name" v-bind="errorControl?.('name')" />
        </a-form-item>
        <a-form-item :label="label('type')" v-bind="errorField?.('type')">
          <a-select :disabled="disabled || !isNew" v-model:value="field.type" v-pw-error-control="errorControl?.('type') ?? {}">
            <a-select-option v-for="type in types" :key="type" :value="type">{{ label(type) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="label('labelZh')" v-bind="errorField?.('labelZh')">
          <a-input :disabled="disabled" :maxlength="128" v-model:value="field.labels['zh-CN']" v-bind="errorControl?.('labelZh')" />
        </a-form-item>
        <a-form-item :label="label('labelEn')" v-bind="errorField?.('labelEn')">
          <a-input :disabled="disabled" :maxlength="128" v-model:value="field.labels['en-US']" v-bind="errorControl?.('labelEn')" />
        </a-form-item>
        <a-form-item v-if="field.type === 'link'" :label="label('linkText')" v-bind="errorField?.('linkText')">
          <a-input :disabled="disabled" :placeholder="label('linkPlaceholder')" :maxlength="128" :value="field.linkText ?? undefined" @update:value="field.linkText = String($event)" v-bind="errorControl?.('linkText')" />
        </a-form-item>
        <a-form-item :label="label('unit')" v-bind="errorField?.('unit')">
          <a-input :disabled="disabled || !isNew" :maxlength="64" :value="field.unit ?? undefined" @update:value="field.unit = String($event)" v-bind="errorControl?.('unit')" />
        </a-form-item>
      </div>
    </section>
    <section class="dialog-section">
      <h3 class="dialog-section__title">{{ label('usage') }}</h3>
      <dl v-if="readonly" class="dialog-form-grid pw-detail-fields">
        <div v-for="key in toggles" :key="key">
          <dt>{{ label(key) }}</dt><dd>{{ label(field[key] ? 'yes' : 'no') }}</dd>
        </div>
        <div><dt>{{ label('order') }}</dt><dd>{{ field.order }}</dd></div>
      </dl>
      <div v-else class="dialog-form-grid">
        <a-form-item v-for="key in toggles" :key="key">
          <a-checkbox :disabled="disabled" v-model:checked="field[key]">{{ label(key) }}</a-checkbox>
        </a-form-item>
        <a-form-item :label="label('order')" v-bind="errorField?.('order')">
          <a-input-number :disabled="disabled" :min="0" :max="65535" :precision="0" v-model:value="field.order" v-bind="errorControl?.('order')" />
        </a-form-item>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { QualityField } from '../types'
import { vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const field = defineModel<QualityField>({ required: true })
defineProps({ isNew: Boolean, disabled: Boolean, readonly: Boolean, errorField: Function, errorControl: Function })
const { t } = useI18n()
const label = (key: string) => t(`quality.localFields.${key}`)
const types = ['string', 'number', 'boolean', 'link']
const toggles = ['enabled', 'visible', 'editable', 'isNullable'] as const
const definitionRows = computed(() => [
  { key: 'name', value: field.value.name },
  { key: 'type', value: label(field.value.type) },
  { key: 'labelZh', value: field.value.labels['zh-CN'] },
  { key: 'labelEn', value: field.value.labels['en-US'] },
  ...(field.value.type === 'link' ? [{ key: 'linkText', value: field.value.linkText }] : []),
  { key: 'unit', value: field.value.unit }
])
</script>
