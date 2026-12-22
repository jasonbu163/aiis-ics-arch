import type { Page } from '@/types/api'
type PrintRow = {
  id: number; coilNo: string; grade: string | null; spec: string | null; weight: number
  totalLength: number; outerDiameter: number; productionDate: string | null; endTime: string | null
}
import type { PrintLabel } from '../utils/print-template'
/**
 * 文件路径: /frontend-typescript/src/app/performance/api/print.ts
 * 功能描述: 打印管理相关 API 接口封装
 * 主要功能:
 *   - 打印列表查询
 *   - 打印数据获取
 *   - 打印任务提交
 *   - 国际化 (i18n) 支持
 *   - 日夜模式 (Theme) 适配
 */
import request from '@/utils/request'
import { callApi } from '@/api/mockMode'
import * as mockApi from './mock'

export async function getPrintList(params: {page?: number; pageSize?: number}) {
  return callApi(() => mockApi.getPrintList(params), () => request.get<Page<PrintRow>>('/print/list', { params }), 'print.getPrintList')
}

export async function getPrintData(performanceId: number) {
  return callApi(() => mockApi.getPrintData(performanceId), () => request.get<PrintLabel>(`/print/data/${performanceId}`), 'print.getPrintData')
}

export async function submitPrint(performanceIds: number[]) {
  return callApi(() => mockApi.submitPrint(performanceIds), () => request.post<null>('/print/submit', performanceIds), 'print.submitPrint')
}
