/** 维保字段管理试点的 Ant 前缀和浮层宿主接线。 */
import { usePwAntPage } from '@/components/common/usePwAntPage'

export function useFieldsAntTheme(locale: Parameters<typeof usePwAntPage>[0]) {
  return usePwAntPage(locale, 'pw-fields-ant', 'pw-fields-popups')
}
