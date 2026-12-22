<!-- 设备观察配置分类、筛选、列表和表单。 -->
<template>
  <div class="page-layout config-page">
    <BaseCard class="workspace-switch-card">
      <template #title>
        <a-radio-group name="equipment-config-workspace" class="card-action-segmented card-action-segmented--independent" :aria-label="tr('management')" @update:value="selectTab" :value="active">
          <a-radio-button v-for="item in tabs" :key="item" :value="item">{{ tr(item + 'Config') }}</a-radio-button>
        </a-radio-group>
      </template>
    </BaseCard>
    <BaseCard :title="tr(active + 'Config')">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="saving || loading || failed" @click="open(active, undefined, $event)">{{ tr('add') }}</ActionButton>
        </div>
      </template>
      <a-form class="config-toolbar pw-card-tools" @submit.prevent="search" layout="vertical">
        <a-form-item v-if="active === 'group' || active === 'card'" :label="tr(active === 'group' ? 'category' : 'page')">
          <a-select :placeholder="tr('allConfigs')" v-model:value="draft.scope" allow-clear>
            <a-select-option v-for="page in pages" :key="page.value" :value="page.value">{{ t(page.label) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="active === 'slot'" :label="tr('target')">
          <a-select :placeholder="tr('allConfigs')" v-model:value="draft.target" allow-clear>
            <a-select-option value="latest">{{ tr('latest') }}</a-select-option><a-select-option value="history">{{ tr('historyTarget') }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="active === 'metric' || active === 'slot'" :label="tr('group')">
          <a-select :placeholder="tr('allConfigs')" v-model:value="draft.scope" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="group in groupRows" :key="group.groupKey" :value="group.groupKey" :label="group.groupKey">{{ group.groupKey }}</a-select-option>
          </a-select>
        </a-form-item>
        <div class="config-toolbar__tail">
          <a-form-item :label="tr('configKeyword')"><a-input v-model:value="draft.keyword" allow-clear /></a-form-item>
          <a-form-item class="config-toolbar__actions">
            <div class="table-actions">
              <ActionButton variant="primary" html-type="submit">{{ tr('search') }}</ActionButton>
              <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
            </div>
          </a-form-item>
        </div>
      </a-form>
      <div class="pw-list-toolbar">
        <a-tooltip placement="top" :title="tr('resetWidths')">
          <ActionButton size="small" @click="columnsByTab[active].reset()">{{ tr('resetWidthsButton') }}</ActionButton>
        </a-tooltip>
      </div>
      <a-alert v-if="failed" type="error" show-icon :closable="false" :message="tr('loadFailed')">
        <template #action>
          <ActionButton v-if="active === 'source'" size="small" @click="load">{{ tr('retryLoad') }}</ActionButton>
        </template>
      </a-alert>
      <div v-else class="config-table"  :aria-busy="loading">
        <ClientPaginatedTable :rows="visibleRows" :reset-key="active + ':' + JSON.stringify(submitted[active])" v-slot="{ pageRows }">
          <a-table ref="tableRef" v-if="active === 'group'" :key="'group:' + groupColumns.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => groupColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :width="columnWidth('groupKey')" :min-width="140" :title="t('equipment.observation.key')" data-index="groupKey" :resizable="true" />
            <a-table-column :width="columnWidth('category')" :min-width="110" :title="t('equipment.observation.category')" data-index="category" :resizable="true" />
            <a-table-column :min-width="groupColumnsDefinitions.nameZh.minWidth" :title="t('equipment.observation.nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true" />
            <a-table-column :min-width="groupColumnsDefinitions.nameEn.minWidth" :title="t('equipment.observation.nameEn')" data-index="nameEn" :width="columnWidth('nameEn')" :resizable="true" />
            <a-table-column :width="columnWidth('enabled')" :min-width="100" :title="t('equipment.observation.enabled')" data-index="enabled" :resizable="true">
              <template #default="{ text }">{{ text }}</template>
            </a-table-column>
            <a-table-column :title="t('equipment.observation.actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)"><template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
              <div class="row-actions"><ActionButton size="small" variant="row" @click="open('group', row, $event)">{{ t('equipment.observation.edit') }}</ActionButton></div>
            </div></template></a-table-column>
          </a-table>
          <a-table ref="tableRef" v-else-if="active === 'metric'" :key="'metric:' + metricColumns.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => metricColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :min-width="metricColumnsDefinitions.metricKey.minWidth" :title="t('equipment.observation.key')" data-index="metricKey" :width="columnWidth('metricKey')" :resizable="true" />
            <a-table-column :width="columnWidth('sourceGroupKey')" :min-width="110" :title="t('equipment.observation.group')" data-index="sourceGroupKey" :resizable="true" />
            <a-table-column :min-width="metricColumnsDefinitions.nameZh.minWidth" :title="t(locale.startsWith('en') ? 'equipment.observation.nameEn' : 'equipment.observation.nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true">
              <template #default="{ record: row }">{{ locale.startsWith('en') ? row.nameEn : row.nameZh }}</template>
            </a-table-column>
            <a-table-column :width="columnWidth('valueType')" :min-width="90" :title="t('equipment.observation.type')" data-index="valueType" :resizable="true" />
            <a-table-column :width="columnWidth('unit')" :min-width="80" :title="t('equipment.observation.unit')" data-index="unit" :resizable="true" />
            <a-table-column :title="t('equipment.observation.actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(2)">
              <template #default="{ record: row }"><div v-measure-action="2" class="pw-action-cell"><div class="row-actions"><ActionButton size="small" variant="row" @click="open('metric', row, $event)">{{ t('equipment.observation.edit') }}</ActionButton></div></div></template>
            </a-table-column>
          </a-table>
          <a-table ref="tableRef" v-else-if="active === 'slot'" :key="'slot:' + slotColumns.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => slotColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :width="columnWidth('target')" :min-width="110" :title="tr('target')" data-index="target" :resizable="true">
              <template #default="{ record: row }">{{ tr(row.target === 'latest' ? 'latest' : 'historyTarget') }}</template>
            </a-table-column>
            <a-table-column :width="columnWidth('groupKey')" :min-width="140" :title="tr('group')" data-index="groupKey" :resizable="true" />
            <a-table-column :width="columnWidth('slotNo')" :min-width="80" :title="t('equipment.observation.slot')" data-index="slotNo" :resizable="true" />
            <a-table-column :min-width="slotColumnsDefinitions.metricKey.minWidth" :title="t('equipment.observation.key')" data-index="metricKey" :width="columnWidth('metricKey')" :resizable="true" />
            <a-table-column :width="columnWidth('enabled')" :min-width="100" :title="t('equipment.observation.enabled')" data-index="enabled" :resizable="true">
              <template #default="{ record: row }"><a-switch :disabled="saving" @change="toggleSlot(row, Boolean($event))" :checked="row.enabled" /></template>
            </a-table-column>
            <a-table-column :min-width="slotColumnsDefinitions.firstUsedAt.minWidth" :title="tr('firstUsedAt')" data-index="firstUsedAt" :width="columnWidth('firstUsedAt')" :resizable="true">
              <template #default="{ record: row }">{{ formatShanghaiDateTime(row.firstUsedAt) || '—' }}</template>
            </a-table-column>
          </a-table>
          <a-table ref="tableRef" v-else-if="active === 'card'" :key="'card:' + cardColumns.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => cardColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :min-width="cardColumnsDefinitions.cardKey.minWidth" :title="t('equipment.observation.key')" data-index="cardKey" :width="columnWidth('cardKey')" :resizable="true" />
            <a-table-column :width="columnWidth('pageKey')" :min-width="100" :title="t('equipment.observation.page')" data-index="pageKey" :resizable="true" />
            <a-table-column :min-width="cardColumnsDefinitions.titleZh.minWidth" :title="t(locale.startsWith('en') ? 'equipment.observation.titleEn' : 'equipment.observation.titleZh')" data-index="titleZh" :width="columnWidth('titleZh')" :resizable="true">
              <template #default="{ record: row }">{{ locale.startsWith('en') ? row.titleEn : row.titleZh }}</template>
            </a-table-column>
            <a-table-column :width="columnWidth('enabled')" :min-width="100" :title="t('equipment.observation.enabled')" data-index="enabled" :resizable="true">
              <template #default="{ text }">{{ text }}</template>
            </a-table-column>
            <a-table-column :title="t('equipment.observation.actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(3)">
              <template #default="{ record: row }"><div v-measure-action="3" class="pw-action-cell"><div class="row-actions"><ActionButton size="small" variant="row" @click="open('card', row, $event)">{{ t('equipment.observation.edit') }}</ActionButton></div></div></template>
            </a-table-column>
          </a-table>
          <a-table ref="tableRef" v-else-if="active === 'source'" :key="'source:' + sourceColumns.version.value" row-key="sourceKey" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => sourceColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :min-width="sourceColumnsDefinitions.sourceKey.minWidth" :title="tr('sourceKey')" data-index="sourceKey" :width="columnWidth('sourceKey')" :resizable="true" />
            <a-table-column :min-width="sourceColumnsDefinitions.name.minWidth" :title="tr('sourceName')" data-index="name" :width="columnWidth('name')" :resizable="true">
              <template #default="{ record: row }">{{ row.name || '—' }}</template>
            </a-table-column>
            <a-table-column :width="columnWidth('enabled')" :min-width="110" :title="tr('sourceStatus')" data-index="enabled" :resizable="true">
              <template #default="{ record: row }">
                <a-tag :color="row.enabled ? 'success' : 'default'">{{ tr(row.enabled ? 'sourceEnabled' : 'sourceDisabled') }}</a-tag>
              </template>
            </a-table-column>
            <a-table-column :title="tr('actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(4)">
              <template #default="{ record: row }"><div v-measure-action="4" class="pw-action-cell">
                <div class="row-actions">
                  <ActionButton variant="row" :disabled="saving || loading" @click="open('source', row, $event)">{{ tr('edit') }}</ActionButton>
                  <ActionButton size="small" :disabled="saving || loading" @click="changeSource(row, false)">
                    {{ tr(row.enabled ? 'disableSource' : 'enableSource') }}
                  </ActionButton>
                  <ActionButton variant="danger" size="small" :disabled="saving || loading" @click="changeSource(row, true)">
                    {{ tr('deleteSource') }}
                  </ActionButton>
                </div>
              </div></template>
            </a-table-column>
          </a-table>
        </ClientPaginatedTable>
      </div>
    </BaseCard>
    <a-modal :title="mode === 'card' ? tr(editing ? 'editCard' : 'addCard') : tr(editing ? 'edit' : 'add')" class="standard-form-dialog observation-config-dialog" width="min(680px, 94vw)" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="!saving && (dialog = false)" :after-close="restoreDialogFocus">
      <a-form v-if="mode === 'group'" layout="vertical">
        <a-form-item :label="t('equipment.observation.key')"><a-input :disabled="editing" v-model:value="form.groupKey" /></a-form-item>
        <a-form-item :label="t('equipment.observation.category')"><a-select v-model:value="form.category">
          <a-select-option v-for="page in pages" :key="page.value" :value="page.value">{{ t(page.label) }}</a-select-option>
        </a-select></a-form-item>
        <a-form-item :label="t('equipment.observation.nameZh')"><a-input v-model:value="form.nameZh" /></a-form-item>
        <a-form-item :label="t('equipment.observation.nameEn')"><a-input v-model:value="form.nameEn" /></a-form-item>
        <a-form-item :label="t('equipment.observation.sortOrder')"><a-input-number :value="form.sortOrder ?? undefined" @update:value="setNumber('sortOrder', $event)" /></a-form-item>
        <a-form-item :label="t('equipment.observation.enabled')"><a-switch v-model:checked="form.enabled" /></a-form-item>
      </a-form>
      <a-form v-else-if="mode === 'metric'" layout="vertical">
        <a-form-item :label="t('equipment.observation.key')"><a-input :disabled="editing" v-model:value="form.metricKey" /></a-form-item>
        <a-form-item :label="t('equipment.observation.group')"><a-select :disabled="editing" @change="selectMetricGroup" v-model:value="form.sourceGroupKey">
          <a-select-option v-for="group in groupRows" :key="group.groupKey" :value="group.groupKey">{{ t('equipment.observation.metricOptionLabel', { name: locale.startsWith('en') ? group.nameEn : group.nameZh, key: group.groupKey }) }}</a-select-option>
        </a-select></a-form-item>
        <a-form-item :label="t('equipment.observation.category')"><a-input disabled v-model:value="form.category" /></a-form-item>
        <a-form-item :label="t('equipment.observation.nameZh')"><a-input v-model:value="form.nameZh" /></a-form-item>
        <a-form-item :label="t('equipment.observation.nameEn')"><a-input v-model:value="form.nameEn" /></a-form-item>
        <a-form-item :label="t('equipment.observation.type')">
          <a-select v-model:value="form.valueType"><a-select-option v-for="type in ['number','boolean','string']" :key="type" :value="type">{{ t(`equipment.observation.${type}`) }}</a-select-option></a-select>
        </a-form-item>
        <a-form-item :label="t('equipment.observation.unit')"><a-input v-model:value="form.unit" allow-clear /></a-form-item>
        <a-form-item :label="t('equipment.observation.decimals')"><a-input-number :min="0" :max="12" :value="form.decimals ?? undefined" @update:value="form.decimals = $event == null ? null : Number($event)" /></a-form-item>
      </a-form>
      <a-form v-else-if="mode === 'slot'" layout="vertical">
        <a-form-item :label="t('equipment.observation.target')"><a-select v-model:value="form.target"><a-select-option value="latest">{{ t('equipment.observation.latest') }}</a-select-option><a-select-option value="history">{{ t('equipment.observation.historyTarget') }}</a-select-option></a-select></a-form-item>
        <a-form-item :label="t('equipment.observation.group')"><a-input v-model:value="form.groupKey" @update:value="form.metricKey = ''" /></a-form-item>
        <a-form-item :label="t('equipment.observation.slot')"><a-input-number :min="1" :max="100" :value="form.slotNo ?? undefined" @update:value="setNumber('slotNo', $event)" /></a-form-item>
        <a-form-item :label="t('equipment.observation.key')"><a-select v-model:value="form.metricKey" show-search option-filter-prop="label"><a-select-option v-for="metric in metricRows.filter(m => m.sourceGroupKey === form.groupKey)" :key="metric.metricKey" :value="metric.metricKey" :label="metricOptionLabel(metric)">{{ metricOptionLabel(metric) }}</a-select-option></a-select></a-form-item>
        <a-form-item :label="t('equipment.observation.enabled')"><a-switch v-model:checked="form.enabled" /></a-form-item>
      </a-form>
      <a-form v-else-if="mode === 'card'" layout="vertical">
        <a-form-item :label="t('equipment.observation.key')"><a-input :disabled="editing" v-model:value="form.cardKey" /></a-form-item>
        <a-form-item :label="t('equipment.observation.page')"><a-select v-model:value="form.pageKey"><a-select-option v-for="page in pages" :key="page.value" :value="page.value">{{ t(page.label) }}</a-select-option></a-select></a-form-item>
        <a-form-item :label="t('equipment.observation.titleZh')"><a-input v-model:value="form.titleZh" /></a-form-item>
        <a-form-item :label="t('equipment.observation.titleEn')"><a-input v-model:value="form.titleEn" /></a-form-item>
        <a-form-item :label="t('equipment.observation.sortOrder')"><a-input-number :value="form.sortOrder ?? undefined" @update:value="setNumber('sortOrder', $event)" /></a-form-item>
        <a-form-item :label="t('equipment.observation.enabled')"><a-switch v-model:checked="form.enabled" /></a-form-item>
        <a-form-item :label="t('equipment.observation.items')">
          <div class="item-list">
            <div v-for="(item, index) in form.items" :key="index" class="item-row">
              <a-select v-model:value="item.metricKey" show-search option-filter-prop="label"><a-select-option v-for="metric in metricRows" :key="metric.metricKey" :value="metric.metricKey" :label="metricOptionLabel(metric)">{{ metricOptionLabel(metric) }}</a-select-option></a-select>
              <a-switch v-model:checked="item.enabled" />
              <ActionButton size="small" @click="form.items?.splice(index, 1)">{{ t('equipment.observation.remove') }}</ActionButton>
            </div>
            <ActionButton size="small" @click="form.items?.push({ metricKey: '', enabled: true })">{{ t('equipment.observation.addItem') }}</ActionButton>
          </div>
        </a-form-item>
      </a-form>
      <a-form v-else-if="mode === 'source'" @submit.prevent="save" layout="vertical">
        <a-form-item :label="tr('sourceKey')">
          <a-input :disabled="editing || saving" :maxlength="64" v-model:value="form.sourceKey" />
          <small v-if="!editing">{{ tr('sourceKeyHint') }}</small>
        </a-form-item>
        <a-form-item :label="tr('sourceName')"><a-input :disabled="saving" :maxlength="128" v-model:value="form.name" /></a-form-item>
        <a-form-item :label="tr('sourceStatus')"><a-switch :disabled="saving" v-model:checked="form.enabled" /></a-form-item>
        <a-alert v-if="editing && !form.enabled" type="warning" :closable="false" :message="tr('disableSourceHint')" />
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('equipment.observation.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="(mode === 'slot' && (!form.target || !form.groupKey || !form.metricKey)) ||
            (mode === 'source' && !sourceKeyPattern.test(form.sourceKey ?? ''))" @click="save">{{ t('equipment.observation.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/equipment/types'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { notify, confirmAction } from '@/components/common/pwFeedback'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { formatShanghaiDateTime } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { metrics, createMetric, updateMetric, metricGroups, createMetricGroup, updateMetricGroup,
  bindings, createBinding, updateBinding, cards, createCard, updateCard,
  writeSources, createWriteSource, updateWriteSource, deleteWriteSource } from '../../api/observations'

const { t, locale } = useI18n()
const tr = (key: string) => t(`equipment.observation.${key}`)
const groupColumnsDefinitions = {
  groupKey: { width: 180, minWidth: 140 }, category: { width: 130, minWidth: 110 },
  nameZh: { width: 180, minWidth: 140, flexible: true }, nameEn: { width: 180, minWidth: 140, flexible: true }, enabled: { width: 110, minWidth: 100 }
}
const groupColumns = useTableColumnWidths('observation.groups', groupColumnsDefinitions)
const metricColumnsDefinitions = {
  metricKey: { width: 180, minWidth: 140, flexible: true }, sourceGroupKey: { width: 140, minWidth: 110 },
  nameZh: { width: 180, minWidth: 140, flexible: true }, valueType: { width: 110, minWidth: 90 }, unit: { width: 90, minWidth: 80 }
}
const metricColumns = useTableColumnWidths('observation.metrics', metricColumnsDefinitions)
const slotColumnsDefinitions = {
  target: { width: 120, minWidth: 110 }, groupKey: { width: 180, minWidth: 140 },
  slotNo: { width: 90, minWidth: 80 }, metricKey: { width: 180, minWidth: 140, flexible: true },
  enabled: { width: 110, minWidth: 100 }, firstUsedAt: { width: 190, minWidth: 170, flexible: true }
}
const slotColumns = useTableColumnWidths('observation.slots', slotColumnsDefinitions)
const cardColumnsDefinitions = {
  cardKey: { width: 170, minWidth: 130, flexible: true }, pageKey: { width: 130, minWidth: 100 },
  titleZh: { width: 190, minWidth: 150, flexible: true }, enabled: { width: 110, minWidth: 100 }
}
const cardColumns = useTableColumnWidths('observation.cards', cardColumnsDefinitions)
const sourceColumnsDefinitions = {
  sourceKey: { width: 190, minWidth: 140, flexible: true }, name: { width: 190, minWidth: 140, flexible: true }, enabled: { width: 145, minWidth: 110 }
}
const sourceColumns = useTableColumnWidths('observation.writeSources', sourceColumnsDefinitions)
const tabs = ['group', 'metric', 'slot', 'card', 'source'] as const
type Tab = typeof tabs[number]
const columnsByTab = { group: groupColumns, metric: metricColumns, slot: slotColumns, card: cardColumns, source: sourceColumns }
const sourceKeyPattern = /^[A-Za-z0-9_.-]{1,64}$/
const active = ref<Tab>('group')
const widthDefinitionsByTab: Record<Tab, Record<string, {width:number; flexible?:boolean}>> = {
  group: groupColumnsDefinitions, metric: metricColumnsDefinitions, slot: slotColumnsDefinitions,
  card: cardColumnsDefinitions, source: sourceColumnsDefinitions
}
const actionIndexByTab = { group: 1, metric: 2, card: 3, source: 4 }
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columnsByTab[active.value].widths,
  () => active.value === 'slot' ? 0 : actionWidth(actionIndexByTab[active.value]),
  () => Object.keys(widthDefinitionsByTab[active.value]).filter(key => widthDefinitionsByTab[active.value][key].flexible)
)
const groupRows = ref<D.Group[]>([])
const metricRows = ref<D.Metric[]>([])
const slotRows = ref<D.Slot[]>([])
const cardRows = ref<D.Card[]>([])
const sourceRows = ref<D.Source[]>([])
const blankFilters = () => ({ scope: '', target: '', keyword: '' })
const draft = reactive(blankFilters())
const submitted = reactive(Object.fromEntries(tabs.map(tab => [tab, blankFilters()])))
const loading = ref(false)
const failed = ref(false)
let requestId = 0
let mounted = true
const dialog = ref(false)
const saving = ref(false)
const editing = ref(false)
const mode = ref('')
type ConfigRow = D.Group | D.Metric | D.Slot | D.Card | D.Source
type Editor = Partial<Omit<D.GroupInput & D.Metric & D.SlotInput & D.CardInput & D.Source, 'category' | 'decimals'>> & { category?: D.Category | ''; decimals?: number | null }
const form = reactive<Editor>({})
const pages = [
  { value: 'production', label: 'equipment.productionParameters' }, { value: 'cleaning', label: 'equipment.observation.cleaning' },
  { value: 'temperature', label: 'equipment.temperature' }, { value: 'drive', label: 'equipment.drive' }
]
const metricByKey = computed(() => new Map(metricRows.value.map(row => [row.metricKey, row])))
function metricOptionLabel(metric: D.Metric) {
  return t('equipment.observation.metricOptionLabel', {
    name: locale.value.startsWith('en') ? metric.nameEn : metric.nameZh,
    key: metric.metricKey
  })
}
const visibleRows = computed<ConfigRow[]>(() => {
  const { scope, keyword } = submitted[active.value]
  const needle = keyword.toLowerCase()
  switch (active.value) {
    case 'group': return groupRows.value.filter(row => (!scope || row.category === scope) && matches(needle, row.groupKey, row.nameZh, row.nameEn))
    case 'metric': return metricRows.value.filter(row => (!scope || row.sourceGroupKey === scope) && matches(needle, row.metricKey, row.nameZh, row.nameEn))
    case 'card': return cardRows.value.filter(row => (!scope || row.pageKey === scope) && matches(needle, row.cardKey, row.titleZh, row.titleEn))
    case 'source': return sourceRows.value.filter(row => matches(needle, row.sourceKey, row.name))
    case 'slot': return slotRows.value.filter(row => {
      const metric = metricByKey.value.get(row.metricKey)
      return matches(needle, row.metricKey, metric?.nameZh, metric?.nameEn)
    })
  }
})
const emptyText = computed(() => loading.value ? t('common.loading') : tr(
  Object.values(submitted[active.value]).some(Boolean) ? 'noMatchingConfigs' : 'noConfigs'
))
function matches(needle: string, ...values: (string | undefined)[]) { return !needle || values.some(value => value?.toLowerCase().includes(needle)) }
function selectTab(tab: Tab) {
  if (active.value === tab) return
  dialog.value = false
  active.value = tab
  Object.assign(draft, submitted[tab])
  load()
}
function search() {
  dialog.value = false
  submitted[active.value] = { ...draft, keyword: draft.keyword.trim() }
  load()
}
function resetFilters() { Object.assign(draft, blankFilters()); search() }
function assign(data: object) { for (const key of Object.keys(form)) Reflect.deleteProperty(form, key); Object.assign(form, data) }
let dialogTrigger: HTMLElement | null = null
function restoreDialogFocus() {
  const target = dialogTrigger
  dialogTrigger = null
  if (target?.isConnected) target.focus({ preventScroll: true })
}

function open(kind: string, row: ConfigRow | undefined, event: MouseEvent | undefined) {
  dialogTrigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (saving.value || loading.value || failed.value) return
  mode.value = kind
  editing.value = !!row
  if (row) assign('items' in row ? { ...row, items: row.items.map(item => ({ ...item })) } : row)
  else if (kind === 'group') assign({ groupKey: '', category: 'production', nameZh: '', nameEn: '', enabled: true, sortOrder: 0 })
  else if (kind === 'metric') assign({ metricKey: '', sourceGroupKey: '', category: '', nameZh: '', nameEn: '', valueType: 'number', unit: '', decimals: null })
  else if (kind === 'slot') assign({ target: submitted.slot.target, groupKey: submitted.slot.scope, slotNo: 1, metricKey: '', enabled: true })
  else if (kind === 'source') assign({ sourceKey: '', name: '', enabled: true })
  else assign({ cardKey: '', pageKey: 'production', titleZh: '', titleEn: '', enabled: true, sortOrder: 0, items: [] })
  dialog.value = true
}
function selectMetricGroup(key: unknown) { form.category = groupRows.value.find(group => group.groupKey === key)?.category || '' }
async function load() {
  const id = ++requestId
  const tab = active.value
  const { scope, target } = submitted.slot
  loading.value = true
  failed.value = false
  try {
    if (tab === 'source') {
      const sources = await writeSources()
      if (id === requestId) sourceRows.value = sources
      return
    }
    const [groups, definitions, cardConfigs, slots] = await Promise.all([
      metricGroups(), metrics(), tab === 'card' ? cards() : null,
      tab === 'slot' ? bindings({ target: target || undefined, groupKey: scope || undefined }) : null
    ])
    if (id !== requestId) return
    groupRows.value = groups
    metricRows.value = definitions
    if (cardConfigs) cardRows.value = cardConfigs
    if (slots) slotRows.value = slots.items
  } catch {
    if (id === requestId) failed.value = true
  } finally {
    if (id === requestId) loading.value = false
  }
}
async function toggleSlot(row: D.Slot, enabled: boolean) {
  if (saving.value || loading.value || failed.value || !visibleRows.value.includes(row)) return
  saving.value = true
  try {
    await updateBinding(row.target, row.groupKey, row.slotNo, { enabled })
    if (mounted && active.value === 'slot') await load()
  } finally { saving.value = false }
}
function sourceError(error: unknown) {
  const conflict = apiFailure(error).response?.status === 409
  notify.error(tr(conflict ? 'sourceConflict' : 'sourceSaveFailed'))
}
async function changeSource(row: D.Source, remove: boolean) {
  if (active.value !== 'source' || saving.value || loading.value || failed.value || !visibleRows.value.includes(row)) return
  const key = row.sourceKey
  const enabled = !row.enabled
  saving.value = true
  try {
    if (remove || !enabled) {
      const action = remove ? 'deleteSource' : 'disableSource'
      try {
        await confirmAction(tr(action + 'Hint'), `${tr(action)} · ${key}`, {
          confirmButtonText: tr(action), cancelButtonText: tr('cancel'), type: 'warning', confirmButtonType: 'danger'
        })
      } catch { return }
    }
    if (!mounted || active.value !== 'source' || !visibleRows.value.includes(row)) return
    if (remove) await deleteWriteSource(key)
    else await updateWriteSource(key, { enabled })
    if (mounted && active.value === 'source') await load()
  } catch (error) { sourceError(error) }
  finally { saving.value = false }
}
function setNumber(key: 'sortOrder' | 'slotNo', value: unknown) {
  if (value == null || value === '') form[key] = null
  else if (typeof value === 'number' || typeof value === 'string') form[key] = Number(value)
}
function isGroup(row: Editor): row is D.GroupInput {
  return row.groupKey != null && !!row.category && row.nameZh != null && row.nameEn != null &&
    row.enabled != null && row.sortOrder !== undefined
}
function isMetric(row: Editor): row is Editor & D.MetricInput {
  return row.metricKey != null && row.sourceGroupKey != null && row.category != null &&
    row.nameZh != null && row.nameEn != null && row.valueType != null
}
function isSlot(row: Editor): row is D.SlotInput {
  return row.target != null && row.groupKey != null && row.slotNo !== undefined && row.metricKey != null && row.enabled != null
}
function isCard(row: Editor): row is D.CardInput {
  return row.cardKey != null && row.pageKey != null && row.titleZh != null && row.titleEn != null &&
    row.enabled != null && row.sortOrder !== undefined && row.items != null
}
async function save() {
  if (!dialog.value || saving.value || (mode.value === 'source' && !sourceKeyPattern.test(form.sourceKey ?? ''))) return
  const tab = active.value
  saving.value = true
  try {
    if (mode.value === 'group') {
      if (!isGroup(form)) return notify.error(t('common.error'))
      const { groupKey, ...patch } = form
      if (editing.value) await updateMetricGroup(groupKey, patch)
      else await createMetricGroup({ ...form })
    } else if (mode.value === 'metric') {
      if (!isMetric(form)) return notify.error(t('common.error'))
      const { metricKey, sourceGroupKey, category, ...patch } = { ...form, unit: form.unit || null }
      if (editing.value) await updateMetric(metricKey, patch)
      else await createMetric({ metricKey, sourceGroupKey, category, ...patch })
    } else if (mode.value === 'slot') {
      if (!isSlot(form)) return notify.error(t('common.error'))
      await createBinding({ ...form })
    } else if (mode.value === 'source') {
      const { sourceKey, name, enabled } = form
      if (sourceKey == null) return notify.error(t('common.error'))
      const payload = { name: name || null, enabled }
      if (editing.value) await updateWriteSource(sourceKey, payload)
      else await createWriteSource({ sourceKey, ...payload })
    } else {
      if (!isCard(form)) return notify.error(t('common.error'))
      const { cardKey, ...patch } = { ...form, items: form.items.map(item => ({ ...item })) }
      if (editing.value) await updateCard(cardKey, patch)
      else await createCard({ cardKey, ...patch })
    }
    dialog.value = false
    if (mounted && active.value === tab) await load()
  } catch (error) {
    if (tab === 'source') sourceError(error)
    else throw error
  } finally { saving.value = false }
}
onMounted(load)
onBeforeUnmount(() => { mounted = false; requestId++; dialog.value = false })
</script>

<style scoped>
.config-page { display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; container: observation-config / inline-size; }
.config-page > :deep(.base-card) { height: auto; min-width: 0; }
.config-page :deep(.base-card:not(.workspace-switch-card) > .base-card__header) { flex-wrap: wrap; padding-block: 10px; }
.config-toolbar {
  --config-card-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--config-card-inset)) 16px;
  padding: 0 var(--config-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.config-toolbar :deep(.ant-form-item) { flex: 1 1 156px; min-width: 0; }
.config-toolbar__tail { display: flex; flex: 2 1 310px; flex-wrap: wrap; align-items: end; gap: inherit; min-width: 0; }
.config-toolbar :deep(.config-toolbar__actions) { flex: 0 1 auto; margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .config-toolbar { --config-card-inset: 18px; }
}
@container observation-config (max-width: 300px) {
  .config-toolbar { --config-card-inset: 8px; }
}
.config-toolbar :deep(.ant-input), .config-toolbar :deep(.ant-select) { width: 100%; }
.config-table { min-width: 0; min-height: 60px; }
.item-list { display: grid; gap: 8px; width: 100%; }
.item-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
.item-row .ant-select { flex: 1 1 220px; min-width: min(100%, 160px); }

@container observation-config (max-width: 300px) {
  .config-page :deep(.base-card__header), .config-page :deep(.base-card__body) { padding-inline: 8px; }
  .config-page :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
  .config-page :deep(.base-card__actions) { flex: 1 1 100%; min-width: 0; justify-content: flex-start; }
  .config-page :deep(.table-actions) { max-width: 100%; min-width: 0; justify-content: flex-start; }
  .config-page :deep(.table-actions .action-button) { min-width: 0; max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
}
@media (max-width: 768px) {
  /* 展开侧栏时，为绝对定位的多行顶栏预留空间。 */
  @container observation-config (max-width: 300px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 56px; }
  }
  @container observation-config (max-width: 250px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 108px; }
  }
  @container observation-config (max-width: 200px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 160px; }
  }
}
</style>
