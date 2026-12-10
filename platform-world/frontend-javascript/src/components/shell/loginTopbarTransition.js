/**
 * 文件路径: /frontend-js/src/components/shell/loginTopbarTransition.js
 * 功能描述: 一次性交接登录胶囊及共享工具的视口几何，用于认证顶栏展开。
 */
let pending

export function prepareLoginTopbarTransition() {
  const capsule = document.querySelector('.auth-layout .header-utility-capsule--floating')
  const bounds = capsule?.getBoundingClientRect()
  if (!bounds?.width || !bounds.height || bounds.bottom <= 0) return

  pending = {
    bounds,
    controls: Array.from(capsule.querySelectorAll('[data-topbar-control]'), control => control.getBoundingClientRect())
  }
  return pending
}

export function cancelLoginTopbarTransition(transition) {
  if (pending === transition) pending = undefined
}

export function takeLoginTopbarTransition() {
  const transition = pending
  cancelLoginTopbarTransition(transition)
  return transition
}
