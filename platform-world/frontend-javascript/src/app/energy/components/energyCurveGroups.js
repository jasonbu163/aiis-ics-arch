/** 能耗曲线的本地校验和区分表计的曲线标识。 */
export function curveTitle(row, locale) {
  return (locale.startsWith('en') ? row.titleEn || row.titleZh : row.titleZh || row.titleEn) || row.curveGroupKey
}

export const bindingKey = item => JSON.stringify([item.meterId, item.metricKey])
export const targetKey = item => JSON.stringify([item.meterId, item.groupKey])

export function curveIssue(series, definitions) {
  return curveIssues(series, definitions)[0]?.reason ?? ''
}

// 保留曲线失败码优先级，同时提供编辑器所需的行及控件。
export function curveIssues(series, definitions) {
  const issues = []
  if (!series.some(item => item.enabled)) issues.push({ reason: 'requiresEnabled' })
  const keys = series.map(bindingKey)
  const seen = new Set()
  const byKey = new Map(definitions.map(item => [bindingKey(item), item]))
  const duplicate = [], unavailable = [], metrics = []
  series.forEach((item, index) => {
    const key = keys[index]
    const definition = byKey.get(key)
    if (seen.has(key)) duplicate.push({ reason: 'duplicateMetric', index })
    seen.add(key)
    if (definition?.valueType !== 'number') unavailable.push({ reason: 'invalidMetrics', index })
    else if (item.enabled) metrics.push({ index, definition })
  })
  issues.push(...duplicate, ...unavailable)
  const first = metrics[0]?.definition
  const multipleMeters = new Set(series.map(item => item.meterId)).size > 1
  if (!unavailable.length && first) {
    for (const { index, definition } of metrics.slice(1)) {
      if (definition.quantityKey !== first.quantityKey || (definition.unit || '') !== (first.unit || '')) {
        issues.push({ reason: 'mixedUnits', index })
      }
    }
    if (multipleMeters) {
      for (const { index, definition } of metrics.slice(1)) {
        if (definition.measurementMode !== first.measurementMode) issues.push({ reason: 'mixedModes', index })
      }
    }
  }
  return issues
}
