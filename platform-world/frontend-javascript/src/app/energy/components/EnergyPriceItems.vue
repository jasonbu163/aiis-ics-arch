<!-- 配置管理中的单价项目定义、查询、启停和显示设置。 -->
<template>
  <BaseCard :title="tr('items')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor()">{{ tr('addItem') }}</ActionButton>
        <el-tooltip :content="t('energy.observation.resetWidths')" placement="top">
          <ActionButton @click="columns.reset()">{{ t('energy.observation.resetWidthsButton') }}</ActionButton>
        </el-tooltip>
      </div>
    </template>
    <el-form class="pricing-search" label-position="top" @submit.prevent="keyword = draft.trim().toLowerCase()">
      <el-form-item class="pricing-search__keyword" :label="t('energy.observation.configKeyword')">
        <el-input v-model="draft" clearable />
      </el-form-item>
      <el-form-item class="pricing-search__actions">
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ t('energy.observation.search') }}</ActionButton>
          <ActionButton @click="draft = keyword = ''">{{ t('common.reset') }}</ActionButton>
        </div>
      </el-form-item>
    </el-form>
    <el-alert v-if="failed" type="error" :title="tr('itemsLoadError')" :closable="false">
      <ActionButton size="small" @click="load">{{ t('common.refresh') }}</ActionButton>
    </el-alert>
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="keyword" v-slot="{ pageRows }">
      <el-table :key="columns.version.value" v-loading="loading" :data="pageRows" row-key="itemKey" border
        class="vibe-table" :empty-text="t('common.noData')" @header-dragend="resizeColumn">
        <el-table-column prop="itemKey" :label="tr('itemKey')" :min-width="columns.widths.itemKey" />
        <el-table-column prop="nameZh" :label="tr('nameZh')" :min-width="columns.widths.nameZh" />
        <el-table-column prop="nameEn" :label="tr('nameEn')" :min-width="columns.widths.nameEn" />
        <el-table-column prop="unit" :label="tr('unit')" :min-width="columns.widths.unit" />
        <el-table-column prop="sortOrder" :label="tr('sortOrder')" :min-width="columns.widths.sortOrder" />
        <el-table-column prop="enabled" :label="tr('status')" :min-width="columns.widths.enabled">
          <template #default="{ row }">{{ tr(row.enabled ? 'enabled' : 'disabled') }}</template>
        </el-table-column>
        <TableActionColumn :label="t('energy.observation.actions')">
          <template #default="{ row }">
            <div class="row-actions">
              <ActionButton size="small" variant="row" :disabled="saving || loading" @click="openEditor(row)">{{ t('energy.observation.edit') }}</ActionButton>
            </div>
          </template>
        </TableActionColumn>
      </el-table>
    </ClientPaginatedTable>

    <el-dialog v-model="dialog" :title="tr(editing ? 'editItem' : 'addItem')" align-center
      class="standard-form-dialog compact-form-dialog" width="min(630px, calc(100vw - 32px))"
      :show-close="!saving" :close-on-click-modal="true" :close-on-press-escape="!saving" :before-close="beforeClose">
      <el-form label-position="top" :disabled="saving" @submit.prevent="save">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('itemDefinition') }}</h3>
          <div class="dialog-form-grid">
            <el-form-item :label="tr('itemKey')">
              <el-input v-model="form.itemKey" :disabled="Boolean(editing)" maxlength="128" required />
            </el-form-item>
            <el-form-item :label="tr('unit')">
              <el-input v-model="form.unit" maxlength="128" />
              <small v-if="editing">{{ tr('unitHint') }}</small>
            </el-form-item>
            <el-form-item :label="tr('nameZh')">
              <el-input v-model="form.nameZh" maxlength="128" />
            </el-form-item>
            <el-form-item :label="tr('nameEn')">
              <el-input v-model="form.nameEn" maxlength="128" />
            </el-form-item>
          </div>
          <small>{{ tr('nameHint') }}</small>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('displaySettings') }}</h3>
          <div class="dialog-form-grid">
            <el-form-item :label="tr('sortOrder')">
              <el-input-number v-model="form.sortOrder" :step="1" step-strictly
                :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" />
            </el-form-item>
            <el-form-item :label="tr('status')">
              <el-switch v-model="form.enabled" :active-text="tr('enabled')" :inactive-text="tr('disabled')" />
            </el-form-item>
          </div>
        </section>
      </el-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :disabled="!valid" :loading="saving" @click="save">{{ t('common.save') }}</ActionButton>
        </div>
      </template>
    </el-dialog>
  </BaseCard>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createPricingItem, pricingItems, updatePricingItem } from '../api/pricing'

const { t } = useI18n()
const tr = key => t(`energy.pricing.${key}`)
const columns = useTableColumnWidths('energy.price.items', {
  itemKey: { width: 135, minWidth: 135 }, nameZh: { width: 145, minWidth: 145 },
  nameEn: { width: 145, minWidth: 145 }, unit: { width: 120, minWidth: 120 },
  sortOrder: { width: 92, minWidth: 92 }, enabled: { width: 105, minWidth: 105 }
})
const rows = ref([])
const draft = ref('')
const keyword = ref('')
const loading = ref(false)
const saving = ref(false)
const failed = ref(false)
const dialog = ref(false)
const editing = ref(null)
const blank = () => ({ itemKey: '', nameZh: '', nameEn: '', unit: '', sortOrder: 0, enabled: true })
const form = reactive(blank())
const valid = computed(() => form.itemKey.trim() && (form.nameZh.trim() || form.nameEn.trim())
  && Number.isSafeInteger(form.sortOrder) && !saving.value)
const visibleRows = computed(() => rows.value.filter(row =>
  [row.itemKey, row.nameZh, row.nameEn, row.unit].some(value => value?.toLowerCase().includes(keyword.value))
))

function resizeColumn(newWidth, oldWidth, column) {
  // 保存拖动偏移，剩余空间仍由表格分配。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}

function beforeClose(done) {
  if (!saving.value) done()
}

function openEditor(row) {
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
    dialog.value = false
    ElMessage.success(t('common.success'))
    await load()
  } catch (error) {
    const code = error.response?.data?.errorCode
    ElMessage.error(tr(code === 'energy.pricing_item_exists' ? 'itemConflict' : code === 'energy.pricing_unit_in_use' ? 'unitChangeBlocked' : 'itemSaveError'))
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
  gap: var(--space-xs) var(--space-md);
  margin: 0 calc(-1 * var(--pricing-card-inset)) var(--space-md);
  padding-inline: var(--pricing-card-inset);
  border-bottom: 1px solid var(--border-secondary);
}
.pricing-search__keyword { flex: 1 1 180px; min-width: 0; }
.pricing-search__actions { margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .pricing-search { --pricing-card-inset: 18px; }
}
</style>
