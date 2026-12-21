<!-- 同一 DB 的手工点批量录入窗口，显示地址占用并保留可修正的行。 -->
<template>
  <ElDialog
    :model-value="true" :title="title" :append-to-body="false"
    :close-on-click-modal="!local.busy" :close-on-press-escape="!local.busy" :show-close="!local.busy"
    width="min(820px, calc(100vw - 32px))" top="6vh" class="daa-name-dialog"
    @update:model-value="$event || emit('close')"
  >
    <div class="console-stack">
      <ElAlert v-if="local.manualPointUnknown || local.error === 'draft_conflict'" :title="local.manualPointUnknown ? t('plc.manualPoint.unknown') : local.label(local.error)" type="warning" :closable="false" show-icon>
        <p v-if="local.manualPointDifferences.length">{{ t('plc.manualPoint.differences', { rows: local.manualPointDifferences.join(', ') }) }}</p>
        <ConsoleActionButton label-key="plc.naming.reloadAfterUnknown" :disabled="local.busy" @click="reload" />
      </ElAlert>
      <ElAlert v-else-if="local.error && !local.manualPointRowError" :title="local.label(local.error)" type="error" :closable="false" show-icon />
      <ElForm label-position="top" :disabled="locked" @submit.prevent="saveRows">
        <fieldset v-for="(row, index) in rows" :key="row.key" class="manual-row">
          <legend>{{ t('plc.manualPoint.row', { row: index + 1 }) }}</legend>
          <div class="manual-fields">
            <ElFormItem :label="t('plc.naming.technicalName')" :error="nameError(row)">
              <ElInput v-model="row.name" maxlength="100" @input="clearRowError" />
            </ElFormItem>
            <ElFormItem :label="t('common.local.type')">
              <ElSelect v-model="row.type" append-to="#daa-feedback" @change="changeType(row)">
                <ElOption v-for="type in types" :key="type" :label="type" :value="type" />
              </ElSelect>
            </ElFormItem>
            <ElFormItem :label="t('plc.manualPoint.byteOffset')" :error="offsetError(row)">
              <ElInput v-model="row.offset" inputmode="numeric" @input="clearRowError" />
            </ElFormItem>
            <ElFormItem v-if="row.type === 'BOOL'" :label="t('common.local.bit')" :error="fieldError(row, 'bit')">
              <ElInput v-model="row.bit" inputmode="numeric" @input="clearRowError" />
            </ElFormItem>
            <ElFormItem v-if="row.type === 'STRING'" :label="t('plc.manualPoint.stringCapacity')" :error="fieldError(row, 'capacity')">
              <ElInput v-model="row.capacity" inputmode="numeric" @input="clearRowError" />
            </ElFormItem>
          </div>
          <ElAlert v-if="local.manualPointRowError?.row === index + 1" :title="rowFailure()" type="error" :closable="false" show-icon />
          <div class="manual-row-tools">
            <span>{{ occupancy(row) }}</span>
            <ConsoleActionButton label-key="plc.manualPoint.removeRow" :disabled="locked" @click="removeRow(index)" />
          </div>
        </fieldset>
        <ConsoleActionButton label-key="plc.manualPoint.addRow" :disabled="locked" @click="addRow" />
      </ElForm>
      <p class="daa-capability-note">{{ t('plc.manualPoint.addressHint') }}</p>
    </div>
    <template #footer><div class="console-action-group">
      <ConsoleActionButton label-key="common.local.cancelEdit" :disabled="local.busy" @click="emit('close')" />
      <ConsoleActionButton label-key="common.local.save" tone="primary" :disabled="locked || local.dirty || !rows.length || local.error === 'draft_conflict'" @click="saveRows" />
    </div></template>
  </ElDialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElAlert, ElDialog, ElForm, ElFormItem, ElInput, ElOption, ElSelect } from 'element-plus';
import { useI18n } from 'vue-i18n';
import ConsoleActionButton from '../../../components/console/ConsoleActionButton.vue';
import type { LocalConsole } from '../../../console/composables/useLocalAcquisitionConsole';

const props = defineProps<{ local: LocalConsole; scope: { dbId: string; db: string; plc: string; length: number; auto: boolean } }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const title = computed(() => t('plc.manualPoint.add') + ' · ' + t('plc.manualPoint.scope', props.scope));
const widths = { BOOL: 1, BYTE: 1, USINT: 1, CHAR: 1, WORD: 2, UINT: 2, INT: 2, DWORD: 4, UDINT: 4, DINT: 4, REAL: 4, LREAL: 8 };
type Kind = keyof typeof widths | 'STRING';
interface Entry { key: number; name: string; type: Kind; offset: string; bit: string; capacity: string; }
const types = [...Object.keys(widths), 'STRING'];
const rows = ref<Entry[]>([]);
const attempted = ref(false);
const locked = computed(() => props.local.busy || props.local.mutationUnknown);
let nextKey = 0;
function clearRowError() {
    if (props.local.manualPointRowError?.message === props.local.error) props.local.error = '';
    props.local.manualPointRowError = null;
}
function addRow() {
    clearRowError();
    rows.value.push({ key: nextKey++, name: '', type: 'LREAL', offset: '', bit: '', capacity: '' });
}
function removeRow(index: number) { rows.value.splice(index, 1); clearRowError(); }
function changeType(row: Entry) {
    if (row.type !== 'BOOL') row.bit = '';
    if (row.type !== 'STRING') row.capacity = '';
    clearRowError();
}
addRow();

function integer(raw: string) {
    const value = Number(raw);
    return /^\d+$/.test(raw) && Number.isSafeInteger(value) ? value : null;
}
function fieldError(row: Entry, field: 'bit' | 'capacity') {
    if (!attempted.value) return '';
    const value = integer(row[field]);
    const valid = value !== null && (field === 'bit' ? value <= 7 : value >= 1 && value <= 254);
    return valid ? '' : t('plc.manualPoint.' + (field === 'bit' ? 'invalidBit' : 'invalidCapacity'));
}
function size(row: Entry): number | null {
    if (row.type !== 'STRING') return widths[row.type];
    const capacity = integer(row.capacity);
    return capacity !== null && capacity >= 1 && capacity <= 254 ? capacity + 2 : null;
}
function nameError(row: Entry) {
    return attempted.value && !/^[A-Za-z_][A-Za-z0-9_]{0,99}$/.test(row.name) ? props.local.label('point_name_invalid') : '';
}
function offsetError(row: Entry) {
    if (!attempted.value) return '';
    const start = integer(row.offset);
    const width = size(row);
    if (start === null) return t('plc.manualPoint.integer');
    return width !== null && start + width > (props.scope.auto ? 65536 : props.scope.length)
        ? t('plc.manualPoint.range', { end: start + width, length: props.scope.length }) : '';
}
function occupancy(row: Entry) {
    const start = integer(row.offset);
    const width = size(row);
    if (start === null || width === null) return '';
    if (row.type === 'BOOL') {
        const bit = integer(row.bit);
        return bit !== null && bit <= 7 ? t('plc.manualPoint.bitUsage', { start, bit }) : '';
    }
    return t('plc.manualPoint.byteUsage', { start, last: start + width - 1 });
}
function rowFailure() {
    const failure = props.local.manualPointRowError;
    if (!failure) return '';
    if (failure.requiredLength !== undefined) return t('plc.manualPoint.range', { end: failure.requiredLength, length: props.scope.length });
    const reason = props.local.label(failure.message);
    if (failure.conflictRow) return t('plc.manualPoint.conflictRow', { reason, row: failure.conflictRow });
    if (!failure.conflictName) return reason;
    const point = t('plc.manualPoint.conflictPoint', { reason, name: failure.conflictName });
    if (failure.conflictFirstByte === undefined) return point;
    const start = failure.conflictFirstByte;
    const address = failure.conflictBit === undefined
        ? t('plc.manualPoint.byteUsage', { start, last: failure.conflictLastByte ?? start })
        : t('plc.manualPoint.bitUsage', { start, bit: failure.conflictBit });
    return point + ' ' + address;
}
async function reload() {
    await props.local.reload();
    if (props.local.notice === 'manual_point_found') emit('close');
    else props.local.editing = true;
}
async function saveRows() {
    if (locked.value || !rows.value.length || props.local.dirty || props.local.error === 'draft_conflict') return;
    clearRowError();
    attempted.value = true;
    if (rows.value.some(row => nameError(row) || offsetError(row) || (row.type === 'BOOL' && fieldError(row, 'bit'))
        || (row.type === 'STRING' && fieldError(row, 'capacity')))) return;
    const input = rows.value.map(row => ({
        name: row.name,
        dataType: row.type === 'STRING' ? 'STRING[' + integer(row.capacity) + ']' : row.type,
        byteOffset: Number(row.offset),
        ...(row.type === 'BOOL' ? { bitOffset: Number(row.bit) } : {}),
    }));
    if (await props.local.saveManualPoints({ dbId: props.scope.dbId, rows: input })) emit('close');
}
</script>

<style scoped>
.manual-row { min-width: 0; margin: 0 0 var(--agent-action-gap); padding: var(--agent-action-gap); border: 1px solid var(--el-border-color); border-radius: var(--el-border-radius-base); }
.manual-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0 var(--agent-action-gap); }
.manual-fields :deep(.el-form-item__error) { position: static; line-height: 1.4; }
.manual-row-tools { display: flex; align-items: center; justify-content: space-between; gap: var(--agent-action-gap); }
</style>
