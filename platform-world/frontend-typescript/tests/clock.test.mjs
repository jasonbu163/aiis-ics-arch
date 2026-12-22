import assert from 'node:assert/strict'
import test from 'node:test'
import { formatDateTime, getTodayRange, getLastDaysRange } from '../src/utils/date.ts'

test('print timestamps and natural days use Shanghai time independently of the host', () => {
  assert.equal(formatDateTime('2026-12-22T16:20:00Z'), '2026-12-23 00:20:00')
  assert.match(formatDateTime(getTodayRange().start), / 00:00:00$/)
  const { start, end } = getLastDaysRange(3)
  assert.equal(end - start, 3 * 86400000 - 1)
  assert.match(formatDateTime(end), / 23:59:59$/)
})
