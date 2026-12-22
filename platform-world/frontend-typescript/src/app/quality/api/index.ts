import type { Page } from '@/types/api'
import type { SPCQuery, SPCPoint, SPCStats, QualityField, QualityConfig, QualityQuery, QualityInput, QualityResult } from '@/app/quality/types'
/**
 * 文件路径: /frontend-typescript/src/app/quality/api/index.ts
 * 功能描述: 质量管理相关 API 接口封装
 * 主要功能:
 *   - 任务质量结果查询、人工创建和编辑
 *   - 本地质量字段管理
 *   - SPC 统计分析数据获取
 */
import axios from 'axios'
import request from '@/utils/request'
import { callApi } from '@/api/mockMode'
import API_CONFIG from '@/config/api'
import * as mockApi from './mock'

export async function getSPCData(params: SPCQuery) {
  return callApi(() => mockApi.getSPCData(), () => request.get<SPCPoint[]>('/quality/spc/data', { params }), 'quality.getSPCData')
}

export async function getSPCStats(params: SPCQuery) {
  return callApi(() => mockApi.getSPCStats(), () => request.get<SPCStats>('/quality/spc/stats', { params }), 'quality.getSPCStats')
}

const qualityResultOptions = { suppressErrorMessage: true }

export const listQualityResults = (params: QualityQuery) => callApi(
  () => mockApi.listQualityResults(params),
  () => request.get<Page<QualityResult> & {fields: QualityField[]}>('/quality/results', { ...qualityResultOptions, params }),
  'quality.listQualityResults'
)
export const getQualityResult = (taskNo: string) => callApi(
  () => mockApi.getQualityResult(taskNo),
  () => request.get<QualityResult>(`/quality/results/by-taskno/${encodeURIComponent(taskNo)}`, qualityResultOptions),
  'quality.getQualityResult'
)

// 新增失败时保留弹窗草稿，由页面处理 401。每次提交均读取当前登录凭据。
async function postQualityResult(body: QualityInput) {
  const token = localStorage.getItem('token')
  const { data: envelope } = await axios.post<{code:number;data:{outcome:'created';quality:QualityResult}}>('/quality/results', body, {
    baseURL: API_CONFIG.BASE_URL,
    timeout: API_CONFIG.TIMEOUT,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined
  })
  if (envelope?.code !== 200 || envelope.data?.outcome !== 'created') {
    throw new Error('Unexpected quality create response')
  }
  return envelope.data
}

export const createQualityResult = (body: QualityInput) => callApi(
  () => mockApi.createQualityResult(body),
  () => postQualityResult(body),
  'quality.createQualityResult'
)
export const saveQualityResult = (body: QualityInput) => callApi(
  () => mockApi.saveQualityResult(body),
  () => request.post<{outcome: 'created' | 'updated' | 'unchanged'; quality: QualityResult}>('/quality/results/upsert', body, qualityResultOptions),
  'quality.saveQualityResult'
)
export const getQualityFieldConfig = () => callApi(
  () => mockApi.getQualityFieldConfig(),
  () => request.get<QualityConfig>('/quality/field-config', qualityResultOptions),
  'quality.getQualityFieldConfig'
)
export const saveQualityFieldConfig = (body: QualityConfig) => callApi(
  () => mockApi.saveQualityFieldConfig(body),
  () => request.put<QualityConfig>('/quality/field-config', body, qualityResultOptions),
  'quality.saveQualityFieldConfig'
)
