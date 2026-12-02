<!-- 为当前已加载的列表提供表格下方分页，业务操作仍使用原始数据。 -->
<template>
  <slot :page-rows="pageRows" />
  <el-pagination class="table-pagination" v-model:current-page="page" :page-size="pageSize"
    :page-sizes="pageSizes" :total="total" layout="total, sizes, prev, pager, next"
    @update:page-size="changePageSize" />
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  rows: { type: Array, required: true },
  resetKey: { type: String, default: '' },
  pageSizes: { type: Array, default: () => [10, 20, 50, 100] }
})
const page = ref(1)
const pageSize = ref(20)
const total = computed(() => props.rows.length)
const pageRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return props.rows.slice(start, start + pageSize.value)
})

function changePageSize(size) {
  pageSize.value = size
  page.value = 1
}

watch(() => props.resetKey, () => { page.value = 1 })
watch(total, count => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize.value)))
})
</script>

<style scoped>
.table-pagination {
  justify-content: flex-start;
  flex-wrap: wrap;
  row-gap: var(--space-sm);
  margin-top: var(--space-md);
}
</style>
