<!-- 排班预览使用项目主题、品牌和顶部工具，侧栏只提供本次业务入口。 -->
<template>
  <el-config-provider :locale="locale === 'zh-CN' ? zhCn : en">
    <div class="preview-shell" :class="{ 'sidebar-collapsed': collapsed }">
      <aside v-if="!collapsed" class="preview-sidebar">
        <div class="preview-module"><el-icon><Calendar /></el-icon>{{ t('schedule.module') }}</div>
        <el-menu :default-active="String(route.name || 'calendar')" class="preview-nav" @select="go">
          <el-menu-item v-for="[name, icon] in navigation" :key="name" :index="name">
            <el-icon><component :is="icon" /></el-icon>
            <span>{{ t('schedule.' + name) }}</span>
          </el-menu-item>
        </el-menu>
        <footer class="preview-brand"><BrandLogo /></footer>
      </aside>
      <main class="preview-main">
        <header class="preview-header">
          <div class="preview-crumbs">
            <button class="preview-shell-button" type="button" :aria-label="t('schedule.toggleSidebar')"
              :aria-expanded="!collapsed" @click="collapsed = !collapsed">
              <el-icon><Expand v-if="collapsed" /><Fold v-else /></el-icon>
            </button>
            <el-breadcrumb separator="/">
              <el-breadcrumb-item>{{ t('schedule.module') }}</el-breadcrumb-item>
              <el-breadcrumb-item>{{ t('schedule.' + (route.name || 'calendar')) }}</el-breadcrumb-item>
            </el-breadcrumb>
          </div>
          <div class="preview-utilities">
            <span class="preview-sample">{{ t('schedule.sample') }}</span>
            <ThemeToggle role="button" tabindex="0"
              :aria-label="t(themeStore.isDark ? 'common.switchToLight' : 'common.switchToDark')"
              @keydown.enter.prevent="themeStore.toggleTheme()" @keydown.space.prevent="themeStore.toggleTheme()" />
            <button class="preview-shell-button preview-language" type="button" :aria-label="t('schedule.toggleLanguage')"
              @click="locale = locale === 'zh-CN' ? 'en-US' : 'zh-CN'">{{ locale === 'zh-CN' ? 'EN' : '中' }}</button>
          </div>
        </header>
        <router-view v-slot="{ Component }"><keep-alive><component :is="Component" /></keep-alive></router-view>
      </main>
    </div>
  </el-config-provider>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Calendar, Tickets, Setting, Expand, Fold } from '@element-plus/icons-vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import BrandLogo from '@/components/shell/BrandLogo.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useThemeStore } from '@/store/theme'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()
const collapsed = ref(false)
const navigation = [['calendar', Calendar], ['records', Tickets], ['config', Setting]]
const go = name => router.push({ name })
themeStore.initTheme()
watch(locale, value => { document.documentElement.lang = value }, { immediate: true })
</script>
