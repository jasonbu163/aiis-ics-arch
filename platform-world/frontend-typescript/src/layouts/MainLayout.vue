<!--
  文件路径: /frontend-typescript/src/layouts/MainLayout.vue
  功能描述: 主布局组件，包含侧边栏导航和顶部栏
  主要功能:
    - 侧边栏菜单导航（支持折叠、权限过滤）
    - 顶部面包屑和用户信息
    - 路由视图容器
    - 用户登出功能
    - 主题切换支持
-->
<template>
  <div class="main-layout">
    <aside id="main-navigation" :class="[
        'sidebar',
        {
          'sidebar-hidden': isSidebarFloatingMode,
          'sidebar-floating-open': isSidebarFloatingMode && isFloatingSidebarOpen
        }
      ]" @mouseenter="handleSidebarEnter" @mouseleave="handleSidebarLeave" @keydown.esc="dismissFloatingSidebar"
      :style="{ width: isCollapse ? '0' : '236px', '--floating-sidebar-top': floatingSidebarTop + 'px' }">
      <a-menu class="nav-menu" :open-keys="openGroups" @open-change="setOpenGroups" :selected-keys="[activeMenu]" @click="({ key }) => { $router.push(String(key)); handleMenuSelect() }" mode="inline">
        <ModuleNavigation :groups="navigationGroups" />
      </a-menu>

      <div v-if="!isCollapse" class="sidebar-brand-footer">
        <div class="sidebar-brand-surface">
          <BrandLogo class="sidebar-brand-logo" variant="shell" />
        </div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <div :class="['main-container', { 'main-container-sidebar-hidden': isCollapse }]"
      :style="{ '--header-height': `${headerHeight}px`, '--content-scrollbar-width': `${contentScrollbarWidth}px` }">
      <header ref="headerFrame" class="header">
        <div
          ref="headerShell"
          class="header-shell"
          :class="{ 'header-shell--entering': loginCapsuleStyle }"
          :style="loginCapsuleStyle"
        >
          <div class="header-glass-surface header-shell-surface" aria-hidden="true"
            @animationend="finishTopbarTransition" @animationcancel="finishTopbarTransition" />
          <div class="header-left">
            <button
              ref="sidebarToggle"
              :class="['collapse-btn', { 'collapse-btn-active': isCollapse }]"
              type="button"
              :aria-label="$t(isCollapse ? 'common.pinSidebar' : 'common.collapseSidebar')"
              :aria-expanded="!isCollapse || isFloatingSidebarOpen"
              aria-controls="main-navigation"
              @click="toggleCollapse"
              @keydown.esc="dismissFloatingSidebar"
              @mouseenter="handleTriggerEnter"
              @mouseleave="handleTriggerLeave"
              @focus="handleTriggerEnter"
              @blur="handleTriggerLeave"
            >
              <span class="menu-lines" aria-hidden="true"><span></span><span></span><span></span></span>
            </button>
            <div class="header-copy">
              <div class="header-breadcrumb">
                <a-breadcrumb separator="/">
                  <a-breadcrumb-item v-if="currentRoute.meta?.parentTitleKey">
                    {{ $t(currentRoute.meta.parentTitleKey) }}
                  </a-breadcrumb-item>
                  <a-breadcrumb-item v-if="currentRoute.meta?.titleKey" :title="$t(currentRoute.meta.titleKey)" aria-current="page">
                    {{ $t(currentRoute.meta.titleKey) }}
                  </a-breadcrumb-item>
                </a-breadcrumb>
              </div>
            </div>
          </div>

          <!-- <div class="header-brand-zone">
            <div class="header-brand-surface">
              <BrandLogo class="header-brand-logo" variant="shell" />
            </div>
          </div> -->

          <HeaderUtilityCapsule variant="inline" class="header-right">
            <div
              class="user-menu"
              @mouseenter="handleUserMenuEnter"
              @mouseleave="handleUserMenuLeave"
              @focusin="handleUserMenuEnter"
              @focusout="handleUserMenuFocusOut"
            >
              <button
                ref="userMenuTrigger"
                class="user-info"
                type="button"
                @click="toggleUserMenu"
              >
                <a-avatar :size="32" class="user-avatar"><template #icon><User /></template></a-avatar>
                <span class="username">{{ userStore.username }}</span>
                <a-tag class="role-tag" :color="userStore.isAdmin ? 'error' : 'success'">
                  {{ getRoleLabel(userStore.role) }}
                </a-tag>
              </button>
              <transition name="user-menu-fade">
                <div v-if="isUserMenuOpen" class="user-menu-panel">
                  <button class="user-menu-action" type="button" @click="openProfileDialog">
                    <span class="pw-icon"><User /></span>
                    <span>{{ $t('user.profile') }}</span>
                  </button>
                  <button class="user-menu-action" type="button" @click="openPasswordDialog">
                    <span class="pw-icon"><Lock /></span>
                    <span>{{ $t('user.changePassword') }}</span>
                  </button>
                  <button class="user-menu-action" type="button" @click="handleLogout">
                    <span class="pw-icon"><SwitchButton /></span>
                    <span>{{ $t('user.logout') }}</span>
                  </button>
                </div>
              </transition>
            </div>
          </HeaderUtilityCapsule>
        </div>
      </header>

      <main ref="contentScroll" class="main-content" @focusin="revealContentFocus">
        <div class="content-shell">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </div>
      </main>

      <BackTop :visibility-height="240" :target="backTopTarget" class="main-backtop"
        :title="$t('common.backToTop')" :aria-label="$t('common.backToTop')">
        <template #icon><ArrowUp aria-hidden="true" /></template>
      </BackTop>
    </div>

    <a-modal :title="$t('user.profileTitle')" width="640px" class="standard-form-dialog compact-form-dialog" centered destroy-on-close :open="profileDialogVisible" mask-closable :closable="false" @cancel="handleProfileDialogClose" :after-close="restoreUserMenuFocus" :focus-trigger-after-close="false">
      <a-spin :spinning="profileLoading"><a-form ref="profileFormRef" :model="profileForm" :rules="profileRules" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ $t('common.basicInfo') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('system.name')" name="name">
              <a-input :placeholder="$t('user.pleaseInputName')" v-model:value="profileForm.name" />
            </a-form-item>
            <a-form-item :label="$t('system.phone')" name="phone">
              <a-input :placeholder="$t('user.pleaseInputPhone')" v-model:value="profileForm.phone" />
            </a-form-item>
            <a-form-item :label="$t('system.email')" name="email">
              <a-input :placeholder="$t('user.pleaseInputEmail')" v-model:value="profileForm.email" />
            </a-form-item>
          </div>
        </section>
      </a-form></a-spin>

      <template #footer>
        <div class="core-dialog-footer">
          <a-button @click="handleProfileDialogClose">{{ $t('common.cancel') }}</a-button>
          <a-button type="primary" :loading="profileSubmitLoading" @click="handleProfileSubmit">
            {{ $t('common.save') }}
          </a-button>
        </div>
      </template>
    </a-modal>

    <a-modal :title="$t('user.changePassword')" width="560px" class="standard-form-dialog compact-form-dialog" centered destroy-on-close :open="passwordDialogVisible" mask-closable :closable="false" @cancel="handlePasswordDialogClose" :after-close="restoreUserMenuFocus" :focus-trigger-after-close="false">
      <a-form :key="passwordDialogGeneration" ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ $t('user.passwordSecurity') }}</h3>
          <div class="account-password-form-grid">
            <a-form-item :label="$t('user.oldPassword')" name="oldPassword">
              <a-input-password :placeholder="$t('user.pleaseInputOldPassword')" v-model:value="passwordForm.oldPassword" />
            </a-form-item>
            <a-form-item :label="$t('user.newPassword')" name="newPassword">
              <a-input-password :placeholder="$t('user.pleaseInputNewPassword')" v-model:value="passwordForm.newPassword" />
            </a-form-item>
            <a-form-item :label="$t('user.confirmPassword')" name="confirmPassword">
              <a-input-password :placeholder="$t('user.pleaseConfirmPassword')" v-model:value="passwordForm.confirmPassword" />
            </a-form-item>
          </div>
        </section>
      </a-form>

      <template #footer>
        <div class="core-dialog-footer">
          <a-button @click="handlePasswordDialogClose">{{ $t('common.cancel') }}</a-button>
          <a-button type="primary" :loading="passwordSubmitLoading" @click="handlePasswordSubmit">
            {{ $t('common.confirm') }}
          </a-button>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from "@/types/api"
import { ref, reactive, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { FloatButton } from 'ant-design-vue'
import { useUserStore } from '@/store/user'
import { useThemeStore } from '@/store/theme'
import { notify, confirmAction } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import HeaderUtilityCapsule from '@/components/shell/HeaderUtilityCapsule.vue'
import BrandLogo from '@/components/shell/BrandLogo.vue'
import { takeLoginTopbarTransition } from '@/components/shell/loginTopbarTransition'
import ModuleNavigation from '@/components/navigation/ModuleNavigation.vue'
import { moduleRegistry } from '@/app/moduleRegistry'
import { accessibleNavigation } from '@/app/moduleManifest'
import {
  changeCurrentUserPassword,
  updateCurrentUserProfile
} from '@/api/auth'

const { t, te } = useI18n()
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const themeStore = useThemeStore()

const isCollapse = ref(false)
const isFloatingSidebarOpen = ref(false)
const isUserMenuOpen = ref(false)
const isSidebarFloatingMode = ref(false)
const userMenuTrigger = ref<HTMLElement | null>(null)
let profileDialogGeneration = 0
const profileDialogVisible = ref(false)
const profileLoading = ref(false)
const profileSubmitLoading = ref(false)
const passwordDialogVisible = ref(false)
const passwordSubmitLoading = ref(false)
const profileFormRef = ref()
const passwordFormRef = ref()
const currentRoute = computed(() => route)
const activeMenu = computed(() => route.path)
const openGroups = ref<(string | number)[]>([])
const setOpenGroups = (keys: (string | number)[]) => { openGroups.value = keys.slice(-1) }
watch(activeMenu, current => {
  const active = navigationGroups.value.find(group => group.children.some(leaf => leaf.path === current))
  if (active) openGroups.value = [active.name]
})
const headerFrame = ref()
const headerShell = ref()
const headerHeight = ref(0)
const sidebarToggle = ref()
const floatingSidebarTop = ref(86)
const contentScroll = ref<HTMLElement | null>(null)
const contentScrollbarWidth = ref(0)
let layoutObserver: ResizeObserver | undefined
onMounted(() => {
  if (!Array.isArray(userStore.userInfo.capabilities)) notify.warning(t('user.capabilitiesUnavailable'))
  const update = () => {
    headerHeight.value = headerFrame.value.offsetHeight
    floatingSidebarTop.value = headerShell.value.getBoundingClientRect().bottom + 10
    const scroll = contentScroll.value
    if (!scroll) return
    contentScrollbarWidth.value = scroll.offsetWidth - scroll.clientWidth
  }
  update()
  layoutObserver = new ResizeObserver(update)
  layoutObserver.observe(headerFrame.value)
  layoutObserver.observe(headerShell.value)
  if (contentScroll.value) layoutObserver.observe(contentScroll.value)
})
const BackTop = FloatButton.BackTop
const backTopTarget = () => contentScroll.value ?? document.body
const loginCapsuleStyle = ref<Record<string,string> | null>(null)
const topbarEnterTiming = { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
let topbarControlAnimations: Animation[] = []

function revealContentFocus({ target, currentTarget: scroll }: Event) {
  if (!(scroll instanceof HTMLElement) || !(target instanceof Element)) return
  if (!scroll.scrollTop) return
  const clearance = parseFloat(getComputedStyle(scroll).scrollPaddingBlockStart)
  const visibleTop = scroll.getBoundingClientRect().top + clearance
  const overlap = visibleTop - target.getBoundingClientRect().top
  if (overlap > 0) scroll.scrollTop -= Math.ceil(overlap)
}

function finishTopbarTransition() {
  for (const animation of topbarControlAnimations) animation.cancel()
  topbarControlAnimations = []
  loginCapsuleStyle.value = null
}

onMounted(async () => {
  const entry = takeLoginTopbarTransition()
  if (!entry || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const destination = route.fullPath
  await nextTick()
  const shell: HTMLElement = headerShell.value
  if (!shell || route.fullPath !== destination) return
  const bounds = shell.getBoundingClientRect()
  loginCapsuleStyle.value = {
    '--login-capsule-width': `${entry.bounds.width}px`,
    '--login-capsule-height': `${entry.bounds.height}px`,
    '--login-capsule-left': `${entry.bounds.left - bounds.left}px`,
    '--login-capsule-top': `${entry.bounds.top - bounds.top}px`,
    '--login-capsule-duration': `${topbarEnterTiming.duration}ms`,
    '--login-capsule-easing': topbarEnterTiming.easing
  }
  topbarControlAnimations = Array.from(shell.querySelectorAll('[data-topbar-control]'), (control, index) => {
    const start = entry.controls[index]
    const end = control.getBoundingClientRect()
    return control.animate([
      { translate: `${start.left - end.left}px ${start.top - end.top}px` },
      { translate: 'none' }
    ], { ...topbarEnterTiming, fill: 'both' })
  })
})

watch(() => route.fullPath, finishTopbarTransition)

let floatingSidebarTimer: number | null = null
let userMenuTimer: number | null = null
let sidebarTransitionTimer: number | null = null

const profileForm = reactive({
  name: '',
  phone: '',
  email: ''
})

const passwordDialogGeneration = ref(0)
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule: unknown, value: string, callback: (error?: string) => void) => {
  if (!value) {
    callback(t('user.pleaseConfirmPassword'))
    return
  }
  if (value !== passwordForm.newPassword) {
    callback(t('user.passwordMismatch'))
    return
  }
  callback()
}

const profileRules = {
  name: [
    { required: true, message: t('user.pleaseInputName'), trigger: 'blur' as const }
  ],
  email: [
    { type: 'email' as const, message: t('user.invalidEmail'), trigger: 'blur' as const }
  ]
}

const passwordRules = {
  oldPassword: [
    { required: true, message: t('user.pleaseInputOldPassword'), trigger: 'blur' as const }
  ],
  newPassword: [
    { required: true, message: t('user.pleaseInputNewPassword'), trigger: 'blur' as const },
    { min: 6, max: 20, message: t('user.passwordLength'), trigger: 'blur' as const }
  ],
  confirmPassword: [
    { validator: validateConfirmPassword, trigger: 'blur' as const }
  ]
}

const navigationGroups = computed(() => accessibleNavigation(moduleRegistry, userStore))
onMounted(() => {
  const active = navigationGroups.value.find(group => group.children.some(leaf => leaf.path === activeMenu.value))
  if (active) openGroups.value = [active.name]
})

const getRoleLabel = (role = "") => {
  const roleKeyMap: Record<string,string> = {
    'admin': 'admin',
    'supervisor': 'supervisor',
    'operator': 'operator',
    '管理员': 'admin',
    '班组长': 'supervisor',
    '操作员': 'operator'
  }
  const key = roleKeyMap[role] || role
  return t(`system.roles.${key}`) || role
}

const toggleCollapse = () => {
  isFloatingSidebarOpen.value = false
  clearSidebarTransitionTimer()

  if (isCollapse.value) {
    isSidebarFloatingMode.value = false
    window.requestAnimationFrame(() => {
      isCollapse.value = false
    })
    return
  }

  isCollapse.value = true
  isSidebarFloatingMode.value = false
  sidebarTransitionTimer = window.setTimeout(() => {
    if (isCollapse.value) {
      isSidebarFloatingMode.value = true
    }
  }, 320)
}

const clearFloatingSidebarTimer = () => {
  if (floatingSidebarTimer) {
    window.clearTimeout(floatingSidebarTimer)
    floatingSidebarTimer = null
  }
}

const clearUserMenuTimer = () => {
  if (userMenuTimer) {
    window.clearTimeout(userMenuTimer)
    userMenuTimer = null
  }
}

const clearSidebarTransitionTimer = () => {
  if (sidebarTransitionTimer) {
    window.clearTimeout(sidebarTransitionTimer)
    sidebarTransitionTimer = null
  }
}

const openFloatingSidebar = () => {
  if (!isCollapse.value) {
    return
  }
  clearFloatingSidebarTimer()
  isFloatingSidebarOpen.value = true
}

const scheduleFloatingSidebarClose = () => {
  if (!isCollapse.value) {
    return
  }
  clearFloatingSidebarTimer()
  floatingSidebarTimer = window.setTimeout(() => {
    isFloatingSidebarOpen.value = false
  }, 180)
}

const handleTriggerEnter = () => {
  openFloatingSidebar()
}

const handleTriggerLeave = () => {
  scheduleFloatingSidebarClose()
}

const dismissFloatingSidebar = (event: Event) => {
  if (!isCollapse.value || !isFloatingSidebarOpen.value) return
  event.stopPropagation()
  sidebarToggle.value?.focus()
  clearFloatingSidebarTimer()
  isFloatingSidebarOpen.value = false
}

const handleSidebarEnter = () => {
  openFloatingSidebar()
}

const handleSidebarLeave = () => {
  scheduleFloatingSidebarClose()
}

const handleMenuSelect = () => {
  if (isCollapse.value) {
    isFloatingSidebarOpen.value = false
  }
}

const openUserMenu = () => {
  clearUserMenuTimer()
  isUserMenuOpen.value = true
}

const scheduleUserMenuClose = () => {
  clearUserMenuTimer()
  userMenuTimer = window.setTimeout(() => {
    isUserMenuOpen.value = false
  }, 140)
}

const toggleUserMenu = () => {
  clearUserMenuTimer()
  isUserMenuOpen.value = !isUserMenuOpen.value
}

const handleUserMenuEnter = () => {
  openUserMenu()
}

const handleUserMenuLeave = () => {
  scheduleUserMenuClose()
}

const handleUserMenuFocusOut = (event: FocusEvent) => {
  if (event.currentTarget instanceof Node && event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
    return
  }
  scheduleUserMenuClose()
}

const fillProfileForm = (userInfo: Partial<import('@/api/auth').User> = {}) => {
  profileForm.name = userInfo.name || ''
  profileForm.phone = userInfo.phone || ''
  profileForm.email = userInfo.email || ''
}

const getAccountErrorMessage = (caught: unknown, fallback: string) => {
  const error = apiFailure(caught)
  const code = error?.errorCode || error?.error_code || error?.data?.errorCode || error?.response?.data?.errorCode || error?.message
  const key = code ? `user.errorCodes.${code}` : ''

  if (key && te(key)) {
    return t(key)
  }

  const detail = error.response?.data?.detail
  return typeof detail === 'string' && detail || error.message || fallback
}

const restoreUserMenuFocus = () => {
  if (profileDialogVisible.value || passwordDialogVisible.value) return
  userMenuTrigger.value?.focus({ preventScroll: true })
  isUserMenuOpen.value = false
}

const openProfileDialog = async () => {
  const current = ++profileDialogGeneration
  isUserMenuOpen.value = false
  fillProfileForm(userStore.userInfo)
  profileDialogVisible.value = true
  profileLoading.value = true

  try {
    const currentUser = await userStore.refreshSession()
    if (!currentUser) return
    if (current === profileDialogGeneration) fillProfileForm(currentUser)
  } catch (error) {
    if (current === profileDialogGeneration) notify.error(getAccountErrorMessage(error, t('user.profileLoadFailed')))
  } finally {
    if (current === profileDialogGeneration) profileLoading.value = false
  }
}

const openPasswordDialog = () => {
  isUserMenuOpen.value = false
  passwordDialogVisible.value = true
}

const handleProfileSubmit = async () => {
  if (!profileFormRef.value || profileLoading.value || profileSubmitLoading.value) return

  const current = profileDialogGeneration
  const valid = await profileFormRef.value.validate().catch(() => false)
  if (!valid || current !== profileDialogGeneration || profileSubmitLoading.value) return

  profileSubmitLoading.value = true
  try {
    const updatedUser = await updateCurrentUserProfile({
      name: profileForm.name,
      phone: profileForm.phone,
      email: profileForm.email
    })
    userStore.setUserInfo(updatedUser)
    if (current === profileDialogGeneration) handleProfileDialogClose()
    notify.success(t('user.profileSaveSuccess'))
  } catch (error) {
    if (current === profileDialogGeneration) notify.error(getAccountErrorMessage(error, t('user.profileSaveFailed')))
  } finally {
    profileSubmitLoading.value = false
  }
}

const handlePasswordSubmit = async () => {
  if (!passwordFormRef.value || passwordSubmitLoading.value) return

  const current = passwordDialogGeneration.value
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid || current !== passwordDialogGeneration.value || passwordSubmitLoading.value) return

  passwordSubmitLoading.value = true
  try {
    const result = await changeCurrentUserPassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    })
    if (current === passwordDialogGeneration.value) handlePasswordDialogClose()

    if (result?.requiresRelogin || ('requires_relogin' in result && result.requires_relogin)) {
      userStore.clearSession()
      notify.success(t('user.passwordChangedRelogin'))
      router.replace('/login')
      return
    }

    notify.success(t('user.passwordChanged'))
  } catch (error) {
    notify.error(getAccountErrorMessage(error, t('user.passwordChangeFailed')))
  } finally {
    passwordSubmitLoading.value = false
  }
}

const handleProfileDialogClose = () => {
  profileDialogGeneration++
  profileDialogVisible.value = false
  profileLoading.value = false
  profileFormRef.value?.resetFields()
}

const clearPasswordForm = () => {
  passwordFormRef.value?.clearValidate()
  passwordForm.oldPassword = ''
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
}

const handlePasswordDialogClose = () => {
  passwordDialogGeneration.value++
  passwordDialogVisible.value = false
  clearPasswordForm()
}

const handleLogout = async () => {
  try {
    isUserMenuOpen.value = false
    await confirmAction(
      t('user.logoutConfirm'),
      t('common.tip'),
      { type: 'warning', returnFocus: restoreUserMenuFocus }
    )

    await userStore.logout()

    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')

    notify.success(t('user.logoutSuccess'))

    router.replace('/login')
  } catch (error) {
    // 取消退出
  }
}

onBeforeUnmount(() => {
  passwordDialogGeneration.value++
  clearPasswordForm()
  layoutObserver?.disconnect()
  finishTopbarTransition()
  clearFloatingSidebarTimer()
  clearUserMenuTimer()
  clearSidebarTransitionTimer()
})
</script>

<style scoped>
.main-layout {
  display: flex;
  --layout-gutter: 20px;
  container-type: inline-size;
  height: 100vh;
  background: transparent;
}

.main-container {
  --content-gutter: var(--layout-gutter);
  --header-outset: 6px;
  --header-gap: 14px;
  --header-underlay: calc(var(--header-height) + var(--header-gap));
  flex: 1 1 auto;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-width: 0;
}

.sidebar {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  padding: 0;
  background: var(--sidebar-bg);
  border-right: 1px solid var(--border-primary);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  transition:
    width 320ms cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity var(--transition-normal),
    transform var(--transition-normal),
    background-color var(--transition-normal);
  min-height: 0;
  overflow-x: hidden;
}

.sidebar-hidden {
  position: fixed;
  top: var(--floating-sidebar-top);
  left: var(--layout-gutter);
  z-index: 2200;
  width: 236px !important;
  height: auto;
  max-height: calc(100dvh - var(--floating-sidebar-top) - var(--layout-gutter));
  border: 1px solid var(--border-primary);
  border-radius: 16px;
  box-shadow: var(--shadow-xl);
  opacity: 0;
  pointer-events: none;
  transform: translateX(calc(-100% - 32px));
  overflow-y: auto;
}

.sidebar-hidden.sidebar-floating-open {
  opacity: 1;
  pointer-events: auto;
  transform: translateX(0);
}

.nav-menu {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  background: transparent;
  padding: 18px 14px 14px;
}

.nav-menu.ant-menu-root.ant-menu-inline { border-inline-end: 0; }

.nav-menu :deep(.ant-menu-submenu > .ant-menu-inline) { background: transparent !important; }

.sidebar-brand-footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  min-height: 96px;
  padding: 12px 20px;
}

.sidebar-brand-surface {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  height: 72px;
}

.sidebar-brand-logo {
  width: 100%;
  height: 100%;
}

:deep(.ant-menu-item),
:deep(.ant-menu-submenu-title) {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  color: var(--sidebar-text);
}

:deep(.ant-menu-title-content) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.ant-menu-item-selected),
:deep(.ant-menu-item-selected:hover) {
  color: var(--sidebar-active);
  background-color: var(--sidebar-active-bg);
}

:deep(.ant-menu-submenu .ant-menu-item) {
  min-width: 0;
}

:deep(.ant-menu-submenu-title:hover),
:deep(.ant-menu-item:hover) {
  color: var(--sidebar-active);
  background-color: var(--sidebar-active-bg);
}

.header {
  position: relative;
  flex: none;
  z-index: 1200;
  min-height: 76px;
  padding: 10px calc(var(--content-gutter) - var(--header-outset)) 0;
  padding-inline-end: calc(var(--content-gutter) - var(--header-outset) + var(--content-scrollbar-width));
  background: transparent;
  border-bottom: 0;
  overflow: visible;
}

.header-shell {
  --topbar-radius: 27px;
  position: relative;
  container-name: app-header;
  container-type: inline-size;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 64px;
  gap: 16px;
  padding: 11px 13px;
  border-radius: var(--topbar-radius);
  isolation: isolate;
}

@media (prefers-reduced-transparency: reduce), (forced-colors: active) {
  .main-container { --header-underlay: 0px; }
}

.header-shell--entering .header-shell-surface {
  animation: header-capsule-enter var(--login-capsule-duration) var(--login-capsule-easing) both;
}

.header-shell--entering .header-left,
.header-shell--entering .user-menu {
  animation: header-content-enter 240ms ease 180ms both;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.collapse-btn {
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border-primary);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.02);
  cursor: pointer;
  color: var(--text-secondary);
  appearance: none;
}

.collapse-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
  background: rgba(255, 255, 255, 0.05);
}

.collapse-btn-active {
  color: var(--primary);
  border-color: color-mix(in srgb, var(--primary) 35%, transparent);
  background: var(--primary-subtle);
}

.collapse-btn:focus-visible,
.user-info:focus-visible,
.user-menu-action:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.menu-lines {
  display: grid;
  gap: 3px;
}

.menu-lines > span {
  width: 16px;
  height: 2px;
  border-radius: 1px;
  background: currentColor;
}

.header-copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.header-breadcrumb {
  white-space: nowrap;
  min-width: 0;
  overflow: hidden;
}

.header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex: 0 0 auto;
  flex-wrap: wrap;
}

.header-brand-zone {
  position: absolute;
  top: 50%;
  left: 50%;
  width: clamp(196px, 16vw, 252px);
  height: 56px;
  pointer-events: none;
  transform: translate(-50%, -50%);
}

.header-brand-surface {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.header-brand-logo {
  width: 100%;
  height: 100%;
}

.user-menu {
  position: relative;
}

.user-info {
  display: flex;
  align-items: center;
  height: 44px;
  box-sizing: border-box;
  gap: 10px;
  cursor: pointer;
  padding: 0 10px 0 6px;
  border: 1px solid var(--border-primary);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.03);
  color: inherit;
  transition: all var(--transition-normal);
  appearance: none;
}

.user-info:hover {
  border-color: var(--border-strong);
  background: rgba(255, 255, 255, 0.05);
  box-shadow: var(--shadow-sm);
}

.user-avatar {
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: var(--primary-on-solid);
}

.username {
  font-weight: 510;
  color: var(--text-primary);
}

.role-tag {
  border: none;
}

.user-menu-panel {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  z-index: 2500;
  min-width: 168px;
  padding: 8px;
  border: 1px solid var(--border-primary);
  border-radius: 14px;
  background: var(--bg-dialog);
  box-shadow: var(--shadow-xl);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
}

.user-menu-panel::before {
  position: absolute;
  top: -7px;
  right: 48px;
  width: 12px;
  height: 12px;
  content: "";
  border-top: 1px solid var(--border-primary);
  border-left: 1px solid var(--border-primary);
  background: var(--bg-dialog);
  transform: rotate(45deg);
}

.user-menu-action {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  width: 100%;
  height: 44px;
  gap: 10px;
  padding: 0 14px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  cursor: pointer;
  appearance: none;
}

.user-menu-action:hover {
  background: var(--sidebar-active-bg);
  color: var(--text-primary);
}

.account-password-form-grid {
  display: grid;
  gap: 18px;
}

.user-menu-fade-enter-active,
.user-menu-fade-leave-active {
  transition: opacity var(--transition-fast), transform var(--transition-fast);
}

.user-menu-fade-enter-from,
.user-menu-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.main-content {
  background: transparent;
  /* 首屏留出顶栏和间距，滚动视口延伸到玻璃背后。 */
  margin-block-start: calc(var(--header-gap) - var(--header-underlay));
  padding: var(--header-underlay) var(--content-gutter) var(--content-gutter);
  scroll-padding-block-start: var(--header-underlay);
  overflow-y: auto;
  flex: 1;
}

.content-shell {
  width: 100%;
}

:deep(.main-backtop.ant-float-btn) {
  inset-inline-end: 32px;
  inset-block-end: 84px;
  width: 44px;
  height: 44px;
  color: var(--primary);
  background: var(--header-glass-bg);
  border: 1px solid var(--border-primary);
  box-shadow: var(--header-glass-shadow);
  backdrop-filter: blur(22px) saturate(1.08);
  -webkit-backdrop-filter: blur(22px) saturate(1.08);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast),
    box-shadow var(--transition-fast);
}

:deep(.main-backtop .ant-float-btn-body) { background: transparent; }
:deep(.main-backtop .ant-float-btn-icon) { color: inherit; }

:deep(.main-backtop.ant-float-btn:hover),
:deep(.main-backtop.ant-float-btn:focus-visible) {
  color: var(--primary);
  background: var(--primary-subtle);
  border-color: var(--border-strong);
  box-shadow: var(--header-glass-shadow);
  transform: translateY(-1px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

:deep(.ant-breadcrumb ol) { flex-wrap: nowrap; }

:deep(.ant-breadcrumb li:last-child) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

@container app-header (max-width: 850px) {
  .header-breadcrumb :deep(.ant-breadcrumb li:not(:last-child)) {
    display: none;
  }
}

:deep(.ant-breadcrumb-link),
:deep(.ant-breadcrumb-link a) {
  color: var(--text-secondary);
  font-weight: 510;
}

:deep(.ant-breadcrumb-link a:hover) {
  color: var(--primary);
}

:deep(.ant-breadcrumb-separator) {
  color: var(--text-muted);
}

:deep(.ant-breadcrumb-item:last-child .ant-breadcrumb-link) {
  color: var(--text-primary);
  font-weight: 590;
}

@keyframes header-capsule-enter {
  from {
    width: var(--login-capsule-width);
    height: var(--login-capsule-height);
    left: var(--login-capsule-left);
    top: var(--login-capsule-top);
  }
  to { width: 100%; height: 100%; left: 0; top: 0; }
}

@keyframes header-content-enter {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .header-shell--entering .header-shell-surface,
  .header-shell--entering .header-left,
  .header-shell--entering .user-menu,
  .fade-enter-active,
  .fade-leave-active {
    animation: none;
    transition: none;
  }
}

@container app-header (max-width: 1600px) {
  .header-brand-zone {
    display: none;
  }
}

@media (max-width: 768px) {
  .main-container {
    --content-gutter: 12px;
    --header-outset: 0px;
    --header-gap: 12px;
  }

  .sidebar {
    padding: 0;
  }

  .nav-menu {
    padding: 0 10px 12px;
  }

  .sidebar-brand-footer {
    min-height: 84px;
    padding: 14px 16px;
  }

  .sidebar-brand-surface {
    width: 160px;
    height: 56px;
  }

  .header {
    min-height: 132px;
    padding-block-start: 12px;
  }

  .header-shell {
    --topbar-radius: 22px;
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
  }

  .header-left,
  .header-right {
    width: 100%;
    justify-content: space-between;
    gap: 8px;
  }

  .username {
    display: none;
  }

  :deep(.main-backtop.ant-float-btn) {
    inset-inline-end: 18px;
  }

  .sidebar-hidden { left: 12px; }
}
</style>
