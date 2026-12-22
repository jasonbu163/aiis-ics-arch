<!-- 日排班与逐班明细复用同一字段定义，值由调用方传入。 -->
<template>
  <div v-if="edit" class="dialog-form-grid">
    <a-form-item v-for="field in fields" :key="field.fieldKey" :label="fieldLabel(field, locale)" :required="field.required"
      :data-issue="errors[field.fieldKey] ? prefix + field.fieldKey : undefined"
      :validate-status="errors[field.fieldKey] ? 'error' : undefined" :help="errors[field.fieldKey]"
      :class="{ 'schedule-field-full': field.multiline }">
      <a-input-number v-if="field.valueType === 'number'" :value="items[field.fieldKey] ?? undefined"
        :controls="false" @update:value="update(field, $event)" />
      <a-textarea v-else-if="field.multiline" :value="items[field.fieldKey] ?? undefined" :rows="3"
        :maxlength="2000" @update:value="update(field, $event)" />
      <a-input v-else :value="items[field.fieldKey] ?? undefined" :maxlength="2000" @update:value="update(field, $event)" />
    </a-form-item>
  </div>
  <dl v-else class="dialog-form-grid schedule-details pw-detail-fields">
    <div v-for="field in fields" :key="field.fieldKey" :class="{ 'schedule-field-full': field.multiline }">
      <dt>{{ fieldLabel(field, locale) }}</dt>
      <dd class="schedule-value">{{ display(items[field.fieldKey]) }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type * as D from '@/app/scheduling/types'
import { useI18n } from 'vue-i18n'
import { display, fieldLabel } from './format'

const props = defineProps({
  items: { type: Object as import('vue').PropType<D.Values>, required: true },
  fields: { type: Array as import('vue').PropType<D.Field[]>,  required: true },
  prefix: { type: String, required: true },
  errors: { type: Object as import('vue').PropType<Record<string, string>>, required: true },
  edit: { type: Boolean, default: false },
})
const emit = defineEmits<{ 'update:items': [items: D.Values] }>()
const { locale } = useI18n()
const update = (field: D.Field, value: unknown) => {
  if (value !== null && typeof value !== 'string' && typeof value !== 'number') return
  emit('update:items', { ...props.items, [field.fieldKey]: value })
}
</script>

<style scoped>
.schedule-field-full { grid-column: 1 / -1; }
.schedule-details { margin: 0; }
</style>
