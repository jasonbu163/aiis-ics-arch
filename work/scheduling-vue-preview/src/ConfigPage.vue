<!-- 配置上卡仅负责切换。下卡按版次、班次、班组和自定义字段展示实际工作区。 -->
<template>
  <div class="page-layout schedule-layout schedule-stack">
    <BaseCard class="schedule-switch workspace-switch-card">
      <template #title>
        <el-radio-group v-model="workspace" class="card-action-segmented card-action-segmented--independent" :aria-label="t('schedule.config')">
          <el-radio-button v-for="option in workspaces" :key="option" :value="option">
            <ActionButton tag="span" :variant="workspace === option ? 'primary' : 'secondary'">
              {{ t('schedule.workspaces.' + option) }}
            </ActionButton>
          </el-radio-button>
        </el-radio-group>
      </template>
    </BaseCard>

    <BaseCard :title="t('schedule.sections.' + workspace)" :class="{ 'config-shift-card': workspace === 'slots' }">
      <template #actions>
        <div class="table-actions config-actions">
          <el-select v-if="workspace === 'slots'" v-model="versionId" size="large" class="config-version" :aria-label="t('schedule.version')">
            <el-option v-for="row in schedule.versions" :key="row.id" :value="row.id" :label="versionName(row)" />
          </el-select>
          <ActionButton variant="primary" :disabled="workspace === 'slots' && !!version.effectiveFrom"
            @click="open(workspaceEditors[workspace])">
            {{ t('common.add') }}
          </ActionButton>
          <el-tooltip :content="t('schedule.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ t('schedule.resetWidths') }}</ActionButton>
          </el-tooltip>
        </div>
      </template>
      <p v-if="workspace === 'versions'" class="config-note">{{ t('schedule.versionHint') }}</p>
      <p v-if="workspace === 'slots'" class="config-note">
        {{ t('schedule.slotHint', { count: enabledSlots(version).length }) }}
        <template v-if="version.effectiveFrom">{{ t('schedule.publishedHint') }}</template>
      </p>
      <p v-if="workspace === 'fields'" class="config-note">{{ t('schedule.fieldHint') }}</p>
      <ClientPaginatedTable :rows="rows" :reset-key="tableResetKey" v-slot="{ pageRows }">
        <el-table :key="workspace + ':' + columns.version.value" :data="pageRows" border stripe class="vibe-table"
          :empty-text="t('common.noData')" @header-dragend="columns.onHeaderDragEnd">
          <el-table-column v-for="[key, label, defaultWidth] in currentFields" :key="key" :prop="key"
            :label="t(label === 'status' ? 'common.status' : 'schedule.' + label)"
            :width="key === flexibleColumn && columns.widths[key] === defaultWidth ? undefined : columns.widths[key]"
            :min-width="key === flexibleColumn ? defaultWidth : 76" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag v-if="key === 'state'" :type="stateTone(revisionStatus(row))" size="small">{{ t('schedule.versionStatus.' + revisionStatus(row)) }}</el-tag>
              <el-tag v-else-if="key === 'status'" :type="row.status === 'active' ? 'success' : 'info'" size="small">
                {{ t('schedule.teamStatuses.' + row.status) }}
              </el-tag>
              <el-switch v-else-if="key === 'enabled' && workspace === 'slots'" v-model="row.enabled" :disabled="!!version.effectiveFrom" :aria-label="row.shiftName" />
              <span v-else>{{ cell(row, key) }}</span>
            </template>
          </el-table-column>
          <el-table-column :label="t('common.actions')" :width="workspace === 'versions' ? 222 : 112"
            fixed="right" :resizable="false">
            <template #default="{ row }">
              <div class="row-actions">
                <template v-if="workspace === 'versions'">
                  <ActionButton variant="row" @click="showSlots(row)">{{ t('schedule.' + (row.effectiveFrom ? 'viewSlots' : 'configureSlots')) }}</ActionButton>
                  <ActionButton v-if="row.effectiveFrom" variant="secondary" size="small" @click="open('copy', row)">{{ t('schedule.copyDraft') }}</ActionButton>
                  <ActionButton v-else variant="row" @click="open('version', row)">{{ t('common.edit') }}</ActionButton>
                  <ActionButton v-if="!row.effectiveFrom" variant="row" :disabled="!enabledSlots(row).length" @click="open('enable', row)">
                    {{ t('common.enable') }}
                  </ActionButton>
                  <ActionButton v-if="canStop(row)" variant="danger" size="small" @click="open('stop', row)">{{ t('schedule.stop') }}</ActionButton>
                </template>
                <ActionButton v-else-if="workspace !== 'slots' || !version.effectiveFrom" variant="row"
                  @click="open(workspaceEditors[workspace], row)">{{ t('common.edit') }}</ActionButton>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </ClientPaginatedTable>
    </BaseCard>

    <el-dialog v-model="dialog" :title="dialogTitle" :show-close="false" align-center destroy-on-close
      width="min(650px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog schedule-dialog"
      :close-on-click-modal="true">
      <el-alert v-if="error" :title="t('schedule.error.' + error)" role="alert" type="error" :closable="false" />
      <el-form label-position="top" @submit.prevent="save">
        <section v-if="mode === 'enable' || mode === 'stop'" class="dialog-section">
          <p class="schedule-dialog-note">{{ versionName(editing) }}</p>
          <el-form-item :label="t('schedule.' + (mode === 'enable' ? 'activeFrom' : 'disabledFrom'))" required>
            <el-input v-model="draft.date" type="date" />
          </el-form-item>
          <p class="schedule-subtle">{{ t('schedule.' + (mode === 'enable' ? 'activationNote' : 'stopNote')) }}</p>
        </section>
        <section v-else-if="mode === 'version' || mode === 'copy'" class="dialog-section">
          <el-form-item :label="t('schedule.versionName')" required><el-input v-model="draft.name" maxlength="40" /></el-form-item>
        </section>
        <section v-else-if="mode === 'slot'" class="dialog-section">
          <div class="dialog-form-grid">
            <el-form-item :label="t('schedule.slotName')" required><el-input v-model="draft.shiftName" maxlength="40" /></el-form-item>
            <el-form-item :label="t('schedule.slotCode')" required><el-input v-model="draft.shiftCode" :disabled="!!editing" maxlength="32" /></el-form-item>
            <el-form-item :label="t('common.startTime')" required><el-input v-model="draft.startTime" type="time" /></el-form-item>
            <el-form-item :label="t('common.endTime')" required><el-input v-model="draft.endTime" type="time" /></el-form-item>
          </div>
          <el-checkbox v-model="draft.nextDay">{{ t('schedule.nextDayEnd') }}</el-checkbox>
          <el-checkbox v-model="draft.enabled">{{ t('schedule.enabled') }}</el-checkbox>
        </section>
        <section v-else-if="mode === 'team'" class="dialog-section">
          <div class="dialog-form-grid">
            <el-form-item :label="t('schedule.teamName')" required><el-input v-model="draft.name" maxlength="50" /></el-form-item>
            <el-form-item :label="t('schedule.leader')"><el-input v-model="draft.leader" maxlength="50" /></el-form-item>
            <el-form-item :label="t('schedule.members')"><el-input-number v-model="draft.members" :min="0" :precision="0" /></el-form-item>
            <el-form-item :label="t('schedule.teamPhone')"><el-input v-model="draft.phone" type="tel" maxlength="20" /></el-form-item>
            <el-form-item :label="t('common.status')">
              <el-select v-model="draft.status">
                <el-option v-for="status in ['active', 'inactive']" :key="status" :value="status" :label="t('schedule.teamStatuses.' + status)" />
              </el-select>
            </el-form-item>
          </div>
        </section>
        <section v-else class="dialog-section">
          <div class="dialog-form-grid">
            <el-form-item :label="t('schedule.fieldKey')" required><el-input v-model="draft.fieldKey" :disabled="!!editing" maxlength="64" /></el-form-item>
            <el-form-item :label="t('schedule.fieldType')" required>
              <el-select v-model="draft.type" :disabled="!!editing">
                <el-option v-for="type in ['string', 'multiline', 'number']" :key="type" :value="type" :label="t('schedule.types.' + type)" />
              </el-select>
            </el-form-item>
            <el-form-item :label="t('schedule.labelZh')" required><el-input v-model="draft.labelZh" maxlength="120" /></el-form-item>
            <el-form-item :label="t('schedule.labelEn')" required><el-input v-model="draft.labelEn" maxlength="120" /></el-form-item>
          </div>
          <el-checkbox v-for="flag in ['enabled', 'required', 'showInList']" :key="flag" v-model="draft[flag]">{{ t('schedule.' + flag) }}</el-checkbox>
          <p class="schedule-subtle">{{ t('schedule.fieldScope') }} · {{ t('schedule.scopes.' + draft.valueScope) }}</p>
        </section>
      </el-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="dialog = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton :variant="mode === 'stop' ? 'danger' : 'primary'" @click="save">{{ submitLabel }}</ActionButton>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { businessDate, display, enabledSlots, fieldType, revisionStatus, schedule } from './schedule'

const { t } = useI18n()
const workspaceEditors = { versions: 'version', slots: 'slot', teams: 'team', fields: 'field' }
const workspaces = Object.keys(workspaceEditors)
const workspace = ref('versions')
const versionId = ref(2)
const version = computed(() => schedule.versions.find(item => item.id === versionId.value))
const versionName = row => 'V' + row.id + ' · ' + row.name
const specs = {
  versions: [['id', 'version', 76], ['name', 'versionName', 126], ['state', 'status', 91],
    ['effectiveFrom', 'activeFrom', 116], ['disabledFrom', 'disabledFrom', 116], ['enabledCount', 'enabledCount', 98]],
  slots: [['shiftName', 'slotName', 136], ['shiftCode', 'slotCode', 120], ['span', 'span', 180], ['enabled', 'enabled', 93]],
  teams: [['name', 'teamName', 156], ['leader', 'leader', 128], ['members', 'members', 86],
    ['phone', 'teamPhone', 145], ['status', 'status', 100]],
  fields: [['fieldKey', 'fieldKey', 140], ['labelZh', 'labelZh', 110], ['labelEn', 'labelEn', 145], ['valueType', 'fieldType', 95],
    ['valueScope', 'fieldScope', 104], ['enabled', 'enabled', 83], ['required', 'required', 83], ['showInList', 'showInList', 96]],
}
const currentFields = computed(() => specs[workspace.value])
const flexibleColumn = computed(() => ({ versions: 'name', slots: 'span', teams: 'name', fields: 'labelEn' })[workspace.value])
const rows = computed(() => workspace.value === 'slots' ? version.value.slots : schedule[workspace.value])
const tableResetKey = computed(() => workspace.value + ':' + (workspace.value === 'teams' ? rows.value.length : versionId.value))
const columns = computed(() => useTableColumnWidths('scheduling-preview.config.' + workspace.value,
  Object.fromEntries(currentFields.value.map(([key, , width]) => [key, { width, minWidth: key === flexibleColumn.value ? width : 76 }]))))
const stateTone = state => ['current', 'disabling'].includes(state) ? 'success' : state === 'pending' ? 'warning' : 'info'
const canStop = row => !row.disabledFrom && ['current', 'pending'].includes(revisionStatus(row))

function cell(row, key) {
  if (key === 'id') return 'V' + row.id
  if (key === 'enabledCount') return enabledSlots(row).length + ' / ' + row.slots.length
  if (key === 'span') return row.startTime + '–' + (row.endDayOffset ? t('schedule.nextDay') + ' ' : '') + row.endTime
  if (key === 'valueType') return t('schedule.types.' + fieldType(row))
  if (key === 'valueScope') return t('schedule.scopes.' + row.valueScope)
  if (typeof row[key] === 'boolean') return t('common.' + (row[key] ? 'yes' : 'no'))
  return display(row[key])
}

function showSlots(row) {
  versionId.value = row.id
  workspace.value = 'slots'
}

const dialog = ref(false)
const mode = ref('version')
const editing = ref(null)
const draft = ref({})
const error = ref('')
const dialogTitle = computed(() => t('schedule.' + ({
  version: editing.value ? 'editVersion' : 'newVersion', copy: 'copyDraft',
  slot: editing.value ? 'editSlot' : 'newSlot', field: editing.value ? 'editField' : 'addField',
  team: editing.value ? 'editTeam' : 'newTeam',
  enable: 'enableVersion', stop: 'disableVersion',
})[mode.value]))
const submitLabel = computed(() => mode.value === 'enable' || mode.value === 'stop'
  ? t('schedule.' + (mode.value === 'enable' ? 'confirmEnable' : 'confirmStop')) : t('common.save'))

function open(action, row = null) {
  mode.value = action
  editing.value = row
  error.value = ''
  if (action === 'enable') draft.value = { date: '2026-12-06' }
  else if (action === 'stop') draft.value = { date: row.effectiveFrom > businessDate ? row.effectiveFrom : businessDate }
  else if (action === 'copy') draft.value = { name: t('schedule.copyName', { name: row.name }) }
  else if (action === 'version') draft.value = { name: row?.name ?? '' }
  else if (action === 'slot') draft.value = row ? { ...row, nextDay: Boolean(row.endDayOffset) }
    : { shiftName: '', shiftCode: '', startTime: '', endTime: '', nextDay: false, enabled: true }
  else if (action === 'team') draft.value = { ...row, name: row?.name ?? '', leader: row?.leader ?? '',
    phone: row?.phone ?? '', members: row?.members ?? 0, status: row?.status ?? 'active' }
  else draft.value = row ? { ...row, type: fieldType(row) }
    : { fieldKey: '', labelZh: '', labelEn: '', type: 'string', valueScope: 'record', enabled: true, required: false, showInList: true }
  dialog.value = true
}

function saveVersion(input, row) {
  const name = input.name.trim()
  if (!name) return 'versionName'
  if (mode.value === 'version' && row) row.name = name
  else {
    const created = { id: schedule.versions.at(-1).id + 1, name, effectiveFrom: null, disabledFrom: null,
      slots: row?.slots.map(slot => ({ ...slot })) ?? [] }
    schedule.versions.push(created)
    showSlots(created)
  }
}

function saveDate(input, row) {
  if (!input.date) return 'date'
  if (mode.value === 'enable') {
    if (!enabledSlots(row).length) return 'chooseSlot'
    if (schedule.versions.some(item => item.effectiveFrom === input.date)) return 'duplicateDate'
    row.effectiveFrom = input.date
  } else {
    if (input.date < row.effectiveFrom || input.date < businessDate) return 'stopDate'
    row.disabledFrom = input.date
  }
}

function saveSlot(input, row) {
  const shiftName = input.shiftName.trim()
  if (!shiftName) return 'slotName'
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(input.shiftCode)) return 'slotCode'
  if (!row && version.value.slots.some(slot => slot.shiftCode === input.shiftCode)) return 'duplicateCode'
  if (!input.startTime || !input.endTime || (input.nextDay ? input.endTime > input.startTime : input.endTime <= input.startTime)) return 'slotTime'
  const { shiftCode, startTime, endTime, enabled } = input
  const slot = { shiftCode, shiftName, startTime, endTime, enabled, endDayOffset: input.nextDay ? 1 : 0 }
  if (row) Object.assign(row, slot)
  else version.value.slots.push(slot)
}

function saveTeam(input, row) {
  const name = input.name.trim()
  if (!name) return 'teamName'
  if (schedule.teams.some(team => team.id !== row?.id && team.name.toLowerCase() === name.toLowerCase())) return 'duplicateTeam'
  const members = input.members ?? 0
  if (!Number.isSafeInteger(members) || members < 0) return 'teamMembers'
  const team = { name, leader: input.leader.trim() || null, members, phone: input.phone.trim() || null, status: input.status }
  if (row) Object.assign(row, team)
  else schedule.teams.unshift({ id: Math.max(0, ...schedule.teams.map(team => team.id)) + 1, ...team })
}

function saveField(input, row) {
  const { fieldKey, type, valueScope, enabled, required, showInList } = input
  if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(fieldKey)) return 'fieldKey'
  if (!row && schedule.fields.some(field => field.fieldKey === fieldKey)) return 'duplicateField'
  const labelZh = input.labelZh.trim()
  const labelEn = input.labelEn.trim()
  if (!labelZh || !labelEn) return 'fieldLabel'
  const definition = { fieldKey, labelZh, labelEn, valueScope, enabled, required, showInList,
    valueType: type === 'number' ? 'number' : 'string', multiline: type === 'multiline' }
  if (row) Object.assign(row, definition)
  else schedule.fields.push(definition)
}

const writers = { version: saveVersion, copy: saveVersion, enable: saveDate, stop: saveDate,
  slot: saveSlot, team: saveTeam, field: saveField }

function save() {
  error.value = writers[mode.value](draft.value, editing.value) ?? ''
  if (!error.value) dialog.value = false
}
</script>

<style scoped>
.config-note { margin: 0 0 var(--space-md); color: var(--text-tertiary); font-size: 13px; }
.config-shift-card :deep(.base-card__actions) { max-width: 100%; margin-inline-start: auto; }
.config-actions { flex-wrap: wrap; }
.config-version { width: 184px; max-width: 100%; }
</style>
