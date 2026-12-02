<!-- 能耗配置管理的采样组目录、关键词筛选和双语维护。 -->
<template>
  <BaseCard :title="tr('title')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor()">{{ obs('add') }}</ActionButton>
        <el-tooltip :content="obs('resetWidths')" placement="top">
          <ActionButton @click="columns.reset()">{{ obs('resetWidthsButton') }}</ActionButton>
        </el-tooltip>
      </div>
    </template>
    <el-form class="sampling-group-toolbar" label-position="top" @submit.prevent="keyword = draft.trim().toLowerCase()">
      <el-form-item class="sampling-group-toolbar__keyword" :label="obs('configKeyword')">
        <el-input v-model="draft" clearable />
      </el-form-item>
      <el-form-item>
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ obs('search') }}</ActionButton>
          <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
        </div>
      </el-form-item>
    </el-form>
    <el-alert v-if="failed" :title="tr('loadFailed')" type="error" :closable="false" show-icon>
      <ActionButton size="small" @click="load">{{ obs('retry') }}</ActionButton>
    </el-alert>
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="keyword" v-slot="{ pageRows }">
      <el-table :key="columns.version.value" v-loading="loading" :data="pageRows" row-key="groupKey" border
        :empty-text="loading ? t('common.loading') : tr(rows.length ? 'noMatching' : 'empty')" @header-dragend="resizeColumn">
        <el-table-column prop="groupKey" :label="tr('key')" :min-width="columns.widths.groupKey" />
        <el-table-column prop="nameZh" :label="obs('nameZh')" :min-width="columns.widths.nameZh" />
        <el-table-column prop="nameEn" :label="obs('nameEn')" :min-width="columns.widths.nameEn" />
        <el-table-column prop="sortOrder" :label="t('energy.curves.sortOrder')" :min-width="columns.widths.sortOrder" />
        <el-table-column prop="enabled" :label="t('energy.curves.status')" :min-width="columns.widths.enabled">
          <template #default="{ row }">{{ t(row.enabled ? 'energy.curves.active' : 'energy.curves.inactive') }}</template>
        </el-table-column>
        <TableActionColumn :label="obs('actions')">
          <template #default="{ row }">
            <div class="row-actions">
              <ActionButton variant="row" size="small" :disabled="loading || saving" @click="openEditor(row)">{{ obs('edit') }}</ActionButton>
            </div>
          </template>
        </TableActionColumn>
      </el-table>
    </ClientPaginatedTable>
    <el-dialog v-model="dialog" :title="tr(editing ? 'editTitle' : 'addTitle')" align-center
      class="standard-form-dialog compact-form-dialog" width="min(560px, calc(100vw - 32px))"
      :show-close="false" :close-on-click-modal="true" :before-close="beforeClose">
      <el-form label-position="top" :disabled="saving" @submit.prevent="save">
        <el-alert v-if="lengthInvalid || issue" :title="tr(lengthInvalid ? 'lengthError' : issue)"
          type="error" :closable="false" show-icon />
        <section class="dialog-section">
          <div class="dialog-form-grid">
            <el-form-item :label="tr('key')"><el-input v-model="form.groupKey" :disabled="!!editing" /></el-form-item>
            <el-form-item :label="obs('nameZh')"><el-input v-model="form.nameZh" /></el-form-item>
            <el-form-item :label="obs('nameEn')"><el-input v-model="form.nameEn" /></el-form-item>
            <el-form-item :label="t('energy.curves.sortOrder')">
              <el-input-number v-model="form.sortOrder" :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" :precision="0" />
            </el-form-item>
            <el-form-item :label="obs('enabled')"><el-switch v-model="form.enabled" :aria-label="obs('enabled')" /></el-form-item>
          </div>
        </section>
      </el-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ obs('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="!valid" @click="save">{{ obs('save') }}</ActionButton>
        </div>
      </template>
    </el-dialog>
  </BaseCard>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createEnergySamplingGroup, energySamplingGroups, updateEnergySamplingGroup } from '../api/observations'

const { t } = useI18n()
const tr = key => t(`energy.samplingGroups.${key}`)
const obs = key => t(`energy.observation.${key}`)
const columns = useTableColumnWidths('energy.sampling-groups', {
  groupKey: { width: 150, minWidth: 120 }, nameZh: { width: 140, minWidth: 110 },
  nameEn: { width: 140, minWidth: 110 }, sortOrder: { width: 96, minWidth: 80 },
  enabled: { width: 106, minWidth: 96 }
})
const rows = ref([]), draft = ref(''), keyword = ref('')
const loading = ref(false), saving = ref(false), failed = ref(false), issue = ref('')
const dialog = ref(false), editing = ref(null)
const blank = () => ({ groupKey: '', nameZh: '', nameEn: '', sortOrder: 0, enabled: true })
const form = reactive(blank())
// 保留键及输入文本，按后端字符串规范化后的码点计数。
const stripName = value => value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '')
const names = computed(() => ({ nameZh: stripName(form.nameZh), nameEn: stripName(form.nameEn) }))
const lengthInvalid = computed(() => [...form.groupKey].length > 64
  || Object.values(names.value).some(name => [...name].length > 128))
const valid = computed(() => !lengthInvalid.value && form.groupKey && form.groupKey === form.groupKey.trim()
  && names.value.nameZh && names.value.nameEn && Number.isSafeInteger(form.sortOrder))
const visibleRows = computed(() => rows.value.filter(row =>
  [row.groupKey, row.nameZh, row.nameEn].some(value => value.toLowerCase().includes(keyword.value))
))

function resizeColumn(newWidth, oldWidth, column) {
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
function resetFilters() {
  draft.value = ''
  keyword.value = ''
}
function openEditor(row) {
  editing.value = row || null
  issue.value = ''
  Object.assign(form, row || blank())
  dialog.value = true
}
function beforeClose(done) {
  if (!saving.value) done()
}
async function load() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  try {
    rows.value = await energySamplingGroups()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
async function save() {
  if (!dialog.value || saving.value || !valid.value) return
  const { groupKey, sortOrder, enabled } = form
  const fields = { ...names.value, sortOrder, enabled }
  issue.value = ''
  saving.value = true
  try {
    if (editing.value) {
      const changes = Object.fromEntries(Object.entries(fields).filter(([key, value]) => editing.value[key] !== value))
      if (Object.keys(changes).length) await updateEnergySamplingGroup(groupKey, changes)
    } else {
      await createEnergySamplingGroup({ groupKey, ...fields })
    }
    dialog.value = false
    await load()
  } catch (error) {
    issue.value = error.response?.data?.errorCode === 'equipment_observation.configuration_conflict'
      ? 'conflict' : 'saveFailed'
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.sampling-group-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-xs) var(--space-md);
  margin: 0 calc(-1 * var(--space-lg)) var(--space-md);
  padding-inline: var(--space-lg);
  border-bottom: 1px solid var(--border-secondary);
}
.sampling-group-toolbar__keyword { flex: 1 1 180px; min-width: 0; }
</style>
