/** 排班业务日及界面格式转换，保持自定义键原样。 */
import './scheduling.css'

const businessDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
})
export const today = () => businessDay.format(new Date())
export const display = value => value === '' || value == null ? '—' : value
export const fieldLabel = (field, locale) => locale === 'zh-CN' ? field.labelZh : field.labelEn
export const fieldType = field => field.multiline ? 'multiline' : field.valueType
export const cellTime = value => value?.slice(0, 19).replace('T', ' ') ?? '—'
export const revisionStatus = row => row.status

export function sourceLabel(source, t) {
  if (source === 'web' || source === 'legacy') return t('scheduling.source.' + source)
  return t('scheduling.source.external', { source })
}

export function failureKey(error, fallback = 'request') {
  const key = error?.response?.data?.errorCode ?? error?.message
  return ({
    'scheduling.no_version': 'noVersion',
    'scheduling.stale_version': 'staleVersion',
    'scheduling.frozen_version': 'frozenVersion',
    'scheduling.conflict': 'conflict',
    'scheduling.not_found': 'notFound',
    'scheduling.not_adopted': 'notAdopted'
  })[key] ?? fallback
}
