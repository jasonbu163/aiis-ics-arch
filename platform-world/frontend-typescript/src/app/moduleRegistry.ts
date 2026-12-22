import type { Dictionary, Manifest } from './moduleManifest.ts'
/**
 * 文件路径: /frontend-typescript/src/app/moduleRegistry.ts
 * 功能描述: 唯一 Vite 模块发现入口，路由、菜单和文案共同消费同一规范化 Registry。
 */
import { assembleGlobalMessages, createModuleRegistry } from './moduleManifest.ts'

const manifests = import.meta.glob<Record<string, Manifest>>('./*/manifest.ts', { eager: true })
const locales = import.meta.glob<Dictionary>('./*/locales/*.json', { eager: true, import: 'default' })
const globals = import.meta.glob<Dictionary>('../locales/*/*.json', { eager: true, import: 'default' })
const appPaths = <T>(files: Record<string,T>) => Object.fromEntries(Object.entries(files).map(([path, value]) => [`/app/${path.slice(2)}`, value]))

export const moduleRegistry = createModuleRegistry(appPaths(manifests), appPaths(locales), assembleGlobalMessages(globals))
export const { activeModules, activeModuleNames, routes: moduleRoutes, messages } = moduleRegistry
