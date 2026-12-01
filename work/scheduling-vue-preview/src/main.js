// 预览入口。路由只装配排班界面，示例数据保存在页面运行期间。
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createRouter, createWebHashHistory } from 'vue-router'
import {
  ElAlert, ElBreadcrumb, ElBreadcrumbItem, ElButton, ElCalendar, ElCheckbox, ElConfigProvider,
  ElDatePicker, ElDialog, ElForm, ElFormItem, ElIcon, ElInput, ElInputNumber, ElMenu, ElMenuItem,
  ElOption, ElPagination, ElRadioButton, ElRadioGroup, ElSelect, ElSwitch, ElTable, ElTableColumn,
  ElTag, ElTooltip,
} from 'element-plus'
import 'element-plus/dist/index.css'
import '@/styles/theme.css'
import './preview.css'
import commonZh from '@/locales/zh-CN/common.json'
import commonEn from '@/locales/en-US/common.json'
import zh from './locales/zh-CN.json'
import en from './locales/en-US.json'
import App from './App.vue'
import CalendarPage from './CalendarPage.vue'
import RecordsPage from './RecordsPage.vue'
import ConfigPage from './ConfigPage.vue'

const i18n = createI18n({
  legacy: false, locale: 'zh-CN', fallbackLocale: 'zh-CN',
  messages: { 'zh-CN': { common: commonZh, schedule: zh }, 'en-US': { common: commonEn, schedule: en } },
})

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/calendar' },
    { path: '/calendar', name: 'calendar', component: CalendarPage },
    { path: '/records', name: 'records', component: RecordsPage },
    { path: '/config', name: 'config', component: ConfigPage },
  ],
})

const app = createApp(App).use(createPinia()).use(router).use(i18n)
const components = [
  ElAlert, ElBreadcrumb, ElBreadcrumbItem, ElButton, ElCalendar, ElCheckbox, ElConfigProvider,
  ElDatePicker, ElDialog, ElForm, ElFormItem, ElIcon, ElInput, ElInputNumber, ElMenu, ElMenuItem,
  ElOption, ElPagination, ElRadioButton, ElRadioGroup, ElSelect, ElSwitch, ElTable, ElTableColumn,
  ElTag, ElTooltip,
]
for (const component of components) app.component(component.name, component)
app.mount('#app')
