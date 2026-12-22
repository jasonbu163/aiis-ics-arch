<!-- 计划与实绩列表的本地字段管理弹窗。 -->
<template>
  <a-modal :title="t(`${kind}.workflow.fieldSettings`)" width="calc(100% - 32px)" destroy-on-close class="standard-form-dialog task-field-config-dialog" :open="open" mask-closable centered @cancel="open = false" :footer="null">
    <TaskFieldEditor :kind="kind" :module="kind" :api="api" @cancel="open = false" @saved="closeAfterSave" @deleted="emit('saved')" />
  </a-modal>
</template>

<script setup lang="ts">
import type { FieldApi } from '../types'
import { useI18n } from 'vue-i18n'
import TaskFieldEditor from './TaskFieldEditor.vue'

defineProps<{kind:string; api:FieldApi}>()
const { t } = useI18n()
const open = defineModel({ type: Boolean, default: false })
const emit = defineEmits<{ saved: [] }>()

function closeAfterSave() {
  open.value = false
  emit('saved')
}
</script>

<style scoped>
/* 宽表弹窗保留标准外壳，但独立限制尺寸和内部滚动。 */
:global(.standard-form-dialog.task-field-config-dialog.ant-modal) { max-width: min(1400px, calc(100vw - 32px)); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; }
:global(.standard-form-dialog.task-field-config-dialog .ant-modal-header) { flex: 0 0 auto; }
:global(.standard-form-dialog.task-field-config-dialog .ant-modal-body) { min-height: 0; overflow-y: auto; }
@media (max-width: 600px) {
  :global(.standard-form-dialog.task-field-config-dialog .ant-modal-header) { min-height: 64px; padding: 20px 24px; }
  :global(.standard-form-dialog.task-field-config-dialog .ant-modal-body) { padding: 16px; }
}
</style>
