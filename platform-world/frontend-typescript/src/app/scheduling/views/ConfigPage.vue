<!-- 配置上卡仅负责切换。下卡按版次、班次、班组和自定义字段展示实际工作区。 -->
<template>
  <div ref="configView" class="page-layout schedule-layout schedule-stack">
    <BaseCard class="schedule-switch workspace-switch-card">
      <template #title>
        <a-radio-group v-model:value="workspace" class="card-action-segmented card-action-segmented--independent" :aria-label="t('scheduling.config')">
          <a-radio-button v-for="option in workspaces" :key="option" :value="option">
            {{ t('scheduling.workspaces.' + option) }}
          </a-radio-button>
        </a-radio-group>
      </template>
    </BaseCard>

    <PwListCard :title="t('scheduling.sections.' + workspace)" :class="{ 'config-shift-card': workspace === 'slots' }">
      <template #actions>
        <div class="table-actions config-actions">
          <a-select v-if="workspace === 'slots'" v-model:value="versionId" size="large" class="config-version" :aria-label="t('scheduling.version')">
            <a-select-option v-for="row in versions" :key="row.id" :value="row.id">{{ versionName(row) }}</a-select-option>
          </a-select>
          <ActionButton v-if="canConfigure" variant="primary" :disabled="workspace === 'slots' && (!version || !!version.effectiveFrom)"
            @click="open(workspaceEditors[workspace])">
            {{ t('common.add') }}
          </ActionButton>
          <a-tooltip v-if="workspace === 'slots'" :title="t('scheduling.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ t('scheduling.resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
      </template>
      <template #tools>
        <div class="config-tools">
          <p v-if="workspace === 'versions'" class="config-note">{{ t('scheduling.versionHint') }}</p>
          <p v-if="workspace === 'slots'" class="config-note">
            {{ t('scheduling.slotHint', { count: version?.enabledShifts ?? 0 }) }}
            <template v-if="version?.effectiveFrom">{{ t('scheduling.publishedHint') }}</template>
          </p>
          <p v-if="workspace === 'fields'" class="config-note">{{ t('scheduling.fieldHint') }}</p>
          <a-tooltip v-if="workspace !== 'slots'" :title="t('scheduling.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton size="small" @click="columns.reset">{{ t('scheduling.resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
      </template>
      <a-alert v-if="loadError" type="error" show-icon :message="t('scheduling.error.load')" />
      <ClientPaginatedTable :rows="rows" :reset-key="tableResetKey" v-slot="{ pageRows }">
        <a-table :loading="loading" :key="workspace + ':' + columns.version.value" :data-source="pageRows"
          :row-key="configRowKey" bordered :pagination="false" :scroll="{ x: 'max-content' }"
          class="vibe-table pw-table-striped pw-list-table"
          @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column v-for="[key, label, defaultWidth] in currentFields" :key="key" :data-index="key"
            :title="t(label === 'status' ? 'common.status' : 'scheduling.' + label)"
            :width="key === flexibleColumn && columns.widths[key] === defaultWidth ? undefined : columns.widths[key]"
            :min-width="key === flexibleColumn ? defaultWidth : 76" ellipsis :resizable="key !== flexibleColumn || columns.widths[key] !== defaultWidth">
            <template #default="{ record: row }">
              <a-tag v-if="key === 'state'" :color="stateTone(revisionStatus(row))">{{ t('scheduling.versionStatus.' + revisionStatus(row)) }}</a-tag>
              <a-tag v-else-if="key === 'status'" :color="row.status === 'active' ? 'success' : 'default'">
                {{ t('scheduling.teamStatuses.' + row.status) }}
              </a-tag>
              <a-switch v-else-if="canConfigure && key === 'enabled' && workspace === 'slots'" :checked="row.enabled" :disabled="!!version?.effectiveFrom" @change="setShiftEnabled(row, $event)" :aria-label="row.shiftName" />
              <a-tooltip v-else-if="key === 'versionCode'" :title="row.versionCode" :trigger="['hover', 'focus']">
                <span class="schedule-version-code" tabindex="0"
                  :style="{ '--version-column-width': columns.widths.versionCode + 'px' }">{{ row.versionCode }}</span>
              </a-tooltip>
              <span v-else>{{ cell(row, key) }}</span>
            </template>
          </a-table-column>
          <a-table-column :title="t('common.actions')" :width="actionWidth(workspace)" fixed="right" align="right" class-name="pw-action-column">
            <template #default="{ record: row }">
              <div v-measure-action="workspace" class="pw-action-cell"><div class="row-actions">
                <template v-if="canConfigure && workspace === 'versions'">
                  <ActionButton variant="secondary" size="small" @click="showSlots(row)">{{ t('scheduling.' + (row.effectiveFrom ? 'viewSlots' : 'configureSlots')) }}</ActionButton>
                  <ActionButton v-if="row.effectiveFrom" variant="secondary" size="small" @click="open('copy', row)">{{ t('scheduling.copyDraft') }}</ActionButton>
                  <ActionButton v-else variant="row" @click="open('version', row)">{{ t('common.edit') }}</ActionButton>
                  <ActionButton v-if="!row.effectiveFrom" variant="success" :disabled="!row.enabledShifts" @click="open('enable', row)">
                    {{ t('common.enable') }}
                  </ActionButton>
                  <ActionButton v-if="canStop(row)" variant="danger" size="small" @click="open('stop', row)">{{ t('scheduling.stop') }}</ActionButton>
                </template>
                <ActionButton v-else-if="canConfigure && (workspace !== 'slots' || !version?.effectiveFrom)" variant="row"
                  @click="open(workspaceEditors[workspace], row)">{{ t('common.edit') }}</ActionButton>
              </div></div>
            </template>
          </a-table-column>
        </a-table>
      </ClientPaginatedTable>
    </PwListCard>

    <a-modal :open="dialog && canConfigure" @cancel="close" :title="dialogTitle" :closable="false" centered destroy-on-close
      width="min(650px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog schedule-dialog"
      :mask-closable="!saving" :keyboard="!saving">
      <a-alert v-if="error" :message="t('scheduling.error.' + error)" show-icon type="error" :closable="false" />
      <a-form layout="vertical" @submit.prevent="save">
        <section v-if="mode === 'enable' || mode === 'stop'" class="dialog-section">
          <p class="schedule-dialog-note">{{ versionName(editing) }}</p>
          <a-form-item :label="t('scheduling.' + (mode === 'enable' ? 'activeFrom' : 'disabledFrom'))" required>
            <a-date-picker v-model:value="draft.date" value-format="YYYY-MM-DD" />
          </a-form-item>
          <p class="schedule-subtle">{{ t('scheduling.' + (mode === 'enable' ? 'activationNote' : 'stopNote')) }}</p>
        </section>
        <section v-else-if="mode === 'version' || mode === 'copy'" class="dialog-section">
          <a-form-item :label="t('scheduling.versionCode')" required><a-input v-model:value="draft.versionCode" :maxlength="50" /></a-form-item>
          <a-form-item :label="t('scheduling.versionName')" required><a-input v-model:value="draft.name" :maxlength="100" /></a-form-item>
        </section>
        <section v-else-if="mode === 'slot'" class="dialog-section">
          <div class="dialog-form-grid">
            <a-form-item :label="t('scheduling.slotName')" required><a-input v-model:value="draft.shiftName" :maxlength="100" /></a-form-item>
            <a-form-item :label="t('scheduling.slotCode')" required><a-input v-model:value="draft.shiftCode" :disabled="!!editing" :maxlength="32" /></a-form-item>
            <a-form-item :label="t('common.startTime')" required><a-time-picker v-model:value="draft.startTime" format="HH:mm" value-format="HH:mm:ss" /></a-form-item>
            <a-form-item :label="t('common.endTime')" required><a-time-picker v-model:value="draft.endTime" format="HH:mm" value-format="HH:mm:ss" /></a-form-item>
          </div>
          <a-form-item :label="t('scheduling.sortOrder')"><a-input-number v-model:value="draft.sortOrder" :min="0" :precision="0" /></a-form-item>
          <a-checkbox v-model:checked="draft.nextDay">{{ t('scheduling.nextDayEnd') }}</a-checkbox>
          <a-checkbox v-model:checked="draft.enabled">{{ t('scheduling.enabled') }}</a-checkbox>
        </section>
        <section v-else-if="mode === 'team'" class="dialog-section">
          <div class="dialog-form-grid">
            <a-form-item :label="t('scheduling.teamName')" required><a-input v-model:value="draft.teamName" :maxlength="50" /></a-form-item>
            <a-form-item :label="t('scheduling.leader')"><a-input :value="draft.leader ?? undefined" @update:value="value => draft.leader = String(value)" :maxlength="50" /></a-form-item>
            <a-form-item :label="t('scheduling.members')"><a-input-number v-model:value="draft.members" :min="0" :precision="0" /></a-form-item>
            <a-form-item :label="t('scheduling.teamPhone')"><a-input :value="draft.phone ?? undefined" @update:value="value => draft.phone = String(value)" type="tel" :maxlength="20" /></a-form-item>
            <a-form-item :label="t('common.status')">
              <a-select v-model:value="draft.status">
                <a-select-option v-for="status in ['active', 'inactive']" :key="status" :value="status">{{ t('scheduling.teamStatuses.' + status) }}</a-select-option>
              </a-select>
            </a-form-item>
          </div>
        </section>
        <section v-else class="dialog-section">
          <div class="dialog-form-grid">
            <a-form-item :label="t('scheduling.fieldKey')" required><a-input v-model:value="draft.fieldKey" :disabled="!!editing" :maxlength="64" /></a-form-item>
            <a-form-item :label="t('scheduling.fieldType')" required>
              <a-select v-model:value="draft.type" :disabled="!!editing">
                <a-select-option v-for="type in ['string', 'multiline', 'number']" :key="type" :value="type">{{ t('scheduling.types.' + type) }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item :label="t('scheduling.labelZh')" required><a-input v-model:value="draft.labelZh" :maxlength="120" /></a-form-item>
            <a-form-item :label="t('scheduling.labelEn')" required><a-input v-model:value="draft.labelEn" :maxlength="120" /></a-form-item>
          </div>
          <a-checkbox v-for="flag in (['enabled', 'required', 'showInList'] as const)" :key="flag" v-model:checked="draft[flag]">{{ t('scheduling.' + flag) }}</a-checkbox>
          <div class="dialog-form-grid">
            <a-form-item :label="t('scheduling.fieldScope')" required>
              <a-select v-model:value="draft.valueScope" :disabled="!!editing"
                :options="['record', 'shift'].map(value => ({ value, label: t('scheduling.scopes.' + value) }))" />
            </a-form-item>
            <a-form-item :label="t('scheduling.sortOrder')"><a-input-number v-model:value="draft.sortOrder" :min="0" :precision="0" /></a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="close" :disabled="saving">{{ t('common.cancel') }}</ActionButton>
          <ActionButton :variant="mode === 'stop' ? 'danger' : 'primary'" :loading="saving" @click="save">{{ submitLabel }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import type * as D from '@/app/scheduling/types'
import { useUserStore } from '@/store/user'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import PwListCard from '@/components/common/PwListCard.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'
import ActionButton from '@/components/common/ActionButton.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { VERSION_COLUMN_MIN, versionColumnWidth } from './versionColumnWidth'
import { display, failureKey, fieldType, revisionStatus, today } from './format'
import {
  activateVersion, addField, addShift, addTeam, addVersion, copyVersion, disableVersion,
  listFields, listShifts, listTeams, listVersions, toggleShift, updateField, updateShift, updateTeam, updateVersion
} from '../api'

const { t, locale } = useI18n()
const user = useUserStore()
const canConfigure = computed(() => user.hasCapability('scheduling.config'))
const { actionWidth, vMeasureAction } = useTableActionColumn()
const workspaceEditors = { versions: 'version', slots: 'slot', teams: 'team', fields: 'field' } as const
const workspaces = Object.keys(workspaceEditors).filter((key): key is keyof typeof workspaceEditors => Object.hasOwn(workspaceEditors, key))
const workspace = ref<keyof typeof workspaceEditors>('versions')
const configView = ref<HTMLElement | null>(null)
const measuredVersionWidth = ref(VERSION_COLUMN_MIN)
const versionId = ref<number>()
const versions = ref<D.Version[]>([])
const slots = ref<D.Shift[]>([])
const teams = ref<D.Team[]>([])
const fields = ref<D.Field[]>([])
const version = computed(() => versions.value.find(item => item.id === versionId.value))
const versionName = (row: Partial<Pick<D.Version, 'name' | 'versionCode'>> | null | undefined) => row ? row.versionCode + ' · ' + row.name : ''
const loading = ref(false)
const loadError = ref(false)
const refresh = ref(0)
watch([workspace, versionId, refresh], async ([section, selected], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  loading.value = true
  loadError.value = false
  try {
    if (section === 'versions' || section === 'slots') {
      const values = await listVersions()
      if (!active) return
      versions.value = values
      if (selected == null && values.length) versionId.value = values.at(-1)?.id
      if (section === 'slots') {
        slots.value = []
        if (selected != null) {
          const shifts = await listShifts(selected)
          if (active) slots.value = shifts
        }
      }
    } else if (section === 'teams') {
      const values = await listTeams()
      if (active) teams.value = values
    } else {
      const values = await listFields()
      if (active) fields.value = values
    }
  } catch {
    if (active) loadError.value = true
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

const specs: Record<keyof typeof workspaceEditors, [string, string, number][]> = {
  versions: [['versionCode', 'version', VERSION_COLUMN_MIN], ['name', 'versionName', 126], ['state', 'status', 91],
    ['effectiveFrom', 'activeFrom', 116], ['disabledFrom', 'disabledFrom', 116], ['enabledCount', 'enabledCount', 98]],
  slots: [['shiftName', 'slotName', 136], ['shiftCode', 'slotCode', 120], ['span', 'span', 180], ['enabled', 'enabled', 93]],
  teams: [['teamName', 'teamName', 156], ['leader', 'leader', 128], ['members', 'members', 86],
    ['phone', 'teamPhone', 145], ['status', 'status', 100]],
  fields: [['fieldKey', 'fieldKey', 140], ['labelZh', 'labelZh', 110], ['labelEn', 'labelEn', 145], ['valueType', 'fieldType', 95],
    ['valueScope', 'fieldScope', 104], ['enabled', 'enabled', 83], ['required', 'required', 83], ['showInList', 'showInList', 96]],
}
const currentFields = computed(() => workspace.value === 'versions'
  ? specs.versions.map<[string, string, number]>(([key, label, width]) => [key, label, key === 'versionCode' ? measuredVersionWidth.value : width])
  : specs[workspace.value])
const textContext = document.createElement('canvas').getContext('2d')
watch([configView, versions, workspace, locale], (_, __, onCleanup) => {
  if (!configView.value || !textContext || workspace.value !== 'versions') return
  let active = true
  onCleanup(() => { active = false })
  const measure = () => {
    if (!active) return
    const view = configView.value
    if (!view) return
    const font = (element: Element | null) => {
      const style = getComputedStyle(element ?? view)
      return `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    }
    textContext.font = font(view.querySelector('.schedule-version-code'))
    const widths = versions.value.map(row => textContext.measureText(row.versionCode).width)
    textContext.font = font(view.querySelector('thead th'))
    widths.push(textContext.measureText(t('scheduling.version')).width)
    measuredVersionWidth.value = versionColumnWidth(widths)
  }
  measure()
  document.fonts.ready.then(measure)
}, { flush: 'post' })
const flexibleColumn = computed(() => ({ versions: 'name', slots: 'span', teams: 'teamName', fields: 'labelEn' })[workspace.value])
const rows = computed(() => ({ versions, slots, teams, fields })[workspace.value].value)
type Row = Partial<Omit<D.Version, 'status'> & D.Shift & Omit<D.Team, 'status'> & D.Field> &
  { id: number; status?: D.Version['status'] | D.Team['status'] }
type Draft = Partial<Row> & { date?: string; type?: string; nextDay?: boolean }
const configRowKey = (row: Row) => row.id ?? row.shiftCode ?? row.fieldKey
const tableResetKey = computed(() => workspace.value + ':' + (workspace.value === 'teams' ? rows.value.length : versionId.value))
const columns = computed(() => useTableColumnWidths('scheduling.config.' + workspace.value,
  Object.fromEntries(currentFields.value.map(([key, , width]) => [key, { width, minWidth: key === flexibleColumn.value ? width : 76 }]))))
const stateTone = (state: string) => ['current', 'disabling'].includes(state) ? 'success' : state === 'pending' ? 'warning' : 'default'
const canStop = (row: D.Version) => !row.disabledFrom && ['current', 'pending'].includes(revisionStatus(row))

function cell(row: Row, key: string) {
  if (key === 'enabledCount') return row.enabledShifts + ' / ' + row.totalShifts
  if (key === 'span') return row.startTime?.slice(0, 5) + '–' + (row.endDayOffset ? t('scheduling.nextDay') + ' ' : '') + row.endTime?.slice(0, 5)
  if (key === 'valueType') return t('scheduling.types.' + fieldType(row))
  if (key === 'valueScope') return t('scheduling.scopes.' + row.valueScope)
  if (typeof Reflect.get(row, key) === 'boolean') return t('common.' + (Reflect.get(row, key) ? 'yes' : 'no'))
  return display(Reflect.get(row, key))
}

function showSlots(row: { id: number }) {
  versionId.value = row.id
  workspace.value = 'slots'
}

const dialog = ref(false)
type Mode = 'version' | 'copy' | 'enable' | 'stop' | 'team' | 'field' | 'slot'
const mode = ref<Mode>('version')
const editing = ref<Row | null>(null)
const draft = ref<Draft>({})
const error = ref('')
const saving = ref(false)
const dialogTitle = computed(() => t('scheduling.' + ({
  version: editing.value ? 'editVersion' : 'newVersion', copy: 'copyDraft',
  slot: editing.value ? 'editSlot' : 'newSlot', field: editing.value ? 'editField' : 'addField',
  team: editing.value ? 'editTeam' : 'newTeam',
  enable: 'enableVersion', stop: 'disableVersion',
})[mode.value]))
const submitLabel = computed(() => mode.value === 'enable' || mode.value === 'stop'
  ? t('scheduling.' + (mode.value === 'enable' ? 'confirmEnable' : 'confirmStop')) : t('common.save'))

function open(action: Mode, row: Row | null = null) {
  mode.value = action
  editing.value = row
  error.value = ''
  if (action === 'enable' || action === 'stop') draft.value = { date: today() }
  else if (action === 'copy') draft.value = { versionCode: '', name: t('scheduling.copyName', { name: row?.name }) }
  else if (action === 'version') draft.value = { name: row?.name ?? '', versionCode: row?.versionCode ?? '' }
  else if (action === 'slot') draft.value = row ? { ...row, nextDay: Boolean(row.endDayOffset) }
    : { shiftName: '', shiftCode: '', startTime: '', endTime: '', nextDay: false, enabled: true, sortOrder: 0 }
  else if (action === 'team') draft.value = { teamName: row?.teamName ?? '', leader: row?.leader ?? '',
    phone: row?.phone ?? '', members: row?.members ?? 0, status: row?.status ?? 'active' }
  else draft.value = row ? { ...row, type: fieldType(row) }
    : { fieldKey: '', labelZh: '', labelEn: '', type: 'string', valueScope: 'record', enabled: true,
      required: false, showInList: true, sortOrder: 0 }
  dialog.value = true
}

function close() {
  if (!saving.value) dialog.value = false
}

async function setShiftEnabled(row: Row, enabled: unknown) {
  if (!canConfigure.value) return
  try {
    await toggleShift(row.id, Boolean(enabled))
    refresh.value++
  } catch {
    loadError.value = true
  }
}

function validate(input: Draft) {
  if (['stop', 'enable'].includes(mode.value)) return !input.date ? 'date' : ''
  if (['version', 'copy'].includes(mode.value)) return !input.name?.trim() ? 'versionName'
    : !/^[A-Za-z][A-Za-z0-9_.-]{0,49}$/.test(input.versionCode ?? '') ? 'versionCode' : ''
  if (mode.value === 'slot') return !input.shiftName?.trim() ? 'slotName'
    : !/^[A-Za-z][A-Za-z0-9_.-]{0,49}$/.test(input.shiftCode ?? '') ? 'slotCode'
      : !input.startTime || !input.endTime || (!input.nextDay && input.endTime <= input.startTime) ? 'slotTime' : ''
  if (mode.value === 'team') return !input.teamName?.trim() ? 'teamName' : ''
  return !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(input.fieldKey ?? '') ? 'fieldKey'
    : !input.labelZh?.trim() || !input.labelEn?.trim() ? 'fieldLabel' : ''
}

async function send(input: Draft, row: Row | null) {
  if (['enable', 'stop', 'copy'].includes(mode.value) && !row) return
  switch (mode.value) {
    case 'enable': return row && input.date && activateVersion(row.id, input.date)
    case 'stop': return row && input.date && disableVersion(row.id, input.date)
    case 'copy':
    case 'version': {
      const { versionCode, name } = input
      if (!versionCode || !name) throw new Error('Incomplete version')
      const data = { versionCode, name }
      if (mode.value === 'copy') return row && copyVersion(row.id, data)
      return row ? updateVersion(row.id, { ...data, remark: row.remark }) : addVersion(data)
    }
    case 'slot': {
      const { shiftCode, shiftName, startTime, endTime, enabled, nextDay, sortOrder } = input
      if (!shiftCode || !shiftName || !startTime || !endTime || versionId.value == null) throw new Error('Incomplete shift')
      const data: D.ShiftInput = { shiftCode, shiftName, startTime, endTime, enabled, endDayOffset: nextDay ? 1 : 0, sortOrder: sortOrder ?? 0 }
      return row ? updateShift(row.id, data) : addShift(versionId.value, data)
    }
    case 'team': {
      const { teamName, status } = input
      if (!teamName || (status !== 'active' && status !== 'inactive')) throw new Error('Incomplete team')
      const data: D.TeamInput = { teamName, status, leader: input.leader?.trim() || null, phone: input.phone?.trim() || null, members: input.members ?? 0 }
      return row ? updateTeam(row.id, data) : addTeam(data)
    }
    case 'field': {
      const { fieldKey, labelZh, labelEn, type, valueScope, enabled, required, showInList, sortOrder } = input
      if (!fieldKey || !labelZh || !labelEn || !valueScope) throw new Error('Incomplete field')
      const data: D.FieldInput = { fieldKey, labelZh, labelEn, valueScope, enabled, required, showInList, sortOrder: sortOrder ?? 0,
        valueType: type === 'number' ? 'number' : 'string', multiline: type === 'multiline' }
      return row ? updateField(row.id, data) : addField(data)
    }
  }
}

async function save() {
  if (!canConfigure.value) return
  if (saving.value) return
  const input = draft.value
  const row = editing.value
  error.value = validate(input)
  if (error.value) return
  saving.value = true
  try {
    const result = await send(input, row)
    if ((mode.value === 'copy' || (mode.value === 'version' && !row)) && result && typeof result === 'object' && 'id' in result && typeof result.id === 'number') showSlots({ id: result.id })
    refresh.value++
    dialog.value = false
  } catch (fault) {
    error.value = failureKey(fault)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.schedule-version-code {
  display: block;
  max-inline-size: calc(var(--version-column-width) - 26px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.config-tools { display: flex; align-items: center; justify-content: flex-end; gap: 8px; width: 100%; }
.config-note { margin: 0 auto 0 0; color: var(--text-secondary); font-size: 13px; }
.config-shift-card :deep(.base-card__actions) { max-width: 100%; margin-inline-start: auto; }
.config-actions { flex-wrap: nowrap; }
@media (max-width: 650px) { .config-actions { flex-wrap: wrap; } }
.config-version { width: 184px; max-width: 100%; }
</style>
