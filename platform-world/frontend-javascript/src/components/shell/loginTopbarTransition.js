/**
 * 文件路径: /frontend-js/src/components/shell/loginTopbarTransition.js
 * 功能描述: 一次性交接登录胶囊的视口几何，用于认证顶栏表面的展开。
 */
let pending

export function prepareLoginTopbarTransition() {
  const capsule = document.querySelector('.auth-layout .header-utility-capsule--floating')
  const bounds = capsule?.getBoundingClientRect()
  if (!bounds?.width || !bounds.height) return

  clearTimeout(pending?.timeout)
  const transition = {
    width: bounds.width,
    right: bounds.right,
    top: bounds.top
  }
  transition.timeout = setTimeout(() => cancelLoginTopbarTransition(transition), 2000)
  pending = transition
  return transition
}

export function cancelLoginTopbarTransition(transition) {
  if (transition && pending === transition) {
    clearTimeout(transition.timeout)
    pending = undefined
  }
}

export function takeLoginTopbarTransition() {
  const transition = pending
  cancelLoginTopbarTransition(transition)
  return transition
}
