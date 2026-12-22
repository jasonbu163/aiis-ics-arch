/** 按当前字形估算版次列默认宽度，手动列宽仍由共享表格工具管理。 */
export const VERSION_COLUMN_MIN = 112
export const VERSION_COLUMN_MAX = 232
const CELL_ALLOWANCE = 32

export function versionColumnWidth(widths: number[]) {
  const largest = widths.reduce((best, width) => Math.max(best, width), 0)
  return Math.min(VERSION_COLUMN_MAX, Math.max(VERSION_COLUMN_MIN, Math.ceil(largest + CELL_ALLOWANCE)))
}
