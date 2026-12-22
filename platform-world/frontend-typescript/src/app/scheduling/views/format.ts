import type * as D from '@/app/scheduling/types'
import { apiFailure } from '@/types/api'
/** 排班业务日及界面格式转换，保持自定义键原样。 */
import './scheduling.css'

const businessDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
})
export const today = () => businessDay.format(new Date())
export const display = (value: unknown) => value === '' || value == null ? '—' : value
export const fieldLabel = (field: D.Field, locale: string) => locale === 'zh-CN' ? field.labelZh : field.labelEn
export const fieldType = (field: Partial<D.Field>) => field.multiline ? 'multiline' : field.valueType
export const cellTime = (value?: string) => value?.slice(0, 19).replace('T', ' ') ?? '—'
export const revisionStatus = (row: D.Version) => row.status

export function sourceLabel(source: string, t: import('vue-i18n').Composer['t']) {
  if (source === 'web' || source === 'legacy') return t('scheduling.source.' + source)
  return t('scheduling.source.external', { source })
}

export function failureKey(error: unknown, fallback = 'request') {
  const key = apiFailure(error).response?.data?.errorCode ?? apiFailure(error).message
  const keys: Record<string, string> = {
    'scheduling.no_version': 'noVersion',
    'scheduling.stale_version': 'staleVersion',
    'scheduling.frozen_version': 'frozenVersion',
    'scheduling.conflict': 'conflict',
    'scheduling.not_found': 'notFound',
    'scheduling.not_adopted': 'notAdopted'
  }
  return keys[key ?? ''] ?? fallback
}
