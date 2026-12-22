/** 为 PW 应用与页面提供主题、语言和独立浮层宿主。 */
import theme from 'ant-design-vue/es/theme'
import enUS from 'ant-design-vue/es/locale/en_US'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
// 日期面板的月份和星期由 Day.js 的语言包提供。
import 'dayjs/locale/zh-cn'
import { computed, onMounted, onUnmounted, shallowRef, watch } from 'vue'
import { useThemeStore } from '@/store/theme'

// 保留暗色派生调色，同时让主动作和复选框使用 PW 精确主色。
const darkAlgorithm: typeof theme.darkAlgorithm = seed => ({
  ...theme.darkAlgorithm(seed),
  colorPrimary: seed.colorPrimary
})

export function usePwAntPage(locale: import('vue').Ref<string>, antPrefix?: string, popupClass?: string) {
  const store = useThemeStore()
  const antTheme = shallowRef()
  const antLocale = computed(() => locale.value === 'zh-CN' ? zhCN : enUS)
  watch(() => store.isDark, dark => {
    const root = document.documentElement
    const style = getComputedStyle(root)
    const token = (name: string) => style.getPropertyValue(name).trim()
    const surface = token('--bg-dialog')
    const onPrimary = token('--primary-on-solid')
    const focus = token('--focus-ring')
    const text = token('--text-primary')

    antTheme.value = {
      algorithm: dark ? darkAlgorithm : theme.defaultAlgorithm,
      token: {
        zIndexPopupBase: 2300,
        colorPrimary: token('--primary'),
        colorLink: token('--primary'),
        colorLinkHover: token('--primary-light'),
        colorLinkActive: token('--primary-dark'),
        colorPrimaryHover: token('--primary-light'),
        colorPrimaryActive: token('--primary-dark'),
        colorPrimaryBg: token('--primary-subtle'),
        colorPrimaryText: token('--primary'),
        colorPrimaryTextHover: token('--primary-light'),
        colorPrimaryTextActive: token('--primary-dark'),
        colorPrimaryBorder: focus,
        colorPrimaryBorderHover: focus,
        controlOutline: focus,
        colorText: text,
        colorTextHeading: text,
        colorTextSecondary: token('--text-secondary'),
        colorTextPlaceholder: token('--text-secondary'),
        colorBgBase: surface,
        colorBgContainer: surface,
        colorBgElevated: surface,
        colorBorder: token('--border-strong'),
        colorBorderSecondary: token('--border-primary'),
        colorError: token('--danger'),
        fontFamily: token('--font-sans'),
        fontSize: 13,
        borderRadius: Number.parseInt(token('--control-radius'), 10),
        borderRadiusLG: 14,
        controlHeight: 32,
        controlHeightSM: 24
      },
      components: {
        Button: { colorTextLightSolid: onPrimary },
        Checkbox: { borderRadiusSM: 3, colorWhite: onPrimary },
        Pagination: { borderRadius: 6 }
      }
    }
  }, { immediate: true, flush: 'post' })
  const popupHost = shallowRef<HTMLElement | null>(null)
  const getPagePopup = () => popupHost.value ?? document.body
  onMounted(() => {
    if (!popupClass) return
    const host = document.createElement('div')
    host.className = popupClass
    document.body.append(host)
    popupHost.value = host
  })
  // 子组件先卸载 Teleport 及其滚动锁，再移除宿主。
  onUnmounted(() => popupHost.value ?? document.body?.remove())

  return { antPrefix, antTheme, antLocale, popupHost, getPagePopup }
}
