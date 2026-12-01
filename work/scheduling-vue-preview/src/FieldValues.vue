<!-- 日排班与逐班明细复用同一字段定义，值由调用方传入。 -->
<template>
  <div v-if="edit" class="dialog-form-grid">
    <el-form-item v-for="field in fields" :key="field.fieldKey" :label="fieldLabel(field, locale)" :required="field.required"
      :class="{ 'schedule-field-full': field.multiline }">
      <el-input-number v-if="field.valueType === 'number'" :model-value="items[field.fieldKey]"
        :controls="false" @update:model-value="update(field, $event)" />
      <el-input v-else :model-value="items[field.fieldKey]" :type="field.multiline ? 'textarea' : 'text'"
        :rows="3" maxlength="2000" @update:model-value="update(field, $event)" />
    </el-form-item>
  </div>
  <dl v-else class="dialog-form-grid schedule-details">
    <div v-for="field in fields" :key="field.fieldKey" :class="{ 'schedule-field-full': field.multiline }">
      <dt>{{ fieldLabel(field, locale) }}</dt>
      <dd class="schedule-value">{{ display(items[field.fieldKey]) }}</dd>
    </div>
  </dl>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { display, fieldLabel } from './schedule'

const props = defineProps({
  items: { type: Object, required: true },
  fields: { type: Array, required: true },
  edit: { type: Boolean, default: false },
})
const emit = defineEmits(['update:items'])
const { locale } = useI18n()
const update = (field, value) => emit('update:items', { ...props.items, [field.fieldKey]: value })
</script>

<style scoped>
.schedule-field-full { grid-column: 1 / -1; }
.schedule-details { margin: 0; }
.schedule-details dt { color: var(--text-tertiary); }
</style>
