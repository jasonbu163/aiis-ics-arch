<!-- 新增、查看和字段编辑采用公共三段弹窗，逐班读取或填写工作内容。 -->
<template>
  <a-modal :open="visible" @cancel="close" :title="title" :closable="false" centered destroy-on-close
    width="min(720px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog schedule-dialog"
    :mask-closable="!saving" :keyboard="!saving" :after-close="() => emit('close')">
    <a-form ref="dialogForm" layout="vertical" @submit.prevent="save">
      <section v-if="mode === 'new'" class="dialog-section">
        <div class="dialog-form-grid">
          <a-form-item :label="t('scheduling.date')" required
            :validate-status="dateError ? 'error' : undefined" :help="dateError"><a-date-picker v-model:value="form.date" value-format="YYYY-MM-DD" /></a-form-item>
          <a-form-item :label="t('common.remark')"><a-input v-model:value="form.remark" :maxlength="500" /></a-form-item>
        </div>
        <p v-if="loading || version" class="schedule-dialog-note" data-effective-version>
          {{ loading ? t('scheduling.load') : version ? t('scheduling.versionForDate', { version: version.versionCode, name: version.name }) : t('scheduling.error.noVersion') }}
        </p>
      </section>
      <p v-else class="schedule-dialog-note">
        {{ t('scheduling.recordContext', { date: form.date, id: form.id, source: sourceLabel(form.source ?? '', t),
          version: form.versionId ? t('scheduling.versionContext', { version: form.versionId }) : '' }) }}
      </p>
      <section v-if="fieldsFor('record', form.items).length" class="dialog-section" data-record-fields>
        <h3 class="dialog-section__title">{{ t('scheduling.recordFields') }}</h3>
        <FieldValues prefix="record:" :errors="issues.record" v-model:items="form.items" :fields="fieldsFor('record', form.items)" :edit="mode !== 'view'" />
      </section>
      <section v-for="(slot, index) in form.shifts" :key="slot.shiftCode" class="dialog-section" :data-shift-section="slot.shiftCode"
        :data-issue="index === 0 && issues.empty ? 'empty' : undefined">
        <span v-if="index === 0 && issues.empty" class="validation-message">{{ t('scheduling.error.chooseSlot') }}</span>
        <a-checkbox v-if="mode === 'new'" v-model:checked="slot.included" :aria-label="t('scheduling.includeShift', { shift: slot.shiftName })">
          {{ slot.shiftName }}
        </a-checkbox>
        <h3 v-else class="dialog-section__title">{{ slot.shiftName }}</h3>
        <template v-if="mode !== 'new' || slot.included">
          <p class="schedule-slot-meta">
            {{ mode === 'new' ? range(slot) : (slot.startsAt ? cellTime(slot.startsAt) + ' – ' + cellTime(slot.endsAt ?? undefined) : t('scheduling.unknownTime')) }}
          </p>
          <a-form-item v-if="mode === 'new'" :label="t('scheduling.team')" required
            :data-issue="issues.teams.has(slot.shiftCode) ? slot.shiftCode + ':team' : undefined"
            :validate-status="issues.teams.has(slot.shiftCode) ? 'error' : undefined" :help="issues.teams.get(slot.shiftCode)">
            <a-select :value="slot.teamId ?? undefined" @update:value="value => slot.teamId = typeof value === 'number' ? value : null" :placeholder="t('common.pleaseSelect')">
              <a-select-option v-for="team in activeTeams" :key="team.id" :value="team.id">{{ team.teamName }}</a-select-option>
            </a-select>
          </a-form-item>
          <p v-else class="schedule-slot-meta">{{ slot.teamName ?? t('scheduling.teamUnconfirmed') }} · {{ t('scheduling.leader') }} {{ display(slot.leader) }}</p>
          <FieldValues v-if="fieldsFor('shift', slot.items).length" v-model:items="slot.items" :prefix="slot.shiftCode + ':field:'" :errors="issues.fields.get(slot.shiftCode) ?? {}"
            :fields="fieldsFor('shift', slot.items)" :edit="mode !== 'view'" />
        </template>
      </section>
      <p v-if="mode === 'view' && form.remark" class="schedule-value">{{ t('common.remark') }} · {{ form.remark }}</p>
    </a-form>
    <template #footer>
      <div class="core-dialog-footer">
        <div class="validation-message" aria-live="polite">
          <button v-if="issues.count" type="button" :title="t('scheduling.error.locate')" @click="locate(true)">
            {{ t('scheduling.error.issues', issues.count) }}
          </button>
          <span v-else-if="error" role="alert">{{ error }}</span>
        </div>
        <ActionButton @click="close" :disabled="saving">{{ t(mode === 'view' ? 'common.close' : 'common.cancel') }}</ActionButton>
        <ActionButton v-if="mode !== 'view'" variant="primary" :disabled="loading || (mode === 'new' && !version)" :loading="saving" @click="save">
          {{ t('common.save') }}
        </ActionButton>
      </div>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import type * as D from '@/app/scheduling/types'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import FieldValues from './FieldValues.vue'
import { cellTime, display, failureKey, fieldLabel, sourceLabel } from './format'
import { createRecord, getEffectiveConfig, listTeams, patchRecordFields } from '../api'

const props = defineProps({
  mode: { type: String as import('vue').PropType<'edit' | 'view' | 'new'>, required: true },
  record: { type: Object as import('vue').PropType<D.Entry | null>, default: null },
  date: { type: String, required: true },
  definitions: { type: Array as import('vue').PropType<D.Field[]>, required: true },
})
const emit = defineEmits<{ saved: [row: D.Entry | D.Created, created: boolean]; close: [] }>()
const { t, locale } = useI18n()
const visible = ref(true)
const error = ref('')
const loading = ref(false)
const saving = ref(false)
type ShiftDraft = Pick<D.ShiftSnapshot, 'shiftCode' | 'shiftName' | 'teamId' | 'items'> &
  Partial<Pick<D.ShiftSnapshot, 'teamName' | 'leader' | 'startsAt' | 'endsAt'>> &
  Partial<Pick<D.Shift, 'startTime' | 'endTime' | 'endDayOffset'>> & { included?: boolean }
type RecordDraft = Pick<D.Entry, 'date' | 'items'> & Partial<Pick<D.Entry, 'id' | 'source' | 'versionId'>> &
  { remark: string; shifts: ShiftDraft[] }
const form = ref<RecordDraft>(props.record ? {
  ...props.record, remark: props.record.remark ?? '', items: { ...props.record.items },
  shifts: props.record.shifts.map(slot => ({ ...slot, items: { ...slot.items } }))
} : { date: props.date, remark: '', items: {}, shifts: [] })
const title = computed(() => t('scheduling.' + ({ new: 'newRecord', view: 'recordDetail', edit: 'editRecord' })[props.mode]))
const effective = ref<D.Effective | null>(null)
const activeTeams = ref<D.Team[]>([])
const version = computed(() => effective.value?.version)
const range = (slot: ShiftDraft) => slot.startTime?.slice(0, 5) + '–'
  + (slot.endDayOffset ? t('scheduling.nextDay') + ' ' : '') + slot.endTime?.slice(0, 5)
const definitions = computed(() => props.mode === 'new' ? effective.value?.fields ?? [] : props.definitions)

const dialogForm = ref<{ $el: HTMLElement } | null>(null)
const attempted = ref(false)
const dateError = computed(() => props.mode === 'new' && !loading.value && !version.value && !error.value
  ? t('scheduling.error.noVersion') : undefined)
let lastIssue = ''

if (props.mode === 'new') {
  watch(() => form.value.date, async (date, _, onCleanup) => {
    let active = true
    onCleanup(() => { active = false })
    attempted.value = false
    form.value.shifts = []
    effective.value = null
    error.value = ''
    loading.value = Boolean(date)
    if (!date) return
    try {
      const [result, teams] = await Promise.all([getEffectiveConfig(date), listTeams()])
      if (!active) return
      effective.value = result
      activeTeams.value = teams.filter(team => team.status === 'active')
      form.value.shifts = result.shifts.map(slot => ({ ...slot, included: true, teamId: null, items: {} }))
    } catch {
      if (active) error.value = t('scheduling.error.load')
    } finally {
      if (active) loading.value = false
    }
  }, { immediate: true })
}

function fieldsFor(scope: string, items: D.Values) {
  return definitions.value.filter(field => field.valueScope === scope
    && (field.enabled || (props.mode === 'view' && Object.hasOwn(items, field.fieldKey))))
}

// 按班次分别校验同名字段，历史记录只校验本次改动的值。
const issues = computed(() => {
  const draft = form.value
  const creating = props.mode === 'new'
  const result = { count: 0, record: Object.create(null), fields: new Map<string, Record<string, string>>(), teams: new Map<string, string>(), empty: false }
  function validate(scope: string, items: D.Values, original?: D.Values, shift?: string) {
    const messages: Record<string, string> = Object.create(null)
    if (!attempted.value) return messages
    for (const field of fieldsFor(scope, items)) {
      const key = field.fieldKey
      if (!field.required || (!creating && items[key] === original?.[key])) continue
      if (String(items[key] ?? '').trim()) continue
      messages[key] = t(shift ? 'scheduling.error.shiftRequired' : 'scheduling.error.required',
        { shift, field: fieldLabel(field, locale.value) })
      result.count++
    }
    return messages
  }
  result.record = validate('record', draft.items, props.record?.items)
  for (const slot of draft.shifts) {
    if (creating && !slot.included) continue
    if (attempted.value && creating && !activeTeams.value.some(team => team.id === slot.teamId)) {
      result.teams.set(slot.shiftCode, t('scheduling.error.shiftTeam', { shift: slot.shiftName }))
      result.count++
    }
    const original = props.record?.shifts.find(row => row.shiftCode === slot.shiftCode)
    result.fields.set(slot.shiftCode, validate('shift', slot.items, original?.items, slot.shiftName))
  }
  result.empty = attempted.value && creating && !draft.shifts.some(slot => slot.included)
  if (result.empty) result.count++
  return result
})

async function locate(advance = false) {
  await nextTick()
  const root = dialogForm.value?.$el
  if (!root) return
  const invalid = [...root.querySelectorAll<HTMLElement>('[data-issue]')]
  const index = advance ? invalid.findIndex(el => el.dataset.issue === lastIssue) + 1 : 0
  const item = invalid[index] ?? invalid[0]
  if (!item) return
  lastIssue = item.dataset.issue ?? ''
  item.querySelector<HTMLElement>('input:not([disabled]),textarea:not([disabled])')?.focus({ preventScroll: true })
  const body = root.closest('.ant-modal-body')
  if (!body) return
  const bounds = body.getBoundingClientRect()
  const rect = item.getBoundingClientRect()
  if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
    body.scrollTop += rect.top - bounds.top - Math.max(8, (body.clientHeight - rect.height) / 2)
  }
}

function changedItems(current: D.Values, original: D.Values, scope: string) {
  return Object.fromEntries(fieldsFor(scope, current)
    .filter(field => current[field.fieldKey] !== original[field.fieldKey])
    .map(field => [field.fieldKey, current[field.fieldKey] === '' ? null : current[field.fieldKey]]))
}

function close() {
  if (!saving.value) visible.value = false
}

async function save() {
  if (props.mode === 'view' || saving.value || loading.value) return
  const draft = form.value
  const slots = props.mode === 'new' ? draft.shifts.filter(slot => slot.included) : draft.shifts
  error.value = ''
  if (props.mode === 'new' && !version.value) return
  attempted.value = true
  if (issues.value.count) return locate()
  saving.value = true
  try {
    let row: D.Entry | D.Created
    if (props.mode === 'new') {
      if (!version.value) return
      row = await createRecord({
        date: draft.date, remark: draft.remark || null, versionId: version.value.id,
        items: changedItems(draft.items, {}, 'record'),
        shifts: slots.map(({ shiftCode, teamId, items }) => {
          if (teamId == null) throw new Error('missing team')
          return { shiftCode, teamId, items: changedItems(items, {}, 'shift') }
        })
      })
    } else {
      const original = props.record
      if (!original || draft.id == null) return
      row = await patchRecordFields(draft.id, {
        items: changedItems(draft.items, original.items, 'record'),
        shifts: slots.map(({ shiftCode, items }, index: number) => ({
          shiftCode, items: changedItems(items, original.shifts[index].items, 'shift')
        })).filter(slot => Object.keys(slot.items).length)
      })
    }
    visible.value = false
    emit('saved', row, props.mode === 'new')
  } catch (fault) {
    error.value = t('scheduling.error.' + failureKey(fault))
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.validation-message { margin-inline-end: auto; align-self: center; color: var(--danger); text-align: start; overflow-wrap: anywhere; }
.validation-message button { padding: 4px 0; border: 0; background: transparent; color: inherit; cursor: pointer; text-decoration: underline; }

.schedule-slot-meta { margin: 5px 0 12px; color: var(--text-secondary); }
</style>
