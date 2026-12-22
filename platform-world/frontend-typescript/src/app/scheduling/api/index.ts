/** 排班网页接口，只使用项目的统一请求和登录会话。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const prefix = '/scheduling'
const options = { suppressErrorMessage: true }
const get = <T>(path: string, params?: D.RecordQuery | { month: string } | { date: string }) => request.get<T>(prefix + path, { ...options, params })
type ConfigInput = D.VersionInput | D.TeamInput | D.ShiftInput | D.FieldInput
const post = <T>(path: string, data: ConfigInput | D.CreateRecord | { effectiveFrom: string } | { disabledFrom: string }) => request.post<T>(prefix + path, data, options)
const put = <T>(path: string, data: ConfigInput) => request.put<T>(prefix + path, data, options)
const patch = <T>(path: string, data: D.Changes | { enabled: boolean }) => request.patch<T>(prefix + path, data, options)

export const getCalendar = (month: string) => get<{ date: string; records: D.Entry[] }[]>('/calendar', { month })
export const listRecords = (filters: D.RecordQuery) => get<Omit<Page<D.Entry>, 'totalPages'> & { canWrite: boolean; sources: string[] }>('/records', filters)
export const getRecord = (id: string | number) => get<D.Entry>('/records/' + id)
export const createRecord = (data: D.CreateRecord) => post<D.Created>('/records', data)
export const patchRecordFields = (id: string | number, data: D.Changes) => patch<D.Entry>(`/records/${id}/fields`, data)
export const getEffectiveConfig = (date: string) => get<D.Effective>('/effective-config', { date })
export const listVersions = () => get<D.Version[]>('/versions')
export const addVersion = (data: D.VersionInput) => post<D.Version>('/versions', data)
export const updateVersion = (id: string | number, data: D.VersionInput) => put<D.Version>('/versions/' + id, data)
export const copyVersion = (id: string | number, data: D.VersionInput) => post<D.Version>(`/versions/${id}/copy`, data)
export const activateVersion = (id: string | number, effectiveFrom: string) => post<D.Version>(`/versions/${id}/activate`, { effectiveFrom })
export const disableVersion = (id: string | number, disabledFrom: string) => post<D.Version>(`/versions/${id}/disable`, { disabledFrom })
export const listShifts = (id: string | number) => get<D.Shift[]>(`/versions/${id}/shifts`)
export const addShift = (id: string | number, data: D.ShiftInput) => post<D.Shift>(`/versions/${id}/shifts`, data)
export const updateShift = (id: string | number, data: D.ShiftInput) => put<D.Shift>('/shifts/' + id, data)
export const toggleShift = (id: string | number, enabled: boolean) => patch<D.Shift>(`/shifts/${id}/enabled`, { enabled })
export const listTeams = () => get<D.Team[]>('/teams')
export const addTeam = (data: D.TeamInput) => post<D.Team>('/teams', data)
export const updateTeam = (id: string | number, data: D.TeamInput) => put<D.Team>('/teams/' + id, data)
export const listFields = () => get<D.Field[]>('/fields')
export const addField = (data: D.FieldInput) => post<D.Field>('/fields', data)
export const updateField = (id: string | number, data: D.FieldInput) => put<D.Field>('/fields/' + id, data)
