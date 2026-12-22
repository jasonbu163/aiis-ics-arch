<!-- 为当前已加载的列表提供表格下方分页，业务操作仍使用原始数据。 -->
<template>
  <div class="pw-client-results">
    <slot :page-rows="pageRows" />
    <PwPagination v-model:current-page="page" :page-size="pageSize" :page-sizes="pageSizes" :total="total" @update:page-size="changePageSize" :show-size-changer="true" :show-quick-jumper="false" />
  </div>
</template>

<script setup lang="ts">
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, ref, watch } from 'vue'

const props = defineProps({
  rows: { type: Array as import('vue').PropType<object[]>, required: true },
  resetKey: { type: String, default: '' },
  pageSizes: { type: Array as import('vue').PropType<number[]>, default: () => [10, 20, 50, 100] }
})
const page = ref(1)
const pageSize = ref(20)
const total = computed(() => props.rows.length)
const pageRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return props.rows.slice(start, start + pageSize.value)
})

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

watch(() => props.resetKey, () => { page.value = 1 })
watch(total, count => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize.value)))
})
</script>
