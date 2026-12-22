import type { UserQuery, UserCreate, UserUpdate } from '../user'
/**
 * 文件路径: /frontend-typescript/src/app/system/api/mock/user.ts
 * 功能描述: user 前端 mock 诊断实现
 * 主要功能:
 *   - 在 VITE_FRONTEND_MOCK_ENABLED=true 时提供模块本地诊断数据
 *   - 与 /frontend-typescript/src/app/system/api/user.ts 保持同名导出
 */
import {
  MOCK_LABEL,
  createMockMutation,
  createMockPage,
  createMockRecord
} from '@/api/mock/_diagnostic'

const makeUser = (apiName: string, index: number) => createMockRecord(apiName, index, {
  username: `frontend_mock_user_${index}`,
  name: `${MOCK_LABEL}-USER-${index}`,
  role: index === 1 ? 'supervisor' : 'operator',
  phone: `1990000000${index}`,
  email: `frontend-mock-${index}@example.invalid`,
  status: 'active'
})

export async function getUserList(params: UserQuery) {
  const apiName = 'user.getUserList'
  return createMockPage(apiName, params, [makeUser(apiName, 1), makeUser(apiName, 2)])
}

export async function getUserById(id: number) {
  return makeUser('user.getUserById', Number(id) || 1)
}

export async function createUser(data: UserCreate) {
  return createMockMutation('user.createUser', data)
}

export async function updateUser(id: number, data: UserUpdate) {
  return createMockMutation('user.updateUser', data, id)
}

export async function deleteUser(id: number) {
  return createMockMutation('user.deleteUser', {}, id)
}
