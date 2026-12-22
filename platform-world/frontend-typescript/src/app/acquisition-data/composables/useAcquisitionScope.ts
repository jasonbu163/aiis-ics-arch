/** 文件路径: /frontend-typescript/src/app/acquisition-data/composables/useAcquisitionScope.ts
 * 功能描述: 加载 PLC/DB 可读选项、隔离迟到响应，并按壳层实际高度适配本页。 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getOptions } from '../api/index'

export const requestStatus = (error: unknown) => {
  const kind = error && typeof error === 'object' && 'kind' in error ? error.kind : null
  return 'common.request.' + (typeof kind === 'string' ? kind : 'unknown')
}
export const rawValue = (value: unknown) => value === undefined ? '—' : Object.is(value, -0) ? '-0' : JSON.stringify(value)
export const qualityKey = (point: import('../types').SamplePoint) => point.quality === 'good' ? 'good' : point.reason === 'missing' ? 'missing' : 'bad'
export const sourceKey = (source: string | null) => source === 'daa' || source === 'external' ? source : 'unrecorded'

export function useAcquisitionScope(view?: 'history') {
  const pageRoot = ref<HTMLElement | null>(null)
  const pagePadding = ref(0)
  const options = ref<import('../types').Plc[]>([])
  const optionsState = ref('loading')
  const plcId = ref('')
  const dbNumber = ref<number | null>(null)
  const dbNumbers = computed(() => plcId.value
    ? options.value.find(item => item.plcId === plcId.value)?.dbNumbers || []
    : [...new Set(options.value.flatMap(item => item.dbNumbers))].sort((a, b) => a - b))
  const selection = () => ({
    ...(plcId.value ? { plcId: plcId.value } : {}),
    ...(typeof dbNumber.value === 'number' ? { dbNumber: dbNumber.value } : {})
  })
  let sequence = 0
  let layoutObserver: ResizeObserver | undefined

  // 壳层顶栏高度随宽度和文案变化；仅读取几何并调整本页，不更改壳层状态。
  function updatePagePadding() {
    const root = pageRoot.value
    const main = root?.closest('main')
    const header = main?.parentElement?.querySelector('header.header')
    if (!root || !main || !header) return
    const naturalTop = root.getBoundingClientRect().top + main.scrollTop
    pagePadding.value = Math.max(0, Math.ceil(header.getBoundingClientRect().bottom - naturalTop + 8))
  }
  watch(plcId, () => {
    if (typeof dbNumber.value === 'number' && !dbNumbers.value.includes(dbNumber.value)) dbNumber.value = null
  }, { flush: 'sync' })

  async function loadOptions() {
    const current = ++sequence
    options.value = []
    optionsState.value = 'loading'
    try {
      const data = await getOptions(view ? { view } : undefined)
      if (current !== sequence) return
      options.value = data.items
      if (!options.value.some(item => item.plcId === plcId.value)) plcId.value = ''
      if (dbNumber.value !== null && !dbNumbers.value.includes(dbNumber.value)) dbNumber.value = null
      optionsState.value = 'ready'
    } catch (error) {
      if (current !== sequence) return
      optionsState.value = requestStatus(error)
    }
  }

  onMounted(() => {
    const main = pageRoot.value?.closest('main')
    const header = main?.parentElement?.querySelector('header.header')
    if (main && header && pageRoot.value) {
      layoutObserver = new ResizeObserver(updatePagePadding)
      layoutObserver.observe(main)
      layoutObserver.observe(header)
      layoutObserver.observe(pageRoot.value)
      updatePagePadding()
    }
    loadOptions()
  })
  onBeforeUnmount(() => { sequence++; layoutObserver?.disconnect() })
  return { pageRoot, pagePadding, options, optionsState, plcId, dbNumber, dbNumbers, selection, loadOptions }
}
