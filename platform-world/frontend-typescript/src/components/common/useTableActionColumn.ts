/** 固定操作列按表头及当前渲染按钮组测量宽度，各表独立。 */
import { onBeforeUnmount, reactive } from 'vue'

export function useTableActionColumn() {
  const widths = reactive<Record<string, number>>({})
  const groups = new Map<string | number, Set<HTMLElement>>()
  let observer: ResizeObserver | undefined

  function measure() {
    for (const [key, cells] of groups) {
      const firstCell = cells.values().next().value
      const header = firstCell?.closest('table')?.querySelector('thead th.pw-action-column')
      const headerText = document.createRange()
      if (header) headerText.selectNodeContents(header)
      const content = Math.max(headerText.getBoundingClientRect().width,
        ...[...cells].map(cell => cell.getBoundingClientRect().width))
      widths[key] = Math.ceil(content) + 32
    }
  }

  const vMeasureAction: import('vue').ObjectDirective<HTMLElement,string | number> = {
    mounted(element, { value }) {
      observer ??= new ResizeObserver(measure)
      if (!groups.has(value)) groups.set(value, new Set())
      groups.get(value)?.add(element)
      observer.observe(element)
    },
    unmounted(element, { value }) {
      observer?.unobserve(element)
      groups.get(value)?.delete(element)
      measure()
    }
  }

  onBeforeUnmount(() => observer?.disconnect())
  const actionWidth = (key: string | number, minimum = 0) => Math.max(80, minimum, widths[key] ?? 0)
  return { actionWidth, vMeasureAction }
}
