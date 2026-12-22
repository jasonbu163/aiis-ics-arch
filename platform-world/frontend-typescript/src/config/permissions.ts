/**
 * 文件路径: /frontend-typescript/src/config/permissions.ts
 * 功能描述: 将 Vite 项目角色数组按活动 Registry 校验后提供给用户 store；admin 不配置。
 */
import { moduleRegistry } from '../app/moduleRegistry.ts'
import { parseRolePageAccess } from './pageAccess.ts'

const viteEnv = import.meta.env || {}
export const ROLE_PAGE_ACCESS = parseRolePageAccess(viteEnv, moduleRegistry)
export const isLoginDemoAccountsEnabled = typeof __PW_LOGIN_DEMO_ACCOUNTS__ !== 'undefined'
  && __PW_LOGIN_DEMO_ACCOUNTS__
