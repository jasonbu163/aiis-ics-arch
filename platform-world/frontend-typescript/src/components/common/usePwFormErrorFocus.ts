// PW 保存表单错误关联与最小滚动定位。
import { h, nextTick, ref } from 'vue'

const targetSelector = '[data-pw-error-target]'
const editable = 'input:not([type="hidden"]), textarea, select, [role="combobox"]'
const fallback = 'button, [data-pw-error-heading]'
const isAvailable = (element: Element) => element.getClientRects().length &&
  !element.closest('[disabled], [inert], [aria-disabled="true"]')
let nextFormId = 0

export function nearestErrorScroll(top: number, bottom: number, viewportTop: number, viewportBottom: number) {
  if (top < viewportTop) return top - viewportTop
  if (bottom > viewportBottom) return Math.min(bottom - viewportBottom, top - viewportTop)
  return 0
}

export function usePwFormErrorFocus(issues: import('vue').Ref<readonly {key: string; message: string}[]>) {
  const errorRoot = ref<HTMLElement | { $el: HTMLElement } | null>(null)
  const prefix = `pw-form-error-${++nextFormId}-`
  const find = (key: string) => issues.value.find(issue => issue.key === key)
  const errorId = (key: string) => prefix + encodeURIComponent(key)
  const field = (key: string) => {
    const issue = find(key)
    return {
      'data-pw-error-target': key,
      validateStatus: issue ? 'error' as const : undefined,
      extra: issue ? h('span', { id: errorId(key), class: 'pw-form-error-field' }, issue.message) : undefined
    }
  }
  const control = (key: string) => find(key) ? {
    'aria-invalid': 'true' as const, 'aria-describedby': errorId(key)
  } : {}

  async function locate(key?: string) {
    await nextTick()
    if (!errorRoot.value) return
    const root = '$el' in errorRoot.value ? errorRoot.value.$el : errorRoot.value
    const targets = Array.from(root?.querySelectorAll<HTMLElement>(targetSelector) ?? [])
    for (const target of targets) {
      const id = target.dataset.pwErrorTarget
      if (!id || !find(id) || (key !== undefined && id !== key)) continue
      const element = Array.from(target.querySelectorAll<HTMLElement>(editable)).find(isAvailable) ??
        Array.from(target.querySelectorAll<HTMLElement>(fallback)).find(isAvailable)
      if (!element) continue
      const scroller = scrollContainer(target, root)
      element.focus({ preventScroll: true })
      if (scroller) {
        const viewport = scroller.getBoundingClientRect()
        const rect = target.getBoundingClientRect()
        const top = viewport.top + scroller.clientTop
        const offset = nearestErrorScroll(rect.top, rect.bottom, top, top + scroller.clientHeight)
        if (offset) scroller.scrollTop += offset
      }
      return
    }
  }

  return { errorRoot, errorId, field, control, locate }
}

function scrollContainer(target: HTMLElement, root: HTMLElement) {
  const dialog = root.closest('[role="dialog"]')
  for (let parent = target.parentElement; parent && parent !== dialog; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
      return parent
    }
    if (!dialog && parent === root) break
  }
  return null
}

// Ant Select 和 DatePicker 将额外属性放在外壳上，这里关联实际接收焦点的输入。
const lastDescription = new WeakMap()
function linkEditableError(container: HTMLElement, { value }: {value: {'aria-describedby'?: string}}) {
  const input = container.matches(editable) ? container : container.querySelector(editable)
  if (!input) return
  const previous = lastDescription.get(input)
  const id = value['aria-describedby']
  if (!previous && !id) return
  const descriptions = new Set(input.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean))
  if (previous) descriptions.delete(previous.id)
  if (id) descriptions.add(id)
  if (descriptions.size) input.setAttribute('aria-describedby', [...descriptions].join(' '))
  else input.removeAttribute('aria-describedby')
  if (id) {
    const invalid = previous ? previous.invalid : input.getAttribute('aria-invalid')
    input.setAttribute('aria-invalid', 'true')
    lastDescription.set(input, { id, invalid })
  } else {
    if (previous.invalid === null || previous.invalid === undefined) input.removeAttribute('aria-invalid')
    else input.setAttribute('aria-invalid', previous.invalid)
    lastDescription.delete(input)
  }
}

export const vPwErrorControl = { mounted: linkEditableError, updated: linkEditableError }
