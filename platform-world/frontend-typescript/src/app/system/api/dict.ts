import type { Page } from '@/types/api'
export type DictQuery = {page?: number; pageSize?: number; dictType?: string; dictName?: string; status?: string; dictId?: number}
export type DictWrite = {dictType: string; dictName: string; description?: string; status?: string}
export type ItemWrite = {dictId: number; label: string; value: string; sort?: number; status?: string}
type Dict = DictWrite & {id: number; createTime: string}
type Item = ItemWrite & {id: number}
/**
 * 文件路径: /frontend-typescript/src/app/system/api/dict.ts
 * 功能描述: 系统字典管理相关 API 接口封装
 * 主要功能:
 *   - 字典类型管理 CRUD
 *   - 按类型获取字典
 *   - 字典项管理 CRUD
 *   - 直接消费后端统一契约
 */
import request from '@/utils/request'
import { callApi } from '@/api/mockMode'
import * as mockApi from './mock'

export async function getDictList(params: DictQuery) {
  return callApi(() => mockApi.getDictList(params), () => request.get<Page<Dict>>('/system/dictionaries', { params }), 'dict.getDictList')
}

export async function getDictByType(dictType: string) {
  return callApi(() => mockApi.getDictByType(dictType), () => request.get<{dictType: string; items: Item[]}>(`/system/dictionaries/type/${dictType}`), 'dict.getDictByType')
}

export async function createDict(data: DictWrite) {
  return callApi(() => mockApi.createDict(data), () => request.post<Dict>('/system/dictionaries', data), 'dict.createDict')
}

export async function updateDict(id: number, data: Partial<DictWrite>) {
  return callApi(() => mockApi.updateDict(id, data), () => request.put<Dict>(`/system/dictionaries/${id}`, data), 'dict.updateDict')
}

export async function deleteDict(id: number) {
  return callApi(() => mockApi.deleteDict(id), () => request.delete<null>(`/system/dictionaries/${id}`), 'dict.deleteDict')
}

export async function getDictItemList(params: DictQuery) {
  return callApi(() => mockApi.getDictItemList(params), () => request.get<Page<Item>>('/system/dictionary-items', { params }), 'dict.getDictItemList')
}

export async function createDictItem(data: ItemWrite) {
  return callApi(() => mockApi.createDictItem(data), () => request.post<Item>('/system/dictionary-items', data), 'dict.createDictItem')
}

export async function updateDictItem(id: number, data: Partial<ItemWrite>) {
  return callApi(() => mockApi.updateDictItem(id, data), () => request.put<Item>(`/system/dictionary-items/${id}`, data), 'dict.updateDictItem')
}

export async function deleteDictItem(id: number) {
  return callApi(() => mockApi.deleteDictItem(id), () => request.delete<null>(`/system/dictionary-items/${id}`), 'dict.deleteDictItem')
}
