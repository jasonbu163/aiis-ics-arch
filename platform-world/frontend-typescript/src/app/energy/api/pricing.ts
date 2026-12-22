/** 登录后的单价项目、现价及分时价格接口。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const base = '/energy/pricing'
const quiet = { suppressErrorMessage: true }
const itemPath = (key: string) => {
  // 浏览器会规范化单独的点段，服务端以原始路径区分它与字面百分号。
  if (key === '.' || key === '..') return key.replaceAll('.', '%252e')
  if (key === '%2e' || key === '%2e%2e') return key.replaceAll('%2e', '%25%32%65')
  return encodeURIComponent(key)
}

export const pricingItems = () => request.get<D.PriceItem[]>(base + '/items', quiet)
export const createPricingItem = (data: D.PriceInput & { itemKey: string }) => request.post<D.PriceItem>(base + '/items', data, quiet)
export const updatePricingItem = (key: string, data: D.PriceInput) => request.patch<D.PriceItem>(base + '/items/' + itemPath(key), data, quiet)
export const currentPrices = () => request.get<D.CurrentPrice[]>(base + '/current', quiet)
export const hourlyPrices = (params?: { date?: string; page?: number; pageSize?: number }) => request.get<Omit<Page<D.Hour>, 'totalPages'> & { columns: D.PriceItem[] }>(base + '/hours', { ...quiet, params })
export const saveHourlyPrices = (data: D.HourInput) => request.post<D.Hour>(base + '/hours', data, quiet)
