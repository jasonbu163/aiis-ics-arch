import type { Page } from '@/types/api'
import type { LegacyQuery, SplitWrite, SplitUpdate, Source, SplitResult } from '../types'
/**
 * 文件路径: /frontend-typescript/src/app/performance/api/split.ts
 * 功能描述: 分卷管理相关 API 接口封装
 * 主要功能:
 *   - 分卷列表查询与详情获取
 *   - 可分卷母卷列表获取
 *   - 分卷创建/更新/删除
 *   - 自动生成分卷号
 *   - 国际化 (i18n) 支持
 *   - 日夜模式 (Theme) 适配
 */
import request from '@/utils/request'
import { callApi } from '@/api/mockMode'
import * as mockApi from './mock'

/**
 * 获取分卷列表
 * @param {Object} params - 查询参数
 */
export async function getSplitList(params: LegacyQuery) {
  return callApi(() => mockApi.getSplitList(params), () => request.get<Page<SplitResult>>('/splits', { params }), 'split.getSplitList')
}

/**
 * 获取可分卷的母卷列表
 */
export async function getParentCoils() {
  return callApi(() => mockApi.getParentCoils(), () => request.get<Source[]>('/splits/parent-coils'), 'split.getParentCoils')
}

/**
 * 获取分卷详情
 * @param {number} id - 分卷 ID
 */
export async function getSplitById(id: number) {
  return callApi(() => mockApi.getSplitById(id), () => request.get<SplitResult>(`/splits/${id}`), 'split.getSplitById')
}

/**
 * 创建分卷
 * @param {Object} data - 分卷数据
 */
export async function createSplit(data: SplitWrite) {
  return callApi(() => mockApi.createSplit(data), () => request.post<SplitResult>('/splits', data), 'split.createSplit')
}

/**
 * 更新分卷
 * @param {number} id - 分卷 ID
 * @param {Object} data - 分卷数据
 */
export async function updateSplit(id: number, data: SplitUpdate) {
  return callApi(() => mockApi.updateSplit(id, data), () => request.put<SplitResult>(`/splits/${id}`, data), 'split.updateSplit')
}

/**
 * 删除分卷
 * @param {number} id - 分卷 ID
 */
export async function deleteSplit(id: number) {
  return callApi(() => mockApi.deleteSplit(id), () => request.delete<null>(`/splits/${id}`), 'split.deleteSplit')
}

/**
 * 自动生成分卷号
 * @param {number} performanceId - 实绩 ID
 */
export async function generateSplitNo(performanceId: number) {
  return callApi(() => mockApi.generateSplitNo(performanceId), () => request.get<{splitNo: string}>(`/splits/${performanceId}/generate-split-no`), 'split.generateSplitNo')
}
