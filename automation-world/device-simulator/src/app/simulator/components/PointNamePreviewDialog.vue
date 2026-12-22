<!-- 布局/命名预览共享DAA确认弹层范式；只展示服务候选，取消不提交。 -->
<template>
  <el-dialog :model-value="!!preview" :title="t(review ? 'simulator.bulk.review' : fill ? 'simulator.bulk.names' : 'simulator.preview')" :close-on-click-modal="false" top="4vh" :append-to-body="false" width="min(920px, calc(100vw - 32px))" @close="emit('cancel')">
    <template v-if="preview">
      <p>{{ t('simulator.previewSaveOnly') }}</p>
      <template v-if="preview.kind==='names'">
      <ConsoleDataTable table-id="preview.names" :data="rows.slice(start, start + 20)" max-height="36vh">
        <el-table-column :column-key="column" min-width="220" v-for="column in columns" :key="column" :label="t('simulator.'+column)">
          <template #default="{row}">{{ display(row[column]) }}</template>
        </el-table-column>
      </ConsoleDataTable>
      </template>
      <template v-else-if="preview.kind==='layout'">
        <p v-if="!fill">{{ t('simulator.editing.layoutFacts') }}</p>
        <dl v-if="layoutDb" class="ds-facts">
          <dt>{{ t('simulator.db') }}</dt><dd>DB{{ layoutDb.number }} · {{ layoutDb.name }}</dd>
          <dt>{{ t('simulator.dbLength') }}</dt><dd>{{ layoutDb.length }}</dd>
          <template v-if="review">
            <dt>{{ t('simulator.bulk.theoretical') }}</dt><dd>{{ preview.details.theoreticalLength }} B</dd>
          </template>
          <template v-if="!fill">
            <dt>{{ t('simulator.reason') }}</dt><dd>{{ display(preview.details.reason) }}</dd>
          </template>
        </dl>
        <p v-if="layoutDb && (review || fill)">
          {{ t('simulator.bulk.summary', { count: layoutDb.points.length, generated: generatedCount, kept: layoutDb.points.length - generatedCount }) }}
        </p>
        <ConsoleDataTable table-id="preview.layout" v-if="layoutDb" :data="layoutDb.points.slice(start, start + 20)" max-height="34vh" row-key="id">
          <el-table-column column-key="sourcePath" min-width="210" :label="t('simulator.sourcePath')">
            <template #default="{row}">{{ row.sourcePath || row.name || '—' }}</template>
          </el-table-column>
          <el-table-column column-key="name" min-width="200" :label="t('simulator.bulk.technical')">
            <template #default="{row}">
              {{ row.name || '—' }}
              <div v-if="review || fill">{{ t('simulator.bulk.' + (generated[row.id] || 'retained')) }}</div>
            </template>
          </el-table-column>
          <el-table-column column-key="dataType" min-width="110" prop="dataType" :label="t('simulator.dataType')" />
          <el-table-column column-key="address" min-width="110" :label="t('simulator.address')"><template #default="{row}">{{ row.byte??'—' }}{{ row.bit===null?'':'.'+row.bit }}</template></el-table-column>
          <el-table-column v-if="!review && !fill" column-key="manualReason" min-width="240" prop="manualReason" :label="t('simulator.manualReason')" />
        </ConsoleDataTable>
        <el-alert v-else :title="t('simulator.editing.previewMissing')" type="warning" :closable="false" />
      </template>
      <el-pagination v-if="total > 20" v-model:current-page="page" :page-size="20" :total="total" :pager-count="5" layout="total, prev, pager, next" />
      <el-checkbox v-if="review" v-model="checked" data-testid="review-checked">{{ t('simulator.bulk.checked') }}</el-checkbox>
    </template>
    <template #footer>
      <ConsoleActionButton label-key="simulator.cancel" data-testid="preview-cancel" @click="emit('cancel')" />
      <ConsoleActionButton :label-key="review ? 'simulator.bulk.commit' : fill ? 'simulator.bulk.commitNames' : 'simulator.confirm'" tone="primary" data-testid="preview-confirm" :loading="busy" :disabled="busy || (review && !checked)" @click="emit('confirm')" />
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import ConsoleDataTable from '../../../components/console/ConsoleDataTable.vue';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Preview, Json } from '../../../services/deviceSimulator';
import ConsoleActionButton from '../../../components/console/ConsoleActionButton.vue';
const props = defineProps<{
    preview: Preview | null;
    busy: boolean;
}>(), emit = defineEmits<{
    cancel: [
    ];
    confirm: [
    ];
}>(), { t } = useI18n();
const rows = computed(() => Array.isArray(props.preview?.details.rows) ? props.preview!.details.rows as Record<string, Json>[] : []);
const layoutDb = computed(()=>props.preview?.workspace.instances.flatMap(i=>i.dbs).find(db=>db.id===props.preview?.details.dbId));
const review = computed(() => props.preview?.details.method === 'review');
const fill = computed(() => props.preview?.details.method === 'missing_names');
const generated = computed(() => (props.preview?.details.generated ?? {}) as Record<string, string>);
const generatedCount = computed(() => Object.keys(generated.value).length);
const checked = ref(false), page = ref(1);
const start = computed(() => (page.value - 1) * 20);
const total = computed(() => layoutDb.value?.points.length ?? rows.value.length);
watch(() => props.preview?.token, () => { checked.value = false; page.value = 1; });
const columns = ['pointId', 'name', 'mode', 'reason'];
function display(value: Json | undefined) { return value === null || value === undefined ? '—' : String(value); }
</script>
