import type { LegacyQuery, SplitWrite, SplitUpdate } from '../../types'
/**
 * 文件路径: /frontend-typescript/src/app/performance/api/mock/split.ts
 * 功能描述: split 前端 mock 诊断实现
 * 主要功能:
 *   - 在 VITE_FRONTEND_MOCK_ENABLED=true 时提供模块本地诊断数据
 *   - 与 /frontend-typescript/src/app/performance/api/split.ts 保持同名导出
 */
import {
  createMockMarker,
  createMockMutation,
  createMockPage
} from '@/api/mock/_diagnostic'
import { makePerformanceRecord, makeSplitRecord } from './_helpers'

export async function getSplitList(params: LegacyQuery) {
  const apiName = 'split.getSplitList'
  return createMockPage(apiName, params, [makeSplitRecord(apiName, 1), makeSplitRecord(apiName, 2)])
}

export async function getParentCoils() {
  const apiName = 'split.getParentCoils'
  return createMockPage(apiName, {}, [makePerformanceRecord(apiName, 1), makePerformanceRecord(apiName, 2)])
}

export async function getSplitById(id: number) {
  return makeSplitRecord('split.getSplitById', Number(id) || 1)
}

export async function createSplit(data: SplitWrite) {
  return createMockMutation('split.createSplit', data)
}

export async function updateSplit(id: number, data: SplitUpdate) {
  return createMockMutation('split.updateSplit', data, id)
}

export async function deleteSplit(id: number) {
  return createMockMutation('split.deleteSplit', {}, id)
}

export async function generateSplitNo(performanceId: number) {
  const apiName = 'split.generateSplitNo'
  return {
    ...createMockMarker(apiName),
    performanceId,
    splitNo: `MOCK-SPLIT-${performanceId}-1`
  }
}
