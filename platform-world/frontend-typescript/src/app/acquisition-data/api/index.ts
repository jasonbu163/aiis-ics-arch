/** 文件路径: /frontend-typescript/src/app/acquisition-data/api/index.ts
 * 功能描述: 采集数据和来源管理接口，使用共享认证与响应解包。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const localErrors = { suppressErrorMessage: true }
export const getOptions = (params?: { view?: 'history' }) => request.get<{ items: D.Plc[] }>('/acquisition-data/options', { ...localErrors, params })
export const getLatest = (params: { plcId: string; dbNumber: number; pointId?: string }) => request.get<{ items: Omit<D.Point, 'plcId' | 'dbNumber'>[] }>('/acquisition-data/latest', { ...localErrors, params })
export const browseLatest = (params?: D.Scope & { pointSearch?: string }) => request.get<Page<D.Point>>('/acquisition-data/latest/browse', { ...localErrors, params })
export const getHistory = (params?: D.HistoryQuery) => request.get<Page<D.SampleSummary>>('/acquisition-data/history', { ...localErrors, params })
export const getHistoryDetail = (id: string | number) => request.get<D.Sample>(`/acquisition-data/history/${encodeURIComponent(id)}`, { ...localErrors, params: { fullSample: true } })
export const getSources = (params?: D.Paging) => request.get<Page<D.Source>>('/admin/acquisition-sources', { ...localErrors, params })
export const createSource = (body: D.Registration) => request.post<D.RegistrationResult>('/admin/acquisition-sources', body, localErrors)
export const updateSource = (body: D.SourceChange) => request.patch<D.RegistrationResult>('/admin/acquisition-sources', body, localErrors)
