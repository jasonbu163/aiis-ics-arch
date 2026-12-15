/** 排班网页接口，只使用项目的统一请求和登录会话。 */
import request from '@/utils/request'

const prefix = '/scheduling'
const options = { suppressErrorMessage: true }
const get = (path, params) => request.get(prefix + path, { ...options, params })
const post = (path, data) => request.post(prefix + path, data, options)
const put = (path, data) => request.put(prefix + path, data, options)
const patch = (path, data) => request.patch(prefix + path, data, options)

export const getCalendar = month => get('/calendar', { month })
export const listRecords = filters => get('/records', filters)
export const getRecord = id => get('/records/' + id)
export const createRecord = data => post('/records', data)
export const patchRecordFields = (id, data) => patch(`/records/${id}/fields`, data)
export const getEffectiveConfig = date => get('/effective-config', { date })
export const listVersions = () => get('/versions')
export const addVersion = data => post('/versions', data)
export const updateVersion = (id, data) => put('/versions/' + id, data)
export const copyVersion = (id, data) => post(`/versions/${id}/copy`, data)
export const activateVersion = (id, effectiveFrom) => post(`/versions/${id}/activate`, { effectiveFrom })
export const disableVersion = (id, disabledFrom) => post(`/versions/${id}/disable`, { disabledFrom })
export const listShifts = id => get(`/versions/${id}/shifts`)
export const addShift = (id, data) => post(`/versions/${id}/shifts`, data)
export const updateShift = (id, data) => put('/shifts/' + id, data)
export const toggleShift = (id, enabled) => patch(`/shifts/${id}/enabled`, { enabled })
export const listTeams = () => get('/teams')
export const addTeam = data => post('/teams', data)
export const updateTeam = (id, data) => put('/teams/' + id, data)
export const listFields = () => get('/fields')
export const addField = data => post('/fields', data)
export const updateField = (id, data) => put('/fields/' + id, data)
