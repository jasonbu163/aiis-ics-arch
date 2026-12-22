/** 可拖拽表格将余宽分给可伸展的数据列，保留固定操作列的测量宽度。 */
import { computed, ref, toValue, watch } from 'vue'

export function useFittedTableColumns(preferredWidths: () => Record<string, number>, actionWidth: () => number, flexibleColumns: import('vue').MaybeRefOrGetter<string[]>) {
  const tableRef = ref<{ $el: HTMLElement } | null>(null)
  const viewportWidth = ref(0)
  const preferredWidth = computed(() =>
    Object.values(preferredWidths()).reduce((sum, width) => sum + width, actionWidth())
  )
  const tableWidth = computed(() => Math.max(preferredWidth.value, viewportWidth.value))
  const extraWidth = computed(() => tableWidth.value - preferredWidth.value)

  function columnWidth(key: string) {
    const keys = toValue(flexibleColumns)
    const width = preferredWidths()[key]
    const index = keys.indexOf(key)
    if (index < 0) return width
    const count = keys.length
    const before = Math.floor(extraWidth.value * index / count)
    const after = Math.floor(extraWidth.value * (index + 1) / count)
    return width + after - before
  }

  watch(tableRef, (table, _, cleanup) => {
    if (!table) return
    const frame = table.$el
    const measure = () => { viewportWidth.value = frame.clientWidth }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    cleanup(() => observer.disconnect())
  }, { flush: 'post' })

  return { tableRef, tableWidth, columnWidth }
}
