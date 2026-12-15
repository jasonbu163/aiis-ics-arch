/** 能耗曲线的本地校验和区分表计的曲线标识。 */
export function curveTitle(row, locale) {
  return (locale.startsWith('en') ? row.titleEn || row.titleZh : row.titleZh || row.titleEn) || row.curveGroupKey
}

export const bindingKey = item => JSON.stringify([item.meterId, item.metricKey])
export const targetKey = item => JSON.stringify([item.meterId, item.groupKey])

export function curveIssue(series, definitions) {
  const keys = series.map(bindingKey)
  const enabled = series.filter(item => item.enabled)
  if (!enabled.length) return 'requiresEnabled'
  if (new Set(keys).size !== keys.length) return 'duplicateMetric'
  const byKey = new Map(definitions.map(item => [bindingKey(item), item]))
  if (keys.some(key => byKey.get(key)?.valueType !== 'number')) return 'invalidMetrics'
  const metrics = enabled.map(item => byKey.get(bindingKey(item)))
  const kinds = new Set(metrics.map(({ quantityKey, unit }) => JSON.stringify([quantityKey, unit || ''])))
  if (kinds.size > 1) return 'mixedUnits'
  if (new Set(series.map(item => item.meterId)).size > 1 &&
      new Set(metrics.map(item => item.measurementMode)).size > 1) return 'mixedModes'
  return ''
}
