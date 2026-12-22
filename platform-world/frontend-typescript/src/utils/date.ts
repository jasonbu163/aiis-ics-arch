/**
 * 文件路径: /frontend-typescript/src/utils/date.ts
 * 功能描述: 日期时间格式化工具函数
 * 主要功能:
 *   - 日期时间格式化
 *   - 日期范围计算
 *   - 相对时间显示
 */

/**
 * 格式化日期时间
 * @param {string|Date} date - 日期时间字符串或 Date 对象
 * @param {string} format - 格式模板，默认 'YYYY-MM-DD HH:mm:ss'
 * @returns {string} 格式化后的字符串
 */
export function formatDateTime(date: string | Date | number | null | undefined, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return '-'

  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'

  const { year, month, day, hour: hours, minute: minutes, second: seconds } = shanghaiParts(d)

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds)
}

/**
 * 格式化日期
 * @param {string|Date} date - 日期字符串或 Date 对象
 * @returns {string} 格式化为 YYYY-MM-DD
 */
export function formatDate(date: string | Date | number | null | undefined) {
  return formatDateTime(date, 'YYYY-MM-DD')
}

/**
 * 格式化时间
 * @param {string|Date} date - 时间字符串或 Date 对象
 * @returns {string} 格式化为 HH:mm:ss
 */
export function formatTime(date: string | Date | number | null | undefined) {
  return formatDateTime(date, 'HH:mm:ss')
}

/**
 * 获取相对时间描述
 * @param {string|Date} date - 日期时间
 * @returns {string} 相对时间描述，如"刚刚"、"5分钟前"等
 */
export function getRelativeTime(date: string | Date | number | null | undefined) {
  if (!date) return '-'

  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'

  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 30) return `${days}天前`

  return formatDate(date)
}

/**
 * 获取今日日期范围
 * @returns {{start: Date, end: Date}} 今日开始和结束时间
 */
export function getTodayRange() {
  const { start, end } = getLastDaysRange(1)
  end.setUTCMilliseconds(0)
  return { start, end }
}

/** 上海自然日范围，返回的 Date 是实际时刻。 */
export function getLastDaysRange(days: number) {
  const { year, month, day } = shanghaiParts(new Date())
  const midnight = new Date(`${year}-${month}-${day}T00:00:00+08:00`)
  const start = new Date(midnight)
  start.setUTCDate(start.getUTCDate() - days + 1)
  const end = new Date(midnight)
  end.setUTCDate(end.getUTCDate() + 1)
  end.setUTCMilliseconds(-1)
  return { start, end }
}

export const businessTimeZone = 'Asia/Shanghai'
// 采集时间按上海业务时区显示；不把无时区字符串当作本机日历时间解析。
const shanghaiFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: businessTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
})

function shanghaiParts(date: Date) {
  return Object.fromEntries(shanghaiFormatter.formatToParts(date).map(part => [part.type, part.value]))
}

export function formatShanghaiDateTime(value: unknown) {
  if (!(value instanceof Date) && (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value))) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  const parts = shanghaiParts(date)
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
}

// 日期控件返回的墙上时间不依赖浏览器时区；严格校验后附上海偏移。
export function shanghaiInputToRfc3339(value: unknown) {
  const match = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/)
  if (!match) return ''
  const [, year, month, day, hour, minute, second] = match
  const date = new Date(Date.UTC(+year, +month - 1, +day, +hour, +minute, +second))
  if (date.getUTCFullYear() !== +year || date.getUTCMonth() + 1 !== +month || date.getUTCDate() !== +day ||
      date.getUTCHours() !== +hour || date.getUTCMinutes() !== +minute || date.getUTCSeconds() !== +second) return ''
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+08:00`
}
