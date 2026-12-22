<!-- 业务来源与设备输入原语；仅更新选择，不访问设备目录或业务API。 -->
<template>
  <div class="business-data-source">
    <a-select :aria-label="t('common.businessDataSource.label')" :value="modelValue.dataSource" @update:value="changeSource">
      <a-select-option value="legacy">{{ t('common.businessDataSource.legacy') }}</a-select-option>
      <a-select-option value="http">{{ t('common.businessDataSource.http') }}</a-select-option>
    </a-select>
    <a-input v-if="modelValue.dataSource === 'http'" :placeholder="t('common.businessDataSource.equipment')" :aria-label="t('common.businessDataSource.equipment')" :maxlength="128" :value="modelValue.equipmentId" @update:value="changeEquipment" allow-clear />
    <span role="status">{{ notice }}</span>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
interface Selection {
  dataSource: 'legacy' | 'http'
  equipmentId: string
  valid: boolean
  ready: boolean
}
const props = defineProps({ modelValue: { type: Object as import('vue').PropType<Selection>, required: true } })
const emit = defineEmits<{ 'update:modelValue': [selection: Selection] }>()
const { t } = useI18n()
const notice = computed(() => !props.modelValue.valid ? t('common.businessDataSource.invalid')
  : props.modelValue.dataSource === 'legacy' ? t('common.businessDataSource.legacyNotice')
  : !props.modelValue.ready ? t('common.businessDataSource.chooseEquipment') : '')
const changeSource = (value: unknown) => {
  if (value === 'legacy' || value === 'http') emit('update:modelValue', { ...props.modelValue, dataSource: value })
}
const changeEquipment = (value: unknown) => {
  if (typeof value === 'string') emit('update:modelValue', { ...props.modelValue, equipmentId: value })
}
</script>
<style scoped>
.business-data-source { display:flex; flex-wrap:wrap; gap:12px; align-items:center; padding:16px 24px; }
.business-data-source :deep(.ant-select), .business-data-source :deep(.ant-input) { width:220px; max-width:100%; }
.business-data-source span { color:var(--text-secondary); font-size:13px; }
@media (max-width:768px) { .business-data-source { padding:16px; } }
</style>
