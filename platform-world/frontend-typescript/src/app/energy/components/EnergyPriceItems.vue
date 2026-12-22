<!-- 配置管理中的单价项目定义、查询、启停和显示设置。 -->
<template>
  <BaseCard :title="tr('items')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor(undefined, $event)">{{ tr('addItem') }}</ActionButton>
        <ActionButton v-if="failed" variant="refresh" @click="load">{{ t('common.refresh') }}</ActionButton>
      </div>
    </template>
    <a-form class="pricing-search pw-card-tools" @submit.prevent="keyword = draft.trim().toLowerCase()" layout="vertical">
      <a-form-item class="pricing-search__keyword" :label="t('energy.observation.configKeyword')">
        <a-input v-model:value="draft" allow-clear />
      </a-form-item>
      <a-form-item class="pricing-search__actions">
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ t('energy.observation.search') }}</ActionButton>
          <ActionButton @click="draft = keyword = ''">{{ t('common.reset') }}</ActionButton>
        </div>
      </a-form-item>
    </a-form>
    <div class="pw-list-toolbar">
      <a-tooltip placement="top" :title="t('energy.observation.resetWidths')">
        <ActionButton size="small" @click="columns.reset()">{{ t('energy.observation.resetWidthsButton') }}</ActionButton>
      </a-tooltip>
    </div>
    <a-alert v-if="failed" type="error" :closable="false" :message="tr('itemsLoadError')" />
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="keyword" v-slot="{ pageRows }">
      <a-table ref="tableRef" :key="columns.version.value" row-key="itemKey" class="vibe-table" :data-source="pageRows" bordered :locale="{ emptyText: t('common.noData') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :min-width="columnsDefinitions.itemKey.minWidth" :title="tr('itemKey')" data-index="itemKey" :width="columns.widths.itemKey" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameZh.minWidth" :title="tr('nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameEn.minWidth" :title="tr('nameEn')" data-index="nameEn" :width="columnWidth('nameEn')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.unit.minWidth" :title="tr('unit')" data-index="unit" :width="columns.widths.unit" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.sortOrder.minWidth" :title="tr('sortOrder')" data-index="sortOrder" :width="columns.widths.sortOrder" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.enabled.minWidth" :title="tr('status')" data-index="enabled" :width="columns.widths.enabled" :resizable="true">
          <template #default="{ record: row }">{{ tr(row.enabled ? 'enabled' : 'disabled') }}</template>
        </a-table-column>
        <a-table-column :title="t('energy.observation.actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions">
              <ActionButton size="small" variant="row" :disabled="saving || loading" @click="openEditor(row, $event)">{{ t('energy.observation.edit') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
    </ClientPaginatedTable>

    <a-modal :title="tr(editing ? 'editItem' : 'addItem')" class="standard-form-dialog compact-form-dialog" width="min(630px, calc(100vw - 32px))" :open="dialog" :mask-closable="true" :keyboard="!saving" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form :disabled="saving" @submit.prevent="save" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('itemDefinition') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="tr('itemKey')">
              <template #tooltip><EnergyFieldHelp :label="tr('itemKey')" help-key="price.itemKey" /></template>
              <a-input :disabled="Boolean(editing)" :maxlength="128" v-bind="{ required: true }" v-model:value="form.itemKey" />
            </a-form-item>
            <a-form-item :label="tr('unit')">
              <template #tooltip><EnergyFieldHelp :label="tr('unit')" help-key="price.unit" /></template>
              <a-input :maxlength="128" v-model:value="form.unit" />
              <small v-if="editing">{{ tr('unitHint') }}</small>
            </a-form-item>
            <a-form-item :label="tr('nameZh')">
              <template #tooltip><EnergyFieldHelp :label="tr('nameZh')" help-key="price.nameZh" /></template>
              <a-input :maxlength="128" v-model:value="form.nameZh" />
            </a-form-item>
            <a-form-item :label="tr('nameEn')">
              <template #tooltip><EnergyFieldHelp :label="tr('nameEn')" help-key="price.nameEn" /></template>
              <a-input :maxlength="128" v-model:value="form.nameEn" />
            </a-form-item>
          </div>
          <small>{{ tr('nameHint') }}</small>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('displaySettings') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="tr('sortOrder')">
              <template #tooltip><EnergyFieldHelp :label="tr('sortOrder')" help-key="price.sortOrder" /></template>
              <a-input-number :step="1" :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" v-model:value="form.sortOrder" />
            </a-form-item>
            <a-form-item :label="tr('status')">
              <template #tooltip><EnergyFieldHelp :label="tr('status')" help-key="price.status" /></template>
              <a-switch v-model:checked="form.enabled" :checked-children="tr('enabled')" :un-checked-children="tr('disabled')" />
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :disabled="!valid" :loading="saving" @click="save">{{ t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </BaseCard>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/energy/types'
import EnergyFieldHelp from './EnergyFieldHelp.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDialogReturnFocus, notify } from '@/components/common/pwFeedback'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { createPricingItem, pricingItems, updatePricingItem } from '../api/pricing'

const { t } = useI18n()
const tr = (key: string) => t(`energy.pricing.${key}`)
const columnsDefinitions = {
  itemKey: { width: 135, minWidth: 135 }, nameZh: { width: 145, minWidth: 145 },
  nameEn: { width: 145, minWidth: 145 }, unit: { width: 120, minWidth: 120 },
  sortOrder: { width: 92, minWidth: 92 }, enabled: { width: 105, minWidth: 105 }
}
const columns = useTableColumnWidths('energy.price.items', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['nameZh', 'nameEn']
)
const rows = ref<D.PriceItem[]>([])
const draft = ref('')
const keyword = ref('')
const loading = ref(false)
const saving = ref(false)
const failed = ref(false)
const dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const editing = ref<D.PriceItem | null>(null)
const blank = () => ({ itemKey: '', nameZh: '', nameEn: '', unit: '', sortOrder: 0, enabled: true })
const form = reactive(blank())
const valid = computed(() => form.itemKey.trim() && (form.nameZh.trim() || form.nameEn.trim())
  && Number.isSafeInteger(form.sortOrder) && !saving.value)
const visibleRows = computed(() => rows.value.filter(row =>
  [row.itemKey, row.nameZh, row.nameEn, row.unit].some(value => value?.toLowerCase().includes(keyword.value))
))

function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  // 保存拖动偏移，剩余空间仍由表格分配。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}

function beforeClose(done: () => void) {
  if (!saving.value) done()
}

function openEditor(row: D.PriceItem | undefined, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  editing.value = row || null
  Object.assign(form, row ? { ...row, nameZh: row.nameZh || '', nameEn: row.nameEn || '', unit: row.unit ?? '' } : blank())
  dialog.value = true
}

async function load() {
  loading.value = true
  failed.value = false
  try {
    rows.value = await pricingItems()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!dialog.value || !valid.value) return
  const data = {
    nameZh: form.nameZh.trim() || null, nameEn: form.nameEn.trim() || null, unit: form.unit.trim() || null,
    sortOrder: form.sortOrder, enabled: form.enabled
  }
  const item = editing.value
  saving.value = true
  try {
    await (item ? updatePricingItem(item.itemKey, data) : createPricingItem({ itemKey: form.itemKey.trim(), ...data }))
    notify.success(t('common.success'))
    await load()
    dialog.value = false
  } catch (error) {
    const code = apiFailure(error).response?.data?.errorCode
    notify.error(tr(code === 'energy.pricing_item_exists' ? 'itemConflict' : code === 'energy.pricing_unit_in_use' ? 'unitChangeBlocked' : 'itemSaveError'))
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.pricing-search {
  --pricing-card-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--pricing-card-inset)) var(--space-md);
  padding: 0 var(--pricing-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.pricing-search__keyword { flex: 1 1 180px; min-width: 0; }
.pricing-search__actions { margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .pricing-search { --pricing-card-inset: 18px; }
}
</style>
