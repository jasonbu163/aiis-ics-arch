import type { LegacyQuery } from '../types'
import type { Efficiency, Trend } from '../types'
/**
 * 文件路径: /frontend-typescript/src/app/performance/api/efficiency.ts
 * 功能描述: 效率统计相关 API 接口封装
 * 主要功能:
 *   - 效率数据查询
 *   - OEE 数据查询
 *   - 效率概览数据获取
 *   - 国际化 (i18n) 支持
 *   - 日夜模式 (Theme) 适配
 */
import request from '@/utils/request'
import { callApi } from '@/api/mockMode'
import * as mockApi from './mock'

type Overview = {
  totalRunningTime: number; runningTimeChange: number; oee: number; oeeChange: number
  processedCoils: number; coilsChange: number; downtime: number; downtimeChange: number
}
type OEE = {
  availability: number; performance: number; quality: number; trend: Trend[]
  plannedTime: number; actualTime: number; downtimeLoss: number; theoreticalOutput: number; actualOutput: number
  speedLoss: number; totalOutput: number; qualifiedOutput: number; defectOutput: number
}

export async function getEfficiencyData(params: LegacyQuery) {
  return callApi(() => mockApi.getEfficiencyData(params), () => request.get<Efficiency>('/statistics/efficiency', { params }), 'efficiency.getEfficiencyData')
}

export async function getOEEData(params: LegacyQuery) {
  return callApi(() => mockApi.getOEEData(), () => request.get<OEE>('/statistics/oee', { params }), 'efficiency.getOEEData')
}

export async function getEfficiencyOverview(params: LegacyQuery) {
  return callApi(() => mockApi.getEfficiencyOverview(), () => request.get<Overview>('/statistics/overview', { params }), 'efficiency.getEfficiencyOverview')
}
