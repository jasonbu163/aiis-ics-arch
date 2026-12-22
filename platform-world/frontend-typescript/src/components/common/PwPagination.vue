<!-- 业务列表分页，按总数、翻页、每页条数排列。 -->
<template>
  <div class="pw-pagination pw-list-footer">
    <span>{{ $t('common.total', { total }) }}</span>
    <a-pagination size="small" :current="currentPage" :page-size="pageSize" :total="total"
      :disabled="disabled" :show-size-changer="false" :show-quick-jumper="showQuickJumper"
      @change="changePage" />
    <a-select v-if="showSizeChanger" :aria-label="$t('common.pageSize')"
      :value="pageSize" :options="sizeOptions" :disabled="disabled" size="small" @change="changeSize" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import enUS from 'ant-design-vue/es/locale/en_US'
import zhCN from 'ant-design-vue/es/locale/zh_CN'

const props = defineProps({
  currentPage: { type: Number, default: 1 },
  pageSize: { type: Number, default: 20 },
  pageSizes: { type: Array as import('vue').PropType<number[]>, default: () => [10, 20, 50, 100] },
  total: { type: Number, default: 0 },
  disabled: Boolean,
  showSizeChanger: Boolean,
  showQuickJumper: Boolean
})
const emit = defineEmits<{
  'update:currentPage': [page: number]
  'update:pageSize': [size: number]
  currentChange: [page: number]
  sizeChange: [size: number]
  change: [page: number, size: number]
}>()
const { locale } = useI18n()
const sizeOptions = computed(() => {
  const { Pagination } = locale.value === 'zh-CN' ? zhCN : enUS
  return props.pageSizes.map(value => ({ value, label: `${value} ${Pagination?.items_per_page}` }))
})

function changePage(page: number) {
  emit('update:currentPage', page)
  emit('currentChange', page)
  emit('change', page, props.pageSize)
}

function changeSize(size: unknown) {
  if (typeof size !== 'number') return
  const page = Math.min(props.currentPage, Math.max(1, Math.ceil(props.total / size)))
  if (page !== props.currentPage) emit('update:currentPage', page)
  emit('update:pageSize', size)
  emit('sizeChange', size)
  emit('change', page, size)
}
</script>

<style scoped>
.pw-pagination { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
</style>
