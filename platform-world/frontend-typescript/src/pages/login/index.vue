<!--
  文件路径: /frontend-typescript/src/pages/login/index.vue
  功能描述: 登录内容页
  主要功能:
    - 用户登录认证
    - 演示账号填充
    - 未登录布局内内容渲染
-->
<template>
  <div class="login-container">
    <div class="login-shell">
      <section class="login-hero">
        <div class="hero-brand-surface">
          <BrandLogo class="hero-brand-logo" variant="hero" />
        </div>

        <div class="hero-copy">
          <h1 class="brand-title" :class="{ 'brand-title--only': !subtitle }">{{ $t('common.systemTitle') }}</h1>
          <p v-if="subtitle" class="brand-subtitle">{{ subtitle }}</p>
        </div>
      </section>

      <section class="login-card">
        <h2 class="login-heading">
          <SafetyCertificateOutlined class="login-heading-icon" aria-hidden="true" />
          <span>{{ $t('login.login') }}</span>
        </h2>

        <a-form ref="loginFormRef" :model="loginForm" :rules="loginRules" class="login-form" @finish="handleLogin">
          <a-form-item name="username">
            <a-input :placeholder="$t('login.username')" :aria-label="$t('login.username')" autocomplete="username" size="large" class="login-input" v-model:value="loginForm.username" allow-clear><template #prefix><User /></template></a-input>
          </a-form-item>

          <a-form-item name="password">
            <a-input-password :placeholder="$t('login.password')" :aria-label="$t('login.password')" autocomplete="current-password" size="large" class="login-input" v-model:value="loginForm.password"><template #prefix><Lock /></template></a-input-password>
          </a-form-item>

          <div class="form-row">
            <a-checkbox class="remember-checkbox" v-model:checked="rememberMe">
              {{ $t('login.rememberMe') }}
            </a-checkbox>
          </div>

          <a-form-item>
            <a-button type="primary" size="large" :loading="loading" class="login-btn" html-type="submit">
              {{ loading ? $t('login.loggingIn') : $t('login.login') }}
            </a-button>
          </a-form-item>
        </a-form>

        <component :is="DemoAccountCard" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from "@/types/api"
import { computed, h, nextTick, onBeforeUnmount, ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { notify } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import { InfoCircleOutlined as InfoFilled, SafetyCertificateOutlined } from '@ant-design/icons-vue'
import { isLoginDemoAccountsEnabled } from '@/config/permissions'
import BrandLogo from '@/components/shell/BrandLogo.vue'
import { prepareLoginTopbarTransition, cancelLoginTopbarTransition } from '@/components/shell/loginTopbarTransition'

const router = useRouter()
const userStore = useUserStore()
const { t } = useI18n()
const subtitle = computed(() => t('login.subtitle'))

const loginFormRef = ref()
const loading = ref(false)
const rememberMe = ref(false)

let active = true
onBeforeUnmount(() => { active = false })

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = computed(() => ({
  username: [
    { required: true, message: t('login.rules.usernameRequired'), trigger: 'blur' as const },
    { min: 3, max: 20, message: t('login.rules.usernameLength'), trigger: 'blur' as const }
  ],
  password: [
    { required: true, message: t('login.rules.passwordRequired'), trigger: 'blur' as const },
    { min: 6, max: 20, message: t('login.rules.passwordLength'), trigger: 'blur' as const }
  ]
}))

// 让正式构建同时移除开发示例的界面和预填数据。
const DemoAccountCard = __PW_LOGIN_DEMO_ACCOUNTS__ && isLoginDemoAccountsEnabled ? () => {
  const accounts = [
    { role: 'supervisor', username: 'supervisor', password: 'supervisor123' },
    { role: 'operator', username: 'operator', password: 'operator123' }
  ]
  return h('div', { class: 'demo-card' }, [
    h('div', { class: 'demo-card-header' }, [
      h(InfoFilled, { class: 'pw-icon' }),
      h('span', t('login.demoAccount'))
    ]),
    h('div', { class: 'demo-card-body' }, accounts.map(account => h('button', {
      type: 'button',
      key: account.role,
      class: 'demo-account-item',
      onClick: () => {
        loginForm.username = account.username
        loginForm.password = account.password
      }
    }, [
      h('span', { class: 'demo-role' }, t(`login.roles.${account.role}`)),
      h('span', { class: 'demo-username' }, account.username)
    ])))
  ])
} : null

const handleLogin = async () => {
  if (!loginFormRef.value || loading.value) return

  loading.value = true
  let transition
  try {
    const valid = await loginFormRef.value.validate().then(() => true, () => false)
    if (!valid || !active) return

    await userStore.login(loginForm)
    if (!active || router.currentRoute.value.name !== 'Login') return

    if (rememberMe.value) {
      localStorage.setItem('rememberedUsername', loginForm.username)
    } else {
      localStorage.removeItem('rememberedUsername')
    }

    notify.success(t('common.success'))
    transition = prepareLoginTopbarTransition()
    await router.replace('/')
    await nextTick()
  } catch (error) {
    if (!active) return
    console.error('登录错误:', error)
    const failure = apiFailure(error)
    const status = failure.response?.status ?? failure.code
    const messageKey = Number(status) === 401
      ? 'login.messages.invalidCredentials'
      : 'login.messages.failed'
    notify.error(t(messageKey))
  } finally {
    cancelLoginTopbarTransition(transition)
    loading.value = false
  }
}

const rememberedUsername = localStorage.getItem('rememberedUsername')
if (rememberedUsername) {
  loginForm.username = rememberedUsername
  rememberMe.value = true
}
</script>

<style scoped>
.login-container {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1120px;
}

.login-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  overflow: hidden;
  border: 1px solid var(--border-primary);
  border-radius: 32px;
  background: var(--bg-panel);
  box-shadow: var(--shadow-xl);
  backdrop-filter: blur(30px);
  -webkit-backdrop-filter: blur(30px);
}

.login-hero,
.login-card {
  position: relative;
  padding: 40px;
}

.login-hero {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  min-height: 540px;
  background: var(--bg-glow);
  border-right: 1px solid var(--border-secondary);
}

.hero-brand-surface {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: min(224px, 100%);
  height: 80px;
}

.hero-brand-logo {
  width: 100%;
  height: 100%;
}

.hero-copy {
  max-width: 460px;
  overflow-wrap: anywhere;
}

.brand-title {
  margin: 0 0 16px;
  font-size: clamp(40px, 6vw, 64px);
  line-height: 1.08;
  letter-spacing: -0.05em;
  font-weight: 590;
  color: var(--text-primary);
}

.brand-title--only {
  margin-bottom: 0;
}

.brand-subtitle {
  margin: 0;
  max-width: 360px;
  font-size: 16px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.login-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.login-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  font-size: 20px;
  line-height: 1.35;
  font-weight: 590;
  letter-spacing: -0.03em;
  color: var(--text-primary);
}

.login-heading-icon {
  flex: 0 0 auto;
  font-size: 18px;
  color: var(--primary);
}

.login-form {
  text-align: left;
}

.login-form :deep(.ant-form-item) {
  margin-bottom: 18px;
}

.login-input {
  --pw-input-height: 48px;
}

.login-input.ant-input-affix-wrapper,
.login-input.ant-input-affix-wrapper > :deep(.ant-input) {
  box-shadow: none !important;
}

.login-input.ant-input-affix-wrapper > :deep(.ant-input) {
  background: transparent;
  border: 0;
}

.form-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 18px;
}

.remember-checkbox {
  color: var(--text-secondary);
}

.login-btn {
  width: 100%;
  height: 48px;
  font-size: 15px;
  font-weight: 590;
  border-radius: 14px;
  box-shadow: 0 22px 44px color-mix(in srgb, var(--primary) 24%, transparent);
}

.demo-card {
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-primary);
}

.login-card :deep(.demo-card-header) {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  color: var(--text-secondary);
  font-weight: 510;
}

.login-card :deep(.demo-card-body) {
  display: grid;
  gap: 10px;
}

.login-card :deep(.demo-account-item) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 14px;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--border-secondary);
}

.login-card :deep(.demo-account-item:hover) {
  border-color: var(--border-primary);
  background: rgba(255, 255, 255, 0.05);
}

.login-card :deep(.demo-role) {
  font-weight: 510;
  color: var(--text-primary);
}

.login-card :deep(.demo-username) {
  font-family: var(--font-mono);
  color: var(--text-secondary);
  font-size: 13px;
}

@media (max-width: 980px) {
  .login-shell {
    grid-template-columns: minmax(0, 1fr);
  }

  .login-hero {
    min-height: auto;
    border-right: none;
    border-bottom: 1px solid var(--border-secondary);
  }
}

@media (max-width: 768px) {
  .login-hero,
  .login-card {
    padding: 24px 20px;
  }

  .hero-brand-surface {
    width: min(192px, 100%);
    height: 68px;
  }

  .brand-title {
    font-size: 38px;
  }
}
</style>
