// PW 保存表单错误关联与最小滚动定位。
import { h, nextTick, ref } from 'vue'

const targetSelector = '[data-pw-error-target]'
const editable = 'input:not([type="hidden"]), textarea, select, [role="combobox"]'
const fallback = 'button, [data-pw-error-heading]'
const isAvailable = element => element.getClientRects().length &&
  !element.closest('[disabled], [inert], [aria-disabled="true"]')
let nextFormId = 0

export function nearestErrorScroll(top, bottom, viewportTop, viewportBottom) {
  if (top < viewportTop) return top - viewportTop
  if (bottom > viewportBottom) return Math.min(bottom - viewportBottom, top - viewportTop)
  return 0
}

export function usePwFormErrorFocus(issues) {
  const errorRoot = ref(null)
  const prefix = `pw-form-error-${++nextFormId}-`
  const find = key => issues.value.find(issue => issue.key === key)
  const errorId = key => prefix + encodeURIComponent(key)
  const field = key => {
    const issue = find(key)
    return {
      'data-pw-error-target': key,
      validateStatus: issue ? 'error' : undefined,
      extra: issue ? h('span', { id: errorId(key), class: 'pw-form-error-field' }, issue.message) : undefined
    }
  }
  const control = key => find(key) ? {
    'aria-invalid': 'true', 'aria-describedby': errorId(key)
  } : {}

  async function locate(key) {
    await nextTick()
    const root = errorRoot.value?.$el ?? errorRoot.value
    const targets = Array.from(root?.querySelectorAll(targetSelector) ?? [])
    for (const target of targets) {
      const id = target.dataset.pwErrorTarget
      if (!find(id) || (key !== undefined && id !== key)) continue
      const element = Array.from(target.querySelectorAll(editable)).find(isAvailable) ??
        Array.from(target.querySelectorAll(fallback)).find(isAvailable)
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

function scrollContainer(target, root) {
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
function linkEditableError(container, { value }) {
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
