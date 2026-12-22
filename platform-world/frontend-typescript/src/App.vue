<!--
  文件路径: /frontend-typescript/src/App.vue
  功能描述: 应用根组件，提供路由视图容器
  主要功能:
    - 路由视图渲染
    - 全局样式定义
    - 浏览器标题跟随全局 i18n 系统名称
-->
<template>
  <a-config-provider :locale="antLocale" :theme="antTheme" :auto-insert-space-in-button="false">
    <a-app :message="{ top: 'auto' }">
      <PwFeedbackHost><router-view /></PwFeedbackHost>
    </a-app>
  </a-config-provider>
</template>

<script setup lang="ts">
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { PwFeedbackHost } from '@/components/common/pwFeedback'
import { usePwAntPage } from '@/components/common/usePwAntPage'

const { locale, t } = useI18n()
const { antTheme, antLocale } = usePwAntPage(locale)

watchEffect(() => {
  document.title = t('common.systemTitle')
})

</script>

<style>
* {
  margin: 0;
  padding: 0;
}

html, body, #app {
  height: 100%;
}

body {
  font-family: var(--font-sans);
}

#app {
  position: relative;
}
.ant-app { height: 100%; }
.ant-message { top: auto; bottom: 24px; }
</style>
