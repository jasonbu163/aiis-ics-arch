/** 维保字段管理试点的 Ant 前缀和浮层宿主接线。 */
import { usePwAntPage } from '@/components/common/usePwAntPage'

export function useFieldsAntTheme(locale) {
  return usePwAntPage(locale, 'pw-fields-ant', 'pw-fields-popups')
}
