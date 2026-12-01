<!-- 新增、查看和字段编辑采用公共三段弹窗，逐班读取或填写工作内容。 -->
<template>
  <el-dialog v-model="visible" :title="title" :show-close="false" align-center destroy-on-close
    width="min(720px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog schedule-dialog"
    :close-on-click-modal="true" @closed="emit('close')">
    <el-alert v-if="error" :title="error" role="alert" type="error" :closable="false" />
    <el-form label-position="top" @submit.prevent="save">
      <section v-if="mode === 'new'" class="dialog-section">
        <div class="dialog-form-grid">
          <el-form-item :label="t('schedule.date')" required><el-input v-model="form.date" type="date" /></el-form-item>
          <el-form-item :label="t('common.remark')"><el-input v-model="form.remark" maxlength="500" /></el-form-item>
        </div>
        <p class="schedule-dialog-note" data-effective-version>
          {{ version ? t('schedule.versionForDate', { version: version.id, name: version.name }) : t('schedule.error.noVersion') }}
        </p>
      </section>
      <p v-else class="schedule-dialog-note">
        {{ t('schedule.recordContext', { date: form.date, id: form.id, source: t('schedule.source.' + form.source),
          version: form.ruleVersionId ? t('schedule.versionContext', { version: form.ruleVersionId }) : '' }) }}
      </p>
      <section v-if="fieldsFor('record', form.items).length" class="dialog-section" data-record-fields>
        <h3 class="dialog-section__title">{{ t('schedule.recordFields') }}</h3>
        <FieldValues v-model:items="form.items" :fields="fieldsFor('record', form.items)" :edit="mode !== 'view'" />
      </section>
      <section v-for="slot in form.slots" :key="slot.shiftCode" class="dialog-section" :data-shift-section="slot.shiftCode">
        <el-checkbox v-if="mode === 'new'" v-model="slot.included" :aria-label="t('schedule.includeShift', { shift: slot.shiftName })">
          {{ slot.shiftName }}
        </el-checkbox>
        <h3 v-else class="dialog-section__title">{{ slot.shiftName }}</h3>
        <template v-if="mode !== 'new' || slot.included">
          <p class="schedule-slot-meta">
            {{ mode === 'new' ? range(slot) : (slot.startsAt ? cellTime(slot.startsAt) + ' – ' + cellTime(slot.endsAt) : t('schedule.unknownTime')) }}
          </p>
          <el-form-item v-if="mode === 'new'" :label="t('schedule.team')" required>
            <el-select v-model="slot.teamId" :placeholder="t('common.pleaseSelect')">
              <el-option v-for="team in activeTeams" :key="team.id" :value="team.id" :label="team.name" />
            </el-select>
          </el-form-item>
          <p v-else class="schedule-slot-meta">{{ slot.teamName ?? t('schedule.teamUnconfirmed') }} · {{ t('schedule.leader') }} {{ display(slot.leader) }}</p>
          <FieldValues v-if="fieldsFor('shift', slot.items).length" v-model:items="slot.items"
            :fields="fieldsFor('shift', slot.items)" :edit="mode !== 'view'" />
        </template>
      </section>
      <p v-if="mode === 'view' && form.remark" class="schedule-value">{{ t('common.remark') }} · {{ form.remark }}</p>
    </el-form>
    <template #footer>
      <div class="core-dialog-footer">
        <ActionButton @click="visible = false">{{ t(mode === 'view' ? 'common.close' : 'common.cancel') }}</ActionButton>
        <ActionButton v-if="mode !== 'view'" variant="primary" :disabled="mode === 'new' && !version" @click="save">
          {{ t('common.save') }}
        </ActionButton>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import FieldValues from './FieldValues.vue'
import { appendRecord, cellTime, copyRecord, display, effectiveVersion, enabledFields, enabledSlots, fieldLabel, schedule } from './schedule'

const props = defineProps({
  mode: { type: String, required: true },
  record: { type: Object, default: null },
  date: { type: String, required: true },
})
const emit = defineEmits(['saved', 'close'])
const { t, locale } = useI18n()
const visible = ref(true)
const error = ref('')
const form = ref(props.record ? copyRecord(props.record) : { date: props.date, remark: '', items: {}, slots: [] })
const title = computed(() => t('schedule.' + ({ new: 'newRecord', view: 'recordDetail', edit: 'editRecord' })[props.mode]))
const version = computed(() => effectiveVersion(form.value.date))
const activeTeams = computed(() => schedule.teams.filter(team => team.status === 'active'))
const range = slot => slot.startTime + '–' + (slot.endDayOffset ? t('schedule.nextDay') + ' ' : '') + slot.endTime

if (props.mode === 'new') {
  watch(version, current => {
    form.value.slots = enabledSlots(current).map(slot => ({ ...slot, included: true, teamId: null, items: {} }))
    error.value = ''
  }, { immediate: true })
}

function fieldsFor(scope, items) {
  return props.mode === 'view'
    ? schedule.fields.filter(field => field.valueScope === scope && (field.enabled || items[field.fieldKey] != null))
    : enabledFields(scope)
}

function requiredField(scope, items) {
  return enabledFields(scope).find(field => field.required &&
    (items[field.fieldKey] == null || String(items[field.fieldKey]).trim() === ''))
}

function save() {
  if (props.mode === 'view') return
  const draft = form.value
  const slots = props.mode === 'new' ? draft.slots.filter(slot => slot.included) : draft.slots
  if (props.mode === 'new') {
    if (!version.value) { error.value = t('schedule.error.noVersion'); return }
    if (!slots.length) { error.value = t('schedule.error.chooseSlot'); return }
    if (slots.some(slot => !activeTeams.value.some(team => team.id === slot.teamId))) {
      error.value = t('schedule.error.chooseTeam')
      return
    }
  }
  const missing = requiredField('record', draft.items) ?? slots.map(slot => requiredField('shift', slot.items)).find(Boolean)
  if (missing) {
    error.value = t('schedule.error.required', { field: fieldLabel(missing, locale.value) })
    return
  }
  const record = props.mode === 'new' ? appendRecord({ ...draft, slots }, version.value) : props.record
  if (props.mode === 'edit') Object.assign(record, { items: draft.items, slots })
  visible.value = false
  emit('saved', record, props.mode === 'new')
}
</script>

<style scoped>
.schedule-slot-meta { margin: 5px 0 12px; color: var(--text-secondary); }
</style>
