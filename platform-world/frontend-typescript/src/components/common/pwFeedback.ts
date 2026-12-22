/** 将全局通知与确认接至当前应用的 Ant 主题和语言上下文。 */
import { App } from 'ant-design-vue'
import { defineComponent, h, onMounted, onUnmounted } from 'vue'
import { ExclamationCircleOutlined } from '@ant-design/icons-vue'

let context: ReturnType<typeof App.useApp> | undefined

const visible = (element: Element | null | undefined) => element?.isConnected && element.getClientRects().length > 0
const focusCancel = (footer: HTMLElement) => requestAnimationFrame(() => {
  const cancel = footer.querySelector<HTMLElement>('button:not(:disabled)')
  if (cancel && visible(cancel)) cancel.focus({ preventScroll: true })
})

export const vFocusConfirmCancel: import('vue').ObjectDirective<HTMLElement, boolean> = {
  mounted(footer, { value }) {
    if (value) focusCancel(footer)
  },
  updated(footer, { value, oldValue }) {
    if (value && !oldValue) focusCancel(footer)
  }
}

const visibleDialog = () => [...document.querySelectorAll('[role="dialog"]')].some(visible)

// Tooltip marks its own trigger while open, even when its popup is teleported.
const tooltipOpenClass = 'ant-tooltip-open'
const pendingTooltipDismissals = new Map<Element, () => void>()
const dismissedPointerRevisions = new WeakMap<EventTarget, number>()
let pointerX: number, pointerY: number, pointerRevision = 0

function trackPointer(event: MouseEvent) {
  if (event.clientX === pointerX && event.clientY === pointerY) return
  pointerX = event.clientX
  pointerY = event.clientY
  pointerRevision += 1
}

function dismissTooltip(anchor: Element) {
  const finish = () => {
    observer.disconnect()
    window.clearTimeout(deadline)
    pendingTooltipDismissals.delete(anchor)
    if (!anchor.classList.contains(tooltipOpenClass)) dismissedPointerRevisions.set(anchor, pointerRevision)
  }
  // Only exclude the trigger while its own close is pending. If Ant fails to
  // drop the open marker, the next Escape must still be able to dismiss it.
  const observer = new MutationObserver(() => {
    if (!anchor.classList.contains(tooltipOpenClass)) finish()
  })
  const deadline = window.setTimeout(finish, 350)
  pendingTooltipDismissals.set(anchor, finish)
  observer.observe(anchor, { attributes: true, attributeFilter: ['class'] })
  anchor.dispatchEvent(new MouseEvent('mouseleave'))
}

function allowTooltipReopen(event: Event) {
  const target = event.target
  if (event.type === 'mouseenter' && event instanceof MouseEvent && target instanceof Element) {
    if (target.classList.contains('ant-tooltip') && pendingTooltipDismissals.size) {
      // Ant clears the leave timer on popup entry. Reassert Escape after that
      // native event, only for the original anchors still waiting to close.
      window.setTimeout(() => {
        for (const anchor of pendingTooltipDismissals.keys()) {
          if (anchor.isConnected && anchor.classList.contains(tooltipOpenClass)) {
            anchor.dispatchEvent(new MouseEvent('mouseleave'))
          }
        }
      }, 0)
      return
    }
    // Revealing an anchor under the stationary pointer can cause another enter.
    const dismissedAt = dismissedPointerRevisions.get(target)
    if (pendingTooltipDismissals.has(target) ||
      (dismissedAt === pointerRevision && event.clientX === pointerX && event.clientY === pointerY)) {
      event.stopPropagation()
      return
    }
    dismissedPointerRevisions.delete(target)
  } else {
    for (const element of event.composedPath()) dismissedPointerRevisions.delete(element)
  }
}

function containPopupEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !(event.target instanceof Element)) return
  const dialog = event.target.closest('[role="dialog"]')
  const stack = [...document.querySelectorAll('[role="dialog"]')].filter(visible)
  if (!dialog || stack.at(-1) !== dialog) return
  const panel = dialog.querySelector('.ant-modal-content')
  if (!panel?.contains(event.target)) return

  // Leave the event to the selected control before containing it at the panel.
  const input = event.target
  const expandedSelect = input.getAttribute('aria-expanded') === 'true' && input.closest('.ant-select')
  const openPicker = input.closest('.ant-picker') &&
    [...document.querySelectorAll('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)')].some(visible)
  if (expandedSelect || openPicker) {
    const stopPopupEvent = (forwarded: Event) => { if (forwarded === event) forwarded.stopPropagation() }
    panel.addEventListener('keydown', stopPopupEvent)
    window.setTimeout(() => panel.removeEventListener('keydown', stopPopupEvent), 0)
    return
  }

  const anchors = [...panel.querySelectorAll('.' + tooltipOpenClass)]
    .filter(anchor => anchor.closest('[role="dialog"]') === dialog && visible(anchor) && !pendingTooltipDismissals.has(anchor))
  const anchor = anchors.find(element => element.matches(':hover')) ?? anchors.at(-1)
  if (!anchor) return
  event.preventDefault()
  event.stopPropagation()
  dismissTooltip(anchor)
}

export function captureDialogFocus(source: EventTarget | null = document.activeElement) {
  const trigger = source instanceof Element ? source : null
  const card = trigger?.closest('.base-card')
  const canFocus = (element: Element | null | undefined): element is HTMLElement => element instanceof HTMLElement && !!visible(element) && !element.matches(':disabled, [aria-disabled="true"], [aria-hidden="true"]')
  return () => requestAnimationFrame(() => {
    // Closing an older dialog must not interrupt another modal or a user's next action.
    const active = document.activeElement
    const hiddenDialog = active?.closest('[role="dialog"]')
    // A cached Ant dialog can still own activeElement after its wrapper becomes hidden.
    if (visibleDialog() || (active !== document.body && (!hiddenDialog || visible(hiddenDialog)))) return
    const fallback = card?.querySelector('.base-card__actions button:not(:disabled)')
      ?? card?.querySelector('.base-card__header button:not(:disabled)')
      ?? card?.querySelector('.pw-list-toolbar button:not(:disabled)')
    const target = canFocus(trigger) ? trigger : fallback
    if (canFocus(target)) target.focus({ preventScroll: true })
  })
}

export function useDialogReturnFocus(isOpen: () => boolean) {
  let restore: (() => void) | undefined
  return {
    capture(trigger?: EventTarget | null) { restore = captureDialogFocus(trigger) },
    restore() {
      if (isOpen()) return
      restore?.()
      restore = undefined
    }
  }
}

export const PwFeedbackHost = defineComponent({
  name: 'PwFeedbackHost',
  setup(_, { slots }) {
    context = App.useApp()
    const current = context
    const tooltipActivationEvents = ['mouseenter', 'focusin', 'click']
    onMounted(() => {
      document.addEventListener('keydown', containPopupEscape, true)
      document.addEventListener('mousemove', trackPointer, true)
      for (const event of tooltipActivationEvents) document.addEventListener(event, allowTooltipReopen, true)
    })
    onUnmounted(() => {
      document.removeEventListener('keydown', containPopupEscape, true)
      document.removeEventListener('mousemove', trackPointer, true)
      for (const event of tooltipActivationEvents) document.removeEventListener(event, allowTooltipReopen, true)
      for (const finish of pendingTooltipDismissals.values()) finish()
      if (context === current) context = undefined
    })
    return () => slots.default?.()
  }
})

export const notify = {
  success: (content: string) => context?.message.success(content),
  warning: (content: string) => context?.message.warning(content),
  error: (content: string) => context?.message.error(content),
  info: (content: string) => context?.message.info(content)
}

export function confirmAction(content: string | import('vue').VNode, title: string, {
  confirmButtonText, cancelButtonText, confirmButtonType, type, showClose = false, returnFocus, nested = false
}: { confirmButtonText?: string; cancelButtonText?: string; confirmButtonType?: string; type?: string; showClose?: boolean; returnFocus?: () => void; nested?: boolean } = {}) {
  return new Promise<void>((resolve, reject) => {
    if (!context) { reject('cancel'); return }
    const trigger = document.activeElement
    const card = trigger?.closest('.base-card')
    const restoreFocus = returnFocus ?? (() => {
      const target = trigger?.isConnected && !trigger.matches(':disabled') ? trigger
        : card?.querySelector('button:not(:disabled)')
      if (target instanceof HTMLElement) target.focus({ preventScroll: true })
    })
    context.modal.confirm({
      content,
      title,
      okText: confirmButtonText,
      cancelText: cancelButtonText,
      okButtonProps: { danger: confirmButtonType === 'danger' },
      icon: type === 'warning' ? h(ExclamationCircleOutlined, { style: { color: 'var(--warning)' } }) : undefined,
      wrapClassName: 'pw-confirm',
      centered: true,
      closable: showClose,
      autoFocusButton: 'cancel',
      focusTriggerAfterClose: false,
      afterClose: restoreFocus,
      maskClosable: true,
      maskStyle: nested ? { backgroundColor: 'transparent' } : undefined,
      keyboard: true,
      onOk: () => { resolve() },
      onCancel: () => { reject('cancel') }
    })
  })
}
