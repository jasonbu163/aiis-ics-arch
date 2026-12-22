<!--
  文件路径: /frontend-typescript/src/app/system/views/user/index.vue
  功能描述: 用户管理页面，管理系统用户账号
  主要功能:
    - 用户列表展示与分页
    - 按用户名、角色筛选查询
    - 新增、编辑、删除用户
    - 用户状态管理
-->
<template>
  <div class="system-user-page page-layout">
    <PwListCard :title="$t('system.user')">
      <template #actions>
        <ActionButton v-if="canWrite" variant="primary" @click="handleAdd">
          <span class="pw-icon"><Plus /></span>
          {{ $t('system.userManage.addUser') }}
        </ActionButton>
      </template>

      <template #filters>
        <a-form :model="searchForm" class="system-user-filter-form" layout="vertical">
          <a-form-item :label="$t('system.username')">
            <a-input :placeholder="$t('system.userManage.pleaseInputUsername')" v-model:value="searchForm.username" allow-clear />
          </a-form-item>
          <a-form-item :label="$t('system.role')">
            <a-select :placeholder="$t('system.userManage.pleaseSelectRole')" v-model:value="searchForm.role" allow-clear>
              <a-select-option v-for="option in roleFilterOptions" :key="option.value" :value="option.value">{{ $t(option.labelKey) }}</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item class="filter-actions">
            <ActionButton variant="primary" @click="handleSearch">
              {{ $t('common.search') }}
            </ActionButton>
            <ActionButton variant="secondary" @click="handleReset">
              {{ $t('common.reset') }}
            </ActionButton>
          </a-form-item>
        </a-form>
      </template>
      <template #tools>
          <a-tooltip :title="$t('common.restoreColumnWidths')" placement="top">
            <ActionButton size="small" @click="columns.reset()">{{ $t('common.resetColumnWidths') }}</ActionButton>
          </a-tooltip>
      </template>
      <a-alert v-if="loadError" :message="loadError" type="error" show-icon />
      <a-table ref="tableRef" :key="columns.version.value" class="core-table" row-key="id" :data-source="filteredTableData" bordered :scroll="{ x: tableWidth }" :loading="loading" :pagination="false"
        @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
        <template #emptyText>
          <a-empty v-if="!loading && !loadError" class="system-user-empty" :image="Empty.PRESENTED_IMAGE_SIMPLE" :description="$t('common.noData')" />
        </template>
        <a-table-column :title="$t('system.username')" data-index="username" :ellipsis="true" :width="columnWidth('username')" :min-width="columnDefinitions.username.minWidth" :resizable="true" />
        <a-table-column :title="$t('system.name')" data-index="name" :ellipsis="true" :width="columnWidth('name')" :min-width="columnDefinitions.name.minWidth" :resizable="true" />
        <a-table-column :title="$t('system.role')" data-index="role" :width="columnWidth('role')" :min-width="columnDefinitions.role.minWidth" :resizable="true">
          <template #default="{ record: row }">
            <a-tag :color="row.role === 'admin' ? 'error' : row.role === 'supervisor' ? 'warning' : 'success'">
              {{
                row.role === 'admin' ? $t('system.roles.admin') :
                row.role === 'supervisor' ? $t('system.roles.supervisor') :
                row.role === 'operator' ? $t('system.roles.operator') :
                $t('system.userManage.unknownRole')
              }}
            </a-tag>
          </template>
        </a-table-column>
        <a-table-column :title="$t('system.phone')" data-index="phone" :width="columnWidth('phone')" :min-width="columnDefinitions.phone.minWidth" :resizable="true" />
        <a-table-column :title="$t('system.email')" data-index="email" :ellipsis="true" :width="columnWidth('email')" :min-width="columnDefinitions.email.minWidth" :resizable="true" />
        <a-table-column :title="$t('common.status')" data-index="status" :width="columnWidth('status')" :min-width="columnDefinitions.status.minWidth" :resizable="true">
          <template #default="{ record: row }">
            <a-tag :color="row.status === 'active' ? 'success' : 'error'">
              {{ row.status === 'active' ? $t('common.enable') : $t('common.disable') }}
            </a-tag>
          </template>
        </a-table-column>
        <a-table-column :title="$t('system.createdAt')" data-index="createdAt" :width="columnWidth('createdAt')" :min-width="columnDefinitions.createdAt.minWidth" :resizable="true">
          <template #default="{ record: row }">
            {{ formatShanghaiDateTime(row.createdAt) || '-' }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('common.operation')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div v-if="canWrite" class="row-actions">
              <ActionButton variant="row" size="small" :disabled="!canEditTarget(row)" @click="handleEdit(row, $event)">{{ $t('common.edit') }}</ActionButton>
              <ActionButton
                :variant="row.status === 'active' ? 'warning' : 'success'"
                size="small"
                :disabled="!canToggleStatus(row)"
                @click="handleToggleStatus(row)"
              >
                {{ row.status === 'active' ? $t('common.disable') : $t('common.enable') }}
              </ActionButton>
              <ActionButton variant="warning" size="small" :disabled="!canResetTarget(row)" @click="handleResetPassword(row, $event)">
                {{ $t('system.userManage.resetPassword') }}
              </ActionButton>
              <ActionButton variant="danger" size="small" :disabled="!canDeleteTarget(row)" @click="handleDelete(row)">{{ $t('common.delete') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
      <template #footer>
        <PwPagination v-model:current-page="pagination.currentPage" v-model:page-size="pagination.pageSize" :page-sizes="[10, 20, 50, 100]" :total="pagination.total" @size-change="handleSizeChange" @current-change="handleCurrentChange" :show-size-changer="true" :show-quick-jumper="true" />
      </template>
    </PwListCard>

    <a-modal :title="dialogTitle" width="min(680px, calc(100vw - 24px))" centered class="standard-form-dialog compact-form-dialog" destroy-on-close :open="dialogVisible && canWrite" :mask-closable="!submitLoading" :keyboard="!submitLoading" :closable="false" @cancel="!submitLoading && closeUserDialog()" :focus-trigger-after-close="false" :after-close="handleDialogClose">
      <a-form :key="userDialogGeneration" ref="formRef" :model="form" :rules="rules" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ $t('common.basicInfo') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('system.username')" name="username">
              <a-input :placeholder="$t('system.userManage.pleaseInputUsername')" :disabled="isEdit" v-model:value="form.username" />
            </a-form-item>
            <a-form-item :label="$t('system.name')" name="name">
              <a-input :placeholder="$t('system.userManage.pleaseInputName')" v-model:value="form.name" />
            </a-form-item>
            <a-form-item v-if="!isEdit" :label="$t('system.password')" name="password">
              <a-input-password :placeholder="$t('system.userManage.pleaseInputPassword')" v-model:value="form.password" />
            </a-form-item>
            <a-form-item v-if="showRoleField" :label="$t('system.role')" name="role">
              <a-select :placeholder="$t('system.userManage.pleaseSelectRole')" v-model:value="form.role">
                <a-select-option value="supervisor">{{ $t('system.roles.supervisor') }}</a-select-option>
                <a-select-option value="operator">{{ $t('system.roles.operator') }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item :label="$t('system.phone')" name="phone">
              <a-input :placeholder="$t('system.userManage.pleaseInputPhone')" v-model:value="form.phone" />
            </a-form-item>
            <a-form-item :label="$t('system.email')" name="email">
              <a-input :placeholder="$t('system.userManage.pleaseInputEmail')" v-model:value="form.email" />
            </a-form-item>
          </div>
        </section>
      </a-form>

      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton variant="secondary" @click="closeUserDialog">{{ $t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="submitLoading" @click="handleSubmit">{{ $t('common.confirm') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="$t('system.userManage.resetPassword')" width="min(520px, calc(100vw - 24px))" centered class="standard-form-dialog compact-form-dialog" destroy-on-close :open="resetPasswordDialogVisible && canWrite" :mask-closable="!resetPasswordSubmitLoading" :keyboard="!resetPasswordSubmitLoading" :closable="false" @cancel="!resetPasswordSubmitLoading && closeResetPasswordDialog()" :focus-trigger-after-close="false" :after-close="handleResetPasswordDialogClose">
      <a-form :key="resetPasswordDialogGeneration" ref="resetPasswordFormRef" :model="resetPasswordForm" :rules="resetPasswordRules" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ $t('system.userManage.targetAccount') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('system.username')">
              <a-input disabled :value="resetPasswordForm.username" />
            </a-form-item>
            <a-form-item :label="$t('system.name')">
              <a-input disabled :value="resetPasswordForm.name" />
            </a-form-item>
          </div>
        </section>

        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ $t('system.userManage.passwordSecurity') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('system.userManage.newPassword')" name="newPassword">
              <a-input-password :placeholder="$t('system.userManage.pleaseInputNewPassword')" v-model:value="resetPasswordForm.newPassword" />
            </a-form-item>
            <a-form-item :label="$t('system.userManage.confirmPassword')" name="confirmPassword">
              <a-input-password :placeholder="$t('system.userManage.pleaseConfirmPassword')" v-model:value="resetPasswordForm.confirmPassword" />
            </a-form-item>
          </div>
        </section>
      </a-form>

      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton variant="secondary" @click="closeResetPasswordDialog">{{ $t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="resetPasswordSubmitLoading" @click="handleResetPasswordSubmit">{{ $t('common.confirm') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import type { FormProps } from 'ant-design-vue'
import type { UserRow } from '../../api'
import PwPagination from '@/components/common/PwPagination.vue'
import { ref, reactive, onMounted, computed } from 'vue'
import Empty from 'ant-design-vue/es/empty'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { useI18n } from 'vue-i18n'
import { captureDialogFocus, notify, confirmAction } from '@/components/common/pwFeedback'
import ActionButton from '@/components/common/ActionButton.vue'
import PwListCard from '@/components/common/PwListCard.vue'
import { getUserList, createUser, updateUser, deleteUser, resetUserPassword } from '@/app/system/api'
import { formatShanghaiDateTime } from '@/utils/date'
import { useUserStore } from '@/store/user'

const { t, te } = useI18n()
const userStore = useUserStore()
const columnDefinitions = {
  username: { width: 128, minWidth: 105 },
  name: { width: 96, minWidth: 88, flexible: true },
  role: { width: 104, minWidth: 96 },
  phone: { width: 120, minWidth: 116 },
  email: { width: 184, minWidth: 150, flexible: true },
  status: { width: 80, minWidth: 76 },
  createdAt: { width: 164, minWidth: 150 }
}
const columns = useTableColumnWidths('system.users', columnDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['name', 'email']
)

const normalizeRole = (role: string) => {
  const roleMap: Record<string,string> = {
    admin: 'admin',
    supervisor: 'supervisor',
    operator: 'operator',
    '管理员': 'admin',
    '班组长': 'supervisor',
    '操作员': 'operator'
  }

  return roleMap[role] || role || ''
}

const currentActorRole = computed(() => normalizeRole(userStore.role))
const canWrite = computed(() => userStore.hasCapability('user.write')
  && (userStore.isAdmin || currentActorRole.value === 'supervisor'))
const currentUserId = computed(() => Number(userStore.userInfo?.id))
const showRoleField = computed(() => userStore.isAdmin)
const roleFilterOptions = computed(() => {
  if (userStore.isAdmin) {
    return [
      { labelKey: 'system.roles.supervisor', value: 'supervisor' },
      { labelKey: 'system.roles.operator', value: 'operator' }
    ]
  }

  if (currentActorRole.value === 'supervisor') {
    return [
      { labelKey: 'system.roles.operator', value: 'operator' }
    ]
  }

  return []
})

const searchForm = reactive({
  username: '',
  role: ''
})

const pagination = reactive({
  currentPage: 1,
  pageSize: 20,
  total: 0
})

const tableData = ref<UserRow[]>([])
const loading = ref(false)
const loadError = ref('')
let loadSequence = 0

const isSelfTarget = (row:UserRow) => Number(row.id) === currentUserId.value

const canManageTarget = (row:UserRow) => {
  const targetRole = normalizeRole(row.role)

  if (!canWrite.value || isSelfTarget(row)) {
    return false
  }

  if (userStore.isAdmin) {
    return targetRole !== 'admin'
  }

  if (currentActorRole.value === 'supervisor') {
    return targetRole === 'operator'
  }

  return false
}

const isVisibleTarget = (row:UserRow) => {
  const targetRole = normalizeRole(row.role)

  if (userStore.isAdmin) {
    return targetRole !== 'admin'
  }

  if (currentActorRole.value === 'supervisor') {
    return targetRole === 'operator'
  }

  return false
}

const canEditTarget = (row:UserRow) => canManageTarget(row)
const canToggleStatus = (row:UserRow) => canManageTarget(row)
const canDeleteTarget = (row:UserRow) => canManageTarget(row)
const canResetTarget = (row:UserRow) => canManageTarget(row)
const filteredTableData = computed(() => tableData.value.filter(isVisibleTarget))

const dialogVisible = ref(false)
const dialogTitle = ref('')
const isEdit = ref(false)
const formRef = ref<import("ant-design-vue").FormInstance>()
const submitLoading = ref(false)
const userDialogGeneration = ref(0)
let restoreUserFocus: (() => void) | undefined
const resetPasswordDialogVisible = ref(false)
const resetPasswordFormRef = ref<import("ant-design-vue").FormInstance>()
const resetPasswordSubmitLoading = ref(false)
const resetPasswordDialogGeneration = ref(0)
let restoreResetPasswordFocus: (() => void) | undefined

const form = reactive({
  id: null as number | null,
  username: '',
  name: '',
  password: '',
  role: 'operator',
  phone: '',
  email: ''
})

const resetPasswordForm = reactive({
  id: null as number | null,
  username: '',
  name: '',
  newPassword: '',
  confirmPassword: ''
})

const validateResetConfirmPassword = (rule: unknown, value: unknown, callback: (error?: string)=>void) => {
  if (!value) {
    callback(t('system.userManage.pleaseConfirmPassword'))
    return
  }
  if (value !== resetPasswordForm.newPassword) {
    callback(t('system.userManage.passwordMismatch'))
    return
  }
  callback()
}

const rules: FormProps['rules'] = {
  username: [
    { required: true, message: t('system.userManage.pleaseInputUsername'), trigger: 'blur' },
    { min: 3, max: 20, message: t('system.userManage.usernameLength'), trigger: 'blur' }
  ],
  name: [
    { required: true, message: t('system.userManage.pleaseInputName'), trigger: 'blur' }
  ],
  password: [
    { required: true, message: t('system.userManage.pleaseInputPassword'), trigger: 'blur' },
    { min: 6, max: 20, message: t('system.userManage.passwordLength'), trigger: 'blur' }
  ],
  role: [
    { required: true, message: t('system.userManage.pleaseSelectRole'), trigger: 'change' }
  ]
}

const resetPasswordRules: FormProps['rules'] = {
  newPassword: [
    { required: true, message: t('system.userManage.pleaseInputNewPassword'), trigger: 'blur' },
    { min: 6, max: 20, message: t('system.userManage.passwordLength'), trigger: 'blur' }
  ],
  confirmPassword: [
    { validator: validateResetConfirmPassword, trigger: 'blur' }
  ]
}

const getAccountErrorMessage = (cause: unknown, fallback: string) => {
  if (!(cause instanceof Error)) return fallback
  const error = cause as Error & {errorCode?:string; error_code?:string; data?:{errorCode?:string}; response?: {data?: {errorCode?:string;detail?:string}}}
  const code = error?.errorCode || error?.error_code || error?.data?.errorCode || error?.response?.data?.errorCode || error?.message
  const key = code ? `system.userManage.errorCodes.${code}` : ''

  if (key && te(key)) {
    return t(key)
  }

  return error?.response?.data?.detail || error?.message || fallback
}

const showActionDenied = () => {
  notify.warning(t('system.userManage.actionNotAllowed'))
}

const loadData = async () => {
  const sequence = ++loadSequence
  loadError.value = ''
  loading.value = true
  try {
    const params = {
      page: pagination.currentPage,
      pageSize: pagination.pageSize,
      username: searchForm.username || undefined,
      role: searchForm.role || (currentActorRole.value === 'supervisor' ? 'operator' : undefined)
    }

    const res = await getUserList(params)

    if (sequence === loadSequence && res && res.items) {
      tableData.value = res.items
      pagination.total = res.total || 0
    }
  } catch (error) {
    if (sequence === loadSequence) loadError.value = t('system.userManage.loadFailed')
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

const handleSearch = () => {
  pagination.currentPage = 1
  loadData()
}

const handleReset = () => {
  Object.keys(searchForm).forEach(key => {
    Object.assign(searchForm, { [key]: '' })
  })
  handleSearch()
}

const handleAdd = (event: MouseEvent) => {
  if (!userStore.isAdmin && currentActorRole.value !== 'supervisor') {
    showActionDenied()
    return
  }

  restoreUserFocus = captureDialogFocus(event?.currentTarget instanceof Element ? event.currentTarget : null)
  dialogTitle.value = t('system.userManage.addUser')
  isEdit.value = false
  Object.keys(form).forEach(key => {
    Object.assign(form, { [key]: key === 'id' ? null : (key === 'role' ? 'operator' : '') })
  })
  dialogVisible.value = true
}

const handleEdit = (row:UserRow, event: MouseEvent) => {
  if (!canEditTarget(row)) {
    showActionDenied()
    return
  }

  restoreUserFocus = captureDialogFocus(event?.currentTarget instanceof Element ? event.currentTarget : null)
  dialogTitle.value = t('system.userManage.editUser')
  isEdit.value = true
  Object.keys(form).forEach(key => {
    Object.assign(form, { [key]: Reflect.get(row, key) ?? '' })
  })
  dialogVisible.value = true
}

const handleDelete = async (row:UserRow) => {
  if (!canDeleteTarget(row)) {
    showActionDenied()
    return
  }

  try {
    await confirmAction(t('system.messages.deleteConfirm'), `${t('common.delete')} · ${row.username}`,
      { type: 'warning', confirmButtonType: 'danger', confirmButtonText: t('common.delete') })
    await deleteUser(row.id)
    notify.success(t('system.messages.deleteSuccess'))
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      notify.error(getAccountErrorMessage(error, t('common.error')))
    }
  }
}

const handleToggleStatus = async (row:UserRow) => {
  if (!canToggleStatus(row)) {
    showActionDenied()
    return
  }

  const action = row.status === 'active' ? t('common.disable') : t('common.enable')
  const newStatus = row.status === 'active' ? 'inactive' : 'active'

  try {
    await confirmAction(t('system.messages.toggleStatusConfirm', { action }), `${action} · ${row.username}`,
      { type: 'warning', confirmButtonText: action, confirmButtonType: newStatus === 'inactive' ? 'danger' : undefined })
    await updateUser(row.id, { status: newStatus })
    notify.success(t('common.success'))
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      notify.error(getAccountErrorMessage(error, t('common.error')))
    }
  }
}

const handleResetPassword = (row:UserRow, event: MouseEvent) => {
  if (!canResetTarget(row)) {
    showActionDenied()
    return
  }

  restoreResetPasswordFocus = captureDialogFocus(event?.currentTarget instanceof Element ? event.currentTarget : null)
  resetPasswordForm.id = row.id
  resetPasswordForm.username = row.username || ''
  resetPasswordForm.name = row.name || ''
  resetPasswordForm.newPassword = ''
  resetPasswordForm.confirmPassword = ''
  resetPasswordDialogVisible.value = true
}

const closeUserDialog = () => {
  userDialogGeneration.value++
  dialogVisible.value = false
}

const closeResetPasswordDialog = () => {
  resetPasswordDialogGeneration.value++
  resetPasswordDialogVisible.value = false
}

const handleResetPasswordSubmit = async () => {
  if (!resetPasswordDialogVisible.value || !resetPasswordFormRef.value || resetPasswordSubmitLoading.value) return
  const current = resetPasswordDialogGeneration.value
  resetPasswordSubmitLoading.value = true
  try {
    const valid = await resetPasswordFormRef.value.validate().then(() => true, () => false)
    if (!valid || current !== resetPasswordDialogGeneration.value) return
    if (resetPasswordForm.id == null) return
    await resetUserPassword(resetPasswordForm.id, {
      newPassword: resetPasswordForm.newPassword
    })
    if (current === resetPasswordDialogGeneration.value) closeResetPasswordDialog()
    notify.success(t('system.userManage.resetPasswordSuccess'))
  } catch (error) {
    if (current === resetPasswordDialogGeneration.value) {
      notify.error(getAccountErrorMessage(error, t('system.userManage.resetPasswordFailed')))
    }
  } finally {
    resetPasswordSubmitLoading.value = false
  }
}

const handleSubmit = async () => {
  if (!dialogVisible.value || !formRef.value || submitLoading.value) return
  const current = userDialogGeneration.value
  submitLoading.value = true
  try {
    const valid = await formRef.value.validate().then(() => true, () => false)
    if (!valid || current !== userDialogGeneration.value) return
    const submitData = {
      name: form.name,
      phone: form.phone,
      email: form.email,
      ...(userStore.isAdmin ? { role: form.role } : {})
    }

    if (form.id) {
      if (form.id == null) return
      await updateUser(form.id, submitData)
    } else {
      await createUser({ ...submitData, username: form.username, password: form.password })
    }

    notify.success(t('system.messages.saveSuccess'))
    await loadData()
    if (current === userDialogGeneration.value) closeUserDialog()
  } catch (error) {
    if (current === userDialogGeneration.value) notify.error(getAccountErrorMessage(error, t('common.error')))
  } finally {
    submitLoading.value = false
  }
}

const handleDialogClose = () => {
  if (dialogVisible.value) return
  formRef.value?.resetFields()
  restoreUserFocus?.()
  restoreUserFocus = undefined
}

const handleResetPasswordDialogClose = () => {
  if (resetPasswordDialogVisible.value) return
  restoreResetPasswordFocus?.()
  restoreResetPasswordFocus = undefined
  resetPasswordFormRef.value?.resetFields()
  resetPasswordForm.id = null
  resetPasswordForm.username = ''
  resetPasswordForm.name = ''
  resetPasswordForm.newPassword = ''
  resetPasswordForm.confirmPassword = ''
}

const handleSizeChange = (val: number) => {
  pagination.pageSize = val
  loadData()
}

const handleCurrentChange = (val: number) => {
  pagination.currentPage = val
  loadData()
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.system-user-page {
  animation: fadeIn var(--transition-normal);
}

.system-user-filter-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
  gap: 16px;
  align-items: end;
}

.system-user-filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.system-user-filter-form :deep(.ant-select) {
  width: 100%;
}

.filter-actions :deep(.ant-form-item-control-input-content) {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.system-user-empty {
  margin: 0;
  padding: 14px 0;
  color: var(--text-secondary);
}
.system-user-empty :deep(.ant-empty-image) {
  height: 32px;
  margin-bottom: 6px;
}

@container (max-width: 520px) {
  .system-user-filter-form {
    grid-template-columns: 1fr;
  }
}
</style>
