/// <reference types="ant-design-vue/typings/global" />
// 与 main.ts 实际注册的图标和 App 对应。
type Icons = typeof import('../main').pwIcons
import type { AriaAttributes } from 'vue'
declare module 'vue' {
  interface ComponentCustomProps extends AriaAttributes {
    title?: string
    role?: string
    form?: string
    'aria-description'?: string
    novalidate?: boolean | ''
    inputmode?: string
    onKeydown?: (event: KeyboardEvent) => void
    id?: string
    [attribute: `data-${string}`]: unknown
    dataTopbarControl?: string | boolean
    dataIssue?: string | boolean | number
    dataDay?: string
    dataEffectiveVersion?: string | number
    dataFieldColumn?: string
    dataRecordId?: string | number
    dataShiftSection?: string
  }
  interface HTMLAttributes {
    [attribute: `data-${string}`]: unknown
  }
  interface GlobalComponents extends Icons {
    AApp: typeof import('ant-design-vue')['App']
  }
}
declare global {
  const __PW_LOGIN_DEMO_ACCOUNTS__: boolean
  interface ImportMetaEnv {
    readonly VITE_API_BASE_URL?: string
    readonly VITE_REQUEST_TIMEOUT?: string
    readonly VITE_APP_PORT?: string
    readonly VITE_LOGIN_DEMO_ACCOUNTS_ENABLED?: string
    readonly VITE_PROXY_TARGET?: string
    readonly VITE_SCHEDULING_ADOPTED?: string
    readonly VITE_FRONTEND_MOCK_ENABLED?: string
    readonly VITE_SUPERVISOR_PAGE_ACCESS_JSON?: string
    readonly VITE_OPERATOR_PAGE_ACCESS_JSON?: string
  }
}
export {}
declare module 'vue-router' {
  interface RouteMeta {
    titleKey?: string
    parentTitleKey?: string
    observationPage?: import('@/app/equipment/types').Category
    observationCategory?: 'drive' | 'temperature' | 'cleaning'
  }
}
