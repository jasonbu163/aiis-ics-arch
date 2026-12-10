<!-- 启用项目的独立现价、最新或按日历史及录入弹窗。 -->
<template>
  <div class="price-page page-layout">
    <BaseCard class="price-main-card" :title="t('energy.price.title')">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="!current.length || currentLoading || currentError" @click="openAdd">{{ t('energy.price.add') }}</ActionButton>
          <ActionButton variant="refresh" :loading="currentLoading || historyLoading" @click="refresh">{{ t('common.refresh') }}</ActionButton>
        </div>
      </template>
      <section class="price-editor-section"  :aria-busy="currentLoading">
        <a-alert v-if="currentError" type="error" :closable="false" :message="t('energy.price.currentLoadError')" />
        <a-empty v-else-if="!currentLoading && !current.length" :description="tr('noEnabledItems')" />
        <div class="price-editor-grid">
          <article v-for="item in current" :key="item.itemKey" class="price-editor-item">
            <h3>{{ name(item) }}</h3>
            <strong class="price-value">{{ displayPrice(item.price) }}</strong>
            <span v-if="item.unit">{{ item.unit }}</span>
            <span class="price-note">{{ item.observedAt ? businessDateTime(item.observedAt) : '—' }}</span>
            <span v-if="item.remark" class="price-note">{{ item.remark }}</span>
          </article>
        </div>
      </section>
      <BaseCard class="price-history-card" :title="t('energy.price.history')" compact>
        <a-form class="price-history-filter pw-card-tools" layout="vertical" @submit.prevent="queryHistory">
          <a-form-item :label="t('energy.price.historyDateFilter')">
            <a-date-picker value-format="YYYY-MM-DD" :placeholder="t('common.selectDate')" :aria-label="t('energy.price.historyDate')" v-model:value="historyDateDraft" allow-clear />
          </a-form-item>
          <div class="price-history-filter-actions table-actions">
            <ActionButton variant="primary" html-type="submit" :loading="historyLoading">{{ t('common.search') }}</ActionButton>
            <ActionButton @click="resetHistoryFilter">{{ t('common.reset') }}</ActionButton>
          </div>
        </a-form>
        <a-alert v-if="historyError" type="error" :closable="false" :message="t('energy.price.historyLoadError')" />
        <div class="pw-list-toolbar">
          <a-tooltip placement="top" :title="t('energy.observation.resetWidths')">
            <ActionButton size="small" @click="columns.reset()">{{ t('energy.observation.resetWidthsButton') }}</ActionButton>
          </a-tooltip>
        </div>
        <ClientPaginatedTable :rows="history" :reset-key="selectedDate || ''" :page-sizes="[10, 20, 24]" v-slot="{ pageRows }">
          <a-table ref="tableRef" :key="columns.version.value" row-key="hourStart" class="vibe-table" :data-source="pageRows" bordered :locale="{ emptyText: selectedDate ? t('energy.price.historyEmpty') : t('common.noData') }" :scroll="{ x: tableWidth }" :loading="historyLoading" :pagination="false" @resize-column="(width, column) => resizeHistoryColumn(width, column.width, { property: column.dataIndex })">
            <a-table-column :width="columns.widths.hourStart" :min-width="165" :title="t('energy.price.hourStart')" data-index="hourStart" :resizable="true">
              <template #default="{ record: row }">{{ businessDateTime(row.hourStart).slice(0, 16) }}</template>
            </a-table-column>
            <a-table-column v-for="item in historyColumns" :key="item.itemKey" :width="columns.widths[columnKey(item)]" :min-width="150" :title="label(item)" :data-index="columnKey(item)" :resizable="true">
              <template #default="{ record: row }">{{ displayPrice(valueFor(row, item.itemKey)?.price) }}</template>
            </a-table-column>
            <a-table-column :min-width="columnDefinitions.remark.minWidth" :title="t('energy.price.remark')" data-index="remark" :width="columnWidth('remark')" :resizable="true">
              <template #default="{ record: row }">{{ row.remark || '—' }}</template>
            </a-table-column>
            <a-table-column :title="t('energy.observation.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
              <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
                <div v-if="historyColumns.some(item => valueFor(row, item.itemKey))" class="row-actions">
                  <ActionButton size="small" variant="secondary" @click="details = row">{{ tr('details') }}</ActionButton>
                </div>
              </div></template>
            </a-table-column>
          </a-table>
        </ClientPaginatedTable>
      </BaseCard>
    </BaseCard>

    <a-modal :title="t('energy.price.add')" width="min(720px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" :open="dialogVisible" :mask-closable="true" :keyboard="!saving" :closable="false" centered @cancel="beforeClose(() => { dialogVisible = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form :disabled="saving" @submit.prevent="save" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('recordInfo') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="t('energy.price.observedAt')" :extra="t('energy.price.serverTimeHint')">
              <a-date-picker value-format="YYYY-MM-DDTHH:mm:ss" format="YYYY-MM-DD HH:mm:ss" :placeholder="t('common.selectDateTime')" v-model:value="observedAt" allow-clear :show-time="true" input-read-only />
            </a-form-item>
            <a-form-item :label="t('energy.price.remark')">
              <a-input :maxlength="2000" v-model:value="remark" @update:value="remarkTouched = true" allow-clear />
            </a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('submittedPrices') }}</h3>
          <p class="price-form-hint">{{ tr('partialHint') }}</p>
          <div class="dialog-form-grid">
            <template v-for="item in formItems" :key="item.itemKey">
              <a-form-item :label="label(item)">
                <a-input inputmode="decimal" v-model:value="item.price" />
              </a-form-item>
              <a-form-item :label="tr('itemRemark', { name: name(item) })">
                <a-input :maxlength="500" v-model:value="item.remark" @update:value="item.remarkTouched = true" allow-clear />
              </a-form-item>
            </template>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialogVisible = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="saving" @click="save">{{ t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="tr('details')" width="min(690px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" :open="Boolean(details)" destroy-on-close :mask-closable="true" centered :closable="false" @cancel="details = null">
      <template v-if="details">
        <section v-for="item in detailItems" :key="item.itemKey" class="dialog-section">
          <h3 class="dialog-section__title">{{ label(item) }}</h3>
          <dl class="dialog-form-grid">
            <div><dt>{{ tr('priceValue') }}</dt><dd>{{ displayPrice(item.value.price) }}</dd></div>
            <div><dt>{{ t('energy.price.operator') }}</dt><dd>{{ item.value.operator }}</dd></div>
            <div><dt>{{ t('energy.price.observedAt') }}</dt><dd>{{ item.value.observedAt ? businessDateTime(item.value.observedAt) : '—' }}</dd></div>
            <div><dt>{{ t('energy.price.lastModified') }}</dt><dd>{{ item.value.updatedAt ? businessDateTime(item.value.updatedAt) : '—' }}</dd></div>
            <div><dt>{{ t('energy.price.remark') }}</dt><dd>{{ item.value.remark || '—' }}</dd></div>
          </dl>
        </section>
      </template>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="details = null">{{ t('common.close') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useDialogReturnFocus, notify } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { currentPrices, hourlyPrices, pricingItems, saveHourlyPrices } from '../api/pricing'
import { businessDate, businessDateTime, encodeObservedAt, priceItemName, validPrice } from '../components/energyPricing'

const { t, locale } = useI18n()
const tr = (key, args = {}) => t(`energy.pricing.${key}`, args)
const name = item => priceItemName(item, locale.value)
const label = item => item.unit ? `${name(item)} (${item.unit})` : name(item)
const displayPrice = value => value == null ? '—' : new Intl.NumberFormat(locale.value, { maximumFractionDigits: 4 }).format(value)
const columnKey = item => `item:${item.itemKey}`
const current = shallowRef([])
const currentLoading = ref(false)
const currentError = ref(false)
const history = shallowRef([])
const historyColumns = shallowRef([])
const historyLoading = ref(false)
const historyError = ref(false)
const selectedDate = ref(null)
const historyDateDraft = ref(null)
const observedAt = ref(null)
const remark = ref('')
const remarkTouched = ref(false)
const formItems = ref([])
const dialogVisible = ref(false)
const focus = useDialogReturnFocus(() => dialogVisible.value)
const saving = ref(false)
const details = shallowRef(null)
const valueFor = (row, key) => Object.hasOwn(row.values, key) ? row.values[key] : null
const detailItems = computed(() => historyColumns.value
  .map(item => ({ ...item, value: valueFor(details.value, item.itemKey) })).filter(item => item.value))
let currentRequest = 0
let historyRequest = 0
let active = true

const columnDefinitions = {
  hourStart: { width: 165, minWidth: 165 }, remark: { width: 220, minWidth: 180 }
}
const columns = shallowRef(useTableColumnWidths('energy.price.history', columnDefinitions))
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(() => {
  const keys = ['hourStart', 'remark', ...historyColumns.value.map(columnKey)]
  return Object.fromEntries(keys.map(key => [key, columns.value.widths[key]]))
}, () => actionWidth(1), ['remark'])

function resizeHistoryColumn(newWidth, oldWidth, column) {
  if (column.property === 'remark') {
    // 备注列承接剩余宽度，让操作列在宽表和窄表都贴右。
    columns.value.onHeaderDragEnd(columns.value.widths.remark + newWidth - oldWidth, oldWidth, column)
    column.width = undefined
    return
  }
  columns.value.onHeaderDragEnd(newWidth, oldWidth, column)
}

function initializeWidths(items) {
  const newItems = items.filter(item => !Object.hasOwn(columnDefinitions, columnKey(item)))
  if (!newItems.length) return
  for (const item of newItems) columnDefinitions[columnKey(item)] = { width: 162, minWidth: 150 }
  columns.value = useTableColumnWidths('energy.price.history', columnDefinitions)
}

async function loadCurrent() {
  const request = ++currentRequest
  currentLoading.value = true
  currentError.value = false
  try {
    const result = await currentPrices()
    if (!Array.isArray(result) || result.some(item => item.price !== null && !validPrice(item.price))) {
      throw new Error('invalid_current')
    }
    if (active && request === currentRequest) current.value = result
  } catch {
    if (active && request === currentRequest) {
      currentError.value = true
      notify.error(t('energy.price.currentLoadError'))
    }
  } finally {
    if (active && request === currentRequest) currentLoading.value = false
  }
}

async function loadHistory() {
  const request = ++historyRequest
  historyLoading.value = true
  historyError.value = false
  history.value = []
  try {
    const date = selectedDate.value
    const params = date ? { date, page: 1, pageSize: 24 } : { page: 1, pageSize: 1 }
    const result = await hourlyPrices(params)
    if (active && request === historyRequest) {
      initializeWidths(result.columns)
      historyColumns.value = result.columns.filter(item => item.enabled)
      history.value = result.items
    }
  } catch {
    if (active && request === historyRequest) {
      historyError.value = true
      notify.error(t('energy.price.historyLoadError'))
    }
  } finally {
    if (active && request === historyRequest) historyLoading.value = false
  }
}

function queryHistory() {
  selectedDate.value = historyDateDraft.value
  return loadHistory()
}

function resetHistoryFilter() {
  historyDateDraft.value = null
  return queryHistory()
}

async function loadDefinitions() {
  try {
    const items = await pricingItems()
    if (active) initializeWidths(items)
  } catch {
    // 历史查询独立提供可见列，项目列表只用于保留未显示列的偏好。
  }
}

function refresh() {
  return Promise.all([loadCurrent(), loadHistory(), loadDefinitions()])
}

function openAdd(event) {
  focus.capture(event?.currentTarget)
  if (saving.value) return
  formItems.value = current.value.map(item => ({ ...item, price: '', remark: '', remarkTouched: false }))
  observedAt.value = null
  remark.value = ''
  remarkTouched.value = false
  dialogVisible.value = true
}

function beforeClose(done) {
  if (!saving.value) done()
}

async function save() {
  if (!dialogVisible.value || saving.value) return
  const entered = formItems.value.filter(item => item.price.trim())
  if (!entered.length) {
    notify.warning(tr('atLeastOnePrice'))
    return
  }
  if (entered.some(item => !validPrice(item.price.trim()))) {
    notify.error(t('energy.price.invalidPrice'))
    return
  }
  let observed
  try { observed = encodeObservedAt(observedAt.value) }
  catch { notify.error(t('energy.price.invalidObservedAt')); return }
  const items = Object.fromEntries(entered.map(item => [item.itemKey, {
    price: item.price.trim(), ...(item.remarkTouched ? { remark: item.remark } : {})
  }]))
  saving.value = true
  try {
    const saved = await saveHourlyPrices({
      observedAt: observed, items, ...(remarkTouched.value ? { remark: remark.value } : {})
    })
    if (!active) return
    notify.success(t('common.success'))
    selectedDate.value = businessDate(Object.values(saved.values)[0].observedAt)
    historyDateDraft.value = selectedDate.value
    await refresh()
    if (active) dialogVisible.value = false
  } catch {
    if (active) notify.error(tr('priceSaveError'))
  } finally {
    saving.value = false
  }
}

onMounted(refresh)
onBeforeUnmount(() => { active = false })
</script>

<style scoped>
.price-page {
  display: grid;
  align-content: start;
  min-width: 0;
  gap: var(--space-lg);
}
.price-main-card, .price-history-card { min-width: 0; height: auto; }
.price-page :deep(.base-card__header) { flex-wrap: wrap; padding-block: 10px; }
.price-history-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-sm) var(--space-md);
  margin-block-end: 12px;
}
.price-history-filter :deep(.ant-form-item) { flex: 1 1 min(100%, 220px); min-width: 0; }
.price-history-filter :deep(.ant-picker) { width: 100%; }
.price-history-filter-actions { margin-inline-start: auto; }
.price-editor-section { display: grid; gap: var(--space-sm); margin-block-end: var(--space-lg); }
.price-editor-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: var(--space-md); }
.price-editor-item {
  display: grid;
  gap: var(--space-sm);
  min-width: 0;
  padding: var(--space-md);
  border: 1px solid var(--border-primary);
  border-radius: var(--card-radius);
  background: var(--bg-primary);
}
.price-editor-item h3 { margin: 0; font-size: 16px; font-weight: 590; overflow-wrap: anywhere; }
.price-value { font-size: 28px; color: var(--text-primary); overflow-wrap: anywhere; }
.price-note, .price-form-hint { color: var(--text-secondary); overflow-wrap: anywhere; }
.price-form-hint { margin: 0 0 var(--space-sm); }
@media (max-width: 1279px) {
  :global(body:has(.price-page)) { min-width: 0; }
}
</style>
