<!--
  文件路径: /frontend-next-js/src/app/auxiliary/views/shift/index.vue
  功能描述: 班组管理页面，管理生产班组和排班信息
-->
<template>
  <div class="shift-page page-layout">
    <BaseCard class="shift-main-card" :title="$t('auxiliary.shift.title')">
      <template #actions>
        <ActionButton variant="refresh" :loading="shiftLoading || loading" @click="handleRefresh">
          <span class="pw-icon"><Refresh /></span>
          {{ $t('common.refresh') }}
        </ActionButton>
      </template>

      <section class="shift-tools-section">
        <div class="shift-filter-column">
          <BaseCard class="month-filter-card" :title="$t('auxiliary.shift.monthFilter')" compact>
            <a-form class="month-filter-form pw-card-tools" layout="vertical" @submit.prevent="queryMonth">
              <a-form-item :label="$t('auxiliary.shift.month')">
                <a-date-picker picker="month" :allow-clear="false" :placeholder="$t('auxiliary.shift.monthSelect')" value-format="YYYY-MM" v-model:value="monthDraft" />
              </a-form-item>
              <div class="month-filter-actions table-actions">
                <ActionButton variant="primary" html-type="submit" :disabled="!monthDraft" :loading="shiftLoading">{{ $t('common.search') }}</ActionButton>
                <ActionButton @click="resetMonthFilter">{{ $t('common.reset') }}</ActionButton>
              </div>
            </a-form>
          </BaseCard>

          <BaseCard :title="$t('auxiliary.shift.rules')" body-class="pw-card-tools" compact>
            <template #actions>
              <ActionButton v-if="canManageShift && shiftRule.id" variant="secondary" size="small" @click="handleEditRule">
                {{ $t('common.edit') }}
              </ActionButton>
            </template>
            <div v-if="shiftRule.id" class="rule-content">
              <p class="rule-desc">{{ ruleDescription }}</p>
              <div class="pw-card-tool-field">
                <span class="pw-card-tool-label">{{ $t('auxiliary.shift.dayShift') }}</span>
                <span class="pw-card-tool-value">{{ formatRuleRange(shiftRule.dayShiftStart, shiftRule.dayShiftEnd) }}</span>
              </div>
              <div v-if="shiftRule.shiftMode === 'three_shift'" class="pw-card-tool-field">
                <span class="pw-card-tool-label">{{ $t('auxiliary.shift.middleShift') }}</span>
                <span class="pw-card-tool-value">{{ formatRuleRange(shiftRule.middleShiftStart, shiftRule.middleShiftEnd) }}</span>
              </div>
              <div class="pw-card-tool-field">
                <span class="pw-card-tool-label">{{ $t('auxiliary.shift.nightShift') }}</span>
                <span class="pw-card-tool-value">{{ formatRuleRange(shiftRule.nightShiftStart, shiftRule.nightShiftEnd) }}</span>
              </div>
              <div class="pw-card-tool-field">
                <span class="pw-card-tool-label">{{ $t('auxiliary.shift.cycle') }}</span>
                <span class="pw-card-tool-value">{{ shiftRule.cycleName || $t('auxiliary.shift.fourThree') }}</span>
              </div>
            </div>
            <p v-else class="rule-desc">{{ $t('auxiliary.shift.ruleNotConfigured') }}</p>
          </BaseCard>
        </div>

        <div class="shift-side-column">
          <BaseCard :title="$t('auxiliary.shift.teamList')" compact>
            <template #actions>
              <ActionButton v-if="canManageShift" variant="primary" size="small" @click="handleAddTeam">
                {{ $t('common.add') }}
              </ActionButton>
            </template>
            <a-table ref="teamTableRef" class="vibe-table team-table" :data-source="teamInfo" bordered :scroll="{ x: teamTableWidth }" :loading="loading" :pagination="false">
              <a-table-column :title="$t('auxiliary.shift.teamName')" data-index="teamName" :width="teamColumnWidth('teamName')" :min-width="90" />
              <a-table-column :title="$t('auxiliary.shift.leader')" data-index="leader" :width="teamColumnWidth('leader')" :min-width="90" />
              <a-table-column align="right" :title="$t('auxiliary.shift.members')" data-index="members" :width="teamColumnWidth('members')" />
              <a-table-column :title="$t('common.operation')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
                <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
                  <div class="row-actions">
                    <ActionButton v-if="canManageShift" variant="row" @click="handleEditTeam(row, $event)">{{ $t('common.edit') }}</ActionButton>
                    <span v-else>-</span>
                  </div>
                </div></template>
              </a-table-column>
            </a-table>
          </BaseCard>
        </div>
      </section>

      <section class="schedule-content-section">
        <BaseCard class="calendar-card" :title="$t('auxiliary.shift.calendar')" compact>
          <template #actions>
            <div class="shift-legend">
              <span class="legend-item"><i class="dot day"></i>{{ $t('auxiliary.shift.dayShift') }}</span>
              <span class="legend-item"><i class="dot night"></i>{{ $t('auxiliary.shift.nightShift') }}</span>
            </div>
          </template>
          <a-calendar :value="dayjs(calendarDate)" @update:value="calendarDate = $event.toDate()">
            <template #dateCellRender="{ current }">
              <div class="calendar-cell">
                <div v-if="getShiftInfo(current.format('YYYY-MM-DD'))" class="shift-tags">
                  <a-tag v-for="(info, index) in getShiftInfo(current.format('YYYY-MM-DD'))" :key="index" :color="getShiftType(info.shift)">
                    {{ info.shiftName }}
                  </a-tag>
                </div>
              </div>
            </template>
          </a-calendar>
        </BaseCard>

        <BaseCard class="schedule-card" :title="$t('auxiliary.shift.schedule')" compact>
          <template #actions>
            <ActionButton v-if="canManageShift" variant="primary" size="small" @click="handleAddShift">
              <span class="pw-icon"><Plus /></span>
              {{ $t('common.add') }}
            </ActionButton>
          </template>
          <div class="table-scroll">
            <a-table ref="shiftTableRef" class="vibe-table pw-table-striped" :data-source="shiftList" bordered :scroll="{ x: shiftTableWidth }" :loading="shiftLoading" :pagination="false">
              <a-table-column :title="$t('auxiliary.shift.date')" data-index="date" :width="shiftColumnWidth('date')" />
              <a-table-column :title="shiftRule.id ? `${$t('auxiliary.shift.dayShift')} (${$t('auxiliary.shift.dayShiftTime')})` : $t('auxiliary.shift.dayShift')" :width="shiftColumnWidth('dayShift')" :min-width="180">
                <template #default="{ record: row }">
                  <a-tag color="success">{{ getTeamName(row.dayLeader) }}</a-tag>
                </template>
              </a-table-column>
              <a-table-column :title="shiftRule.id ? `${$t('auxiliary.shift.nightShift')} (${$t('auxiliary.shift.nightShiftTime')})` : $t('auxiliary.shift.nightShift')" :width="shiftColumnWidth('nightShift')" :min-width="180">
                <template #default="{ record: row }">
                  <a-tag color="default">{{ getTeamName(row.nightLeader) }}</a-tag>
                </template>
              </a-table-column>
              <a-table-column :title="$t('auxiliary.shift.dayShiftLeader')" data-index="dayLeader" :width="shiftColumnWidth('dayLeader')" />
              <a-table-column :title="$t('auxiliary.shift.nightShiftLeader')" data-index="nightLeader" :width="shiftColumnWidth('nightLeader')" />
              <a-table-column :title="$t('common.operation')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(2)">
                <template #default="{ record: row }"><div v-measure-action="2" class="pw-action-cell">
                  <div class="row-actions">
                    <ActionButton v-if="canManageShift" variant="row" @click="handleEditShift(row, $event)">{{ $t('auxiliary.shift.adjust') }}</ActionButton>
                    <span v-else>-</span>
                  </div>
                </div></template>
              </a-table-column>
            </a-table>
          </div>
          <PwPagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[7, 14, 31]" class="pagination" @size-change="loadShifts" @current-change="loadShifts" :show-size-changer="true" :show-quick-jumper="false" />
        </BaseCard>
      </section>
    </BaseCard>

    <a-modal :title="teamDialogTitle" width="min(680px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" :open="teamDialogVisible" :closable="false" centered mask-closable @cancel="handleTeamDialogClose" :focus-trigger-after-close="false" :after-close="finishTeamDialogClose">
      <a-form :key="teamDialogGeneration" ref="teamFormRef" :model="teamForm" :rules="teamFormRules" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3>{{ $t('common.basicInfo') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('auxiliary.shift.teamName')" name="teamName">
              <a-input :placeholder="$t('common.pleaseInput') + $t('auxiliary.shift.teamName')" v-model:value="teamForm.teamName" />
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.leader')" name="leader">
              <a-input :placeholder="$t('common.pleaseInput') + $t('auxiliary.shift.leader')" v-model:value="teamForm.leader" />
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.members')" name="members">
              <a-input-number :min="1" v-model:value="teamForm.members" />
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.phone')" name="phone">
              <a-input :placeholder="$t('common.pleaseInput') + $t('auxiliary.shift.phone')" v-model:value="teamForm.phone" />
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="vibe-dialog-footer">
          <ActionButton variant="secondary" @click="handleTeamDialogClose">{{ $t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="teamSaving" @click="handleTeamSubmit">{{ $t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="shiftDialogTitle" width="min(680px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" :open="shiftDialogVisible" :closable="false" centered mask-closable @cancel="handleShiftDialogClose" :focus-trigger-after-close="false" :after-close="finishShiftDialogClose">
      <a-form :model="shiftForm" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3>{{ $t('auxiliary.shift.schedule') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('auxiliary.shift.date')">
              <a-date-picker value-format="YYYY-MM-DD" :placeholder="$t('common.selectDate')" :disabled="Boolean(shiftForm.id)" v-model:value="shiftForm.date" />
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.dayShiftGroup')">
              <a-select :placeholder="$t('common.pleaseSelect')" v-model:value="shiftForm.dayLeader">
                <a-select-option v-for="team in teamInfo" :key="team.id" :value="team.leader">{{ team.teamName }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.nightShiftGroup')">
              <a-select :placeholder="$t('common.pleaseSelect')" v-model:value="shiftForm.nightLeader">
                <a-select-option v-for="team in teamInfo" :key="team.id" :value="team.leader">{{ team.teamName }}</a-select-option>
              </a-select>
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="vibe-dialog-footer">
          <ActionButton variant="secondary" @click="handleShiftDialogClose">{{ $t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="shiftSaving" @click="handleShiftSubmit">{{ $t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="$t('auxiliary.shift.ruleEdit')" width="min(920px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" :open="ruleDialogVisible" :closable="false" centered mask-closable @cancel="handleRuleDialogClose" :focus-trigger-after-close="false" :after-close="finishRuleDialogClose">
      <a-form :model="ruleForm" class="standard-dialog-form" layout="vertical">
        <section class="dialog-section">
          <h3>{{ $t('auxiliary.shift.ruleConfig') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('auxiliary.shift.ruleMode')">
              <a-select v-model:value="ruleForm.shiftMode">
                <a-select-option value="two_shift">{{ $t('auxiliary.shift.twoShift') }}</a-select-option>
                <a-select-option value="three_shift">{{ $t('auxiliary.shift.threeShift') }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.cycle')">
              <a-input :placeholder="$t('common.pleaseInput') + $t('auxiliary.shift.cycle')" v-model:value="ruleForm.cycleName" />
            </a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <h3>{{ $t('auxiliary.shift.shiftTime') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item :label="$t('auxiliary.shift.dayShift')">
              <div class="time-range">
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.dayShiftStart" :placeholder="$t('common.rangeStart')" />
                <span class="time-separator">–</span>
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.dayShiftEnd" :placeholder="$t('common.rangeEnd')" />
              </div>
            </a-form-item>
            <a-form-item v-if="ruleForm.shiftMode === 'three_shift'" :label="$t('auxiliary.shift.middleShift')">
              <div class="time-range">
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.middleShiftStart" :placeholder="$t('common.rangeStart')" />
                <span class="time-separator">–</span>
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.middleShiftEnd" :placeholder="$t('common.rangeEnd')" />
              </div>
            </a-form-item>
            <a-form-item :label="$t('auxiliary.shift.nightShift')">
              <div class="time-range">
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.nightShiftStart" :placeholder="$t('common.rangeStart')" />
                <span class="time-separator">–</span>
                <a-time-picker format="HH:mm" value-format="HH:mm" v-model:value="ruleForm.nightShiftEnd" :placeholder="$t('common.rangeEnd')" />
              </div>
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="vibe-dialog-footer">
          <ActionButton variant="secondary" @click="handleRuleDialogClose">{{ $t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :disabled="!shiftRule.id || !ruleForm.id" :loading="ruleSaving" @click="handleRuleSubmit">{{ $t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import dayjs from 'dayjs'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { captureDialogFocus, notify } from '@/components/common/pwFeedback'
import {
  createShift,
  createShiftTeam,
  getShiftList,
  getShiftRule,
  getShiftTeamList,
  updateShift,
  updateShiftRule,
  updateShiftTeam
} from '@/app/auxiliary/api'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import { useUserStore } from '@/store/user'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'

const { t } = useI18n()
const userStore = useUserStore()
const teamColumnWidths = { teamName: 90, leader: 90, members: 80 }
const { tableRef: teamTableRef, tableWidth: teamTableWidth, columnWidth: teamColumnWidth } = useFittedTableColumns(
  () => teamColumnWidths, () => actionWidth(1), ['teamName', 'leader']
)
const shiftColumnWidths = { date: 130, dayShift: 180, nightShift: 180, dayLeader: 130, nightLeader: 130 }
const { tableRef: shiftTableRef, tableWidth: shiftTableWidth, columnWidth: shiftColumnWidth } = useFittedTableColumns(
  () => shiftColumnWidths, () => actionWidth(2), ['dayShift', 'nightShift']
)

const currentDate = new Date()
const selectedMonth = ref(formatLocalDate(currentDate).slice(0, 7))
const monthDraft = ref(selectedMonth.value)
const calendarDate = ref(currentDate)
const loading = ref(false)
const shiftLoading = ref(false)
let shiftRequest = 0
const teamInfo = ref([])
const shiftList = ref([])
const canManageShift = computed(() => ['admin', 'supervisor'].includes(userStore.role))

const pagination = reactive({
  page: 1,
  pageSize: 31,
  total: 0
})

const teamDialogVisible = ref(false)
const teamFormRef = ref()
const teamDialogGeneration = ref(0)
const teamSaving = ref(false)
let restoreTeamFocus
const teamFormDefaults = {
  id: null,
  teamName: '',
  leader: '',
  members: 1,
  phone: ''
}
const teamForm = reactive({ ...teamFormDefaults })

const shiftDialogVisible = ref(false)
const shiftSaving = ref(false)
let restoreShiftFocus
let shiftDialogGeneration = 0
const shiftForm = reactive({
  id: null,
  date: '',
  teamId: null,
  dayLeader: '',
  nightLeader: ''
})

const emptyShiftRule = {
  id: null, name: '', shiftMode: '', cycleName: '',
  dayShiftStart: '', dayShiftEnd: '', middleShiftStart: '', middleShiftEnd: '',
  nightShiftStart: '', nightShiftEnd: ''
}
const shiftRule = reactive({ ...emptyShiftRule })

const ruleDialogVisible = ref(false)
const ruleSaving = ref(false)
let restoreRuleFocus
let ruleDialogGeneration = 0
const ruleForm = reactive({ ...shiftRule })

const teamDialogTitle = computed(() => {
  return `${teamForm.id ? t('common.edit') : t('common.add')}${t('auxiliary.shift.teamName')}`
})

const shiftDialogTitle = computed(() => {
  return shiftForm.id ? t('auxiliary.shift.adjust') : t('auxiliary.shift.addShift')
})

const ruleModeText = computed(() => {
  return shiftRule.shiftMode === 'three_shift' ? t('auxiliary.shift.threeShift') : t('auxiliary.shift.twoShift')
})

const ruleDescription = computed(() => {
  const cycle = shiftRule.cycleName || t('auxiliary.shift.fourThree')
  return t('auxiliary.shift.ruleDesc', { mode: ruleModeText.value, cycle })
})

const teamFormRules = computed(() => ({
  teamName: [{ required: true, message: t('common.pleaseInput') + t('auxiliary.shift.teamName'), trigger: 'blur' }],
  leader: [{ required: true, message: t('common.pleaseInput') + t('auxiliary.shift.leader'), trigger: 'blur' }]
}))

function formatLocalDate(date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

const monthRange = computed(() => {
  const [year, month] = selectedMonth.value.split('-').map(Number)
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 0)
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end)
  }
})

const loadTeams = async () => {
  loading.value = true
  try {
    const res = await getShiftTeamList({ page: 1, pageSize: 100 })
    teamInfo.value = res.items || []
  } catch (error) {
    notify.error(t('common.error'))
  } finally {
    loading.value = false
  }
}

const loadShifts = async () => {
  const request = ++shiftRequest
  shiftLoading.value = true
  try {
    const res = await getShiftList({
      page: pagination.page,
      pageSize: pagination.pageSize,
      startDate: monthRange.value.startDate,
      endDate: monthRange.value.endDate
    })
    if (request !== shiftRequest) return
    shiftList.value = res.items || []
    pagination.total = res.total || 0
  } catch (error) {
    if (request === shiftRequest) notify.error(t('common.error'))
  } finally {
    if (request === shiftRequest) shiftLoading.value = false
  }
}

const loadShiftRule = async () => {
  try {
    const res = await getShiftRule()
    if (res === null) {
      Object.assign(shiftRule, emptyShiftRule)
      handleRuleDialogClose()
      return
    }
    Object.assign(shiftRule, {
      id: res.id,
      name: res.name || 'default',
      shiftMode: res.shiftMode || 'two_shift',
      cycleName: res.cycleName || t('auxiliary.shift.fourThree'),
      dayShiftStart: res.dayShiftStart || '08:00',
      dayShiftEnd: res.dayShiftEnd || '20:00',
      middleShiftStart: res.middleShiftStart || '08:00',
      middleShiftEnd: res.middleShiftEnd || '16:00',
      nightShiftStart: res.nightShiftStart || '20:00',
      nightShiftEnd: res.nightShiftEnd || '08:00'
    })
  } catch (error) {
    notify.error(t('common.error'))
  }
}

const getTeamName = (leader) => {
  const team = teamInfo.value.find(item => item.leader === leader)
  return team ? team.teamName : leader || '-'
}

const getShiftInfo = (dateStr) => {
  const shift = shiftList.value.find(item => item.date === dateStr)
  if (!shift) return null

  const result = []
  if (shift.dayLeader) {
    result.push({ shift: 'day', shiftName: `${t('auxiliary.shift.dayShift')}: ${getTeamName(shift.dayLeader)}` })
  }
  if (shift.nightLeader) {
    result.push({ shift: 'night', shiftName: `${t('auxiliary.shift.nightShift')}: ${getTeamName(shift.nightLeader)}` })
  }
  return result.length ? result : null
}

const getShiftType = (shift) => {
  return shift === 'day' ? 'success' : 'default'
}

const formatRuleRange = (start, end) => {
  return `${start || '--:--'}-${end || '--:--'}`
}

const queryMonth = () => {
  if (!monthDraft.value) return
  selectedMonth.value = monthDraft.value
  calendarDate.value = new Date(`${selectedMonth.value}-01T00:00:00`)
  pagination.page = 1
  return loadShifts()
}

const resetMonthFilter = () => {
  monthDraft.value = formatLocalDate(new Date()).slice(0, 7)
  return queryMonth()
}

const handleRefresh = () => {
  loadTeams()
  loadShifts()
  loadShiftRule()
}

const handleAddTeam = (event) => {
  if (!canManageShift.value) return
  restoreTeamFocus = captureDialogFocus(event?.currentTarget)
  Object.assign(teamForm, teamFormDefaults)
  teamDialogVisible.value = true
}

const handleEditTeam = (row, event) => {
  if (!canManageShift.value) return
  restoreTeamFocus = captureDialogFocus(event?.currentTarget)
  Object.assign(teamForm, { ...row })
  teamDialogVisible.value = true
}

const handleTeamSubmit = async () => {
  if (!canManageShift.value || !teamDialogVisible.value || !teamFormRef.value || teamSaving.value) return
  const current = teamDialogGeneration.value
  teamSaving.value = true
  try {
    const valid = await teamFormRef.value.validate().catch(() => false)
    if (!valid || current !== teamDialogGeneration.value) return

    const data = { ...teamForm }
    if (data.id) {
      await updateShiftTeam(data.id, data)
    } else {
      await createShiftTeam(data)
    }
    notify.success(t('common.success'))
    await loadTeams()
    if (current === teamDialogGeneration.value) handleTeamDialogClose()
  } catch (error) {
    if (current === teamDialogGeneration.value) notify.error(t('common.error'))
  } finally {
    teamSaving.value = false
  }
}

function finishTeamDialogClose() {
  if (teamDialogVisible.value) return
  restoreTeamFocus?.()
  restoreTeamFocus = undefined
}

const handleTeamDialogClose = () => {
  teamDialogGeneration.value++
  teamDialogVisible.value = false
  teamFormRef.value?.clearValidate()
  Object.assign(teamForm, teamFormDefaults)
}

const handleEditShift = (row, event) => {
  if (!canManageShift.value) return
  restoreShiftFocus = captureDialogFocus(event?.currentTarget)
  Object.assign(shiftForm, {
    id: row.id,
    date: row.date,
    teamId: row.teamId,
    dayLeader: row.dayLeader,
    nightLeader: row.nightLeader
  })
  shiftDialogVisible.value = true
}

const handleAddShift = (event) => {
  if (!canManageShift.value) return
  restoreShiftFocus = captureDialogFocus(event?.currentTarget)
  Object.assign(shiftForm, {
    id: null,
    date: '',
    teamId: teamInfo.value[0]?.id || null,
    dayLeader: teamInfo.value[0]?.leader || '',
    nightLeader: teamInfo.value[1]?.leader || ''
  })
  shiftDialogVisible.value = true
}

function finishShiftDialogClose() {
  if (shiftDialogVisible.value) return
  restoreShiftFocus?.()
  restoreShiftFocus = undefined
}

const handleShiftDialogClose = () => {
  shiftDialogGeneration++
  shiftDialogVisible.value = false
}

const handleShiftSubmit = async () => {
  if (!canManageShift.value || !shiftDialogVisible.value || shiftSaving.value) return
  if (!shiftForm.date) {
    notify.error(t('auxiliary.shift.dateRequired'))
    return
  }
  const fallbackTeamId = shiftForm.teamId || teamInfo.value[0]?.id
  if (!fallbackTeamId) {
    notify.error(t('auxiliary.shift.teamRequired'))
    return
  }

  const current = shiftDialogGeneration
  shiftSaving.value = true
  try {
    if (shiftForm.id) {
      await updateShift(shiftForm.id, {
        dayLeader: shiftForm.dayLeader,
        nightLeader: shiftForm.nightLeader
      })
    } else {
      if (shiftList.value.some(item => item.date === shiftForm.date)) {
        notify.error(t('auxiliary.shift.duplicateDate'))
        return
      }
      await createShift({
        date: shiftForm.date,
        teamId: fallbackTeamId,
        dayLeader: shiftForm.dayLeader,
        nightLeader: shiftForm.nightLeader
      })
    }
    notify.success(t('common.success'))
    await loadShifts()
    if (current === shiftDialogGeneration) handleShiftDialogClose()
  } catch (error) {
    if (current === shiftDialogGeneration) notify.error(t('common.error'))
  } finally {
    shiftSaving.value = false
  }
}

const handleEditRule = (event) => {
  if (!canManageShift.value || !shiftRule.id) return
  restoreRuleFocus = captureDialogFocus(event?.currentTarget)
  Object.assign(ruleForm, { ...shiftRule })
  ruleDialogVisible.value = true
}

function finishRuleDialogClose() {
  if (ruleDialogVisible.value) return
  restoreRuleFocus?.()
  restoreRuleFocus = undefined
}

const handleRuleDialogClose = () => {
  ruleDialogGeneration++
  ruleDialogVisible.value = false
}

const handleRuleSubmit = async () => {
  if (!canManageShift.value || !ruleDialogVisible.value || !shiftRule.id || !ruleForm.id || ruleSaving.value) return
  const current = ruleDialogGeneration
  ruleSaving.value = true
  try {
    const payload = {
      name: ruleForm.name || 'default',
      shiftMode: ruleForm.shiftMode,
      cycleName: ruleForm.cycleName,
      dayShiftStart: ruleForm.dayShiftStart,
      dayShiftEnd: ruleForm.dayShiftEnd,
      middleShiftStart: ruleForm.shiftMode === 'three_shift' ? ruleForm.middleShiftStart : null,
      middleShiftEnd: ruleForm.shiftMode === 'three_shift' ? ruleForm.middleShiftEnd : null,
      nightShiftStart: ruleForm.nightShiftStart,
      nightShiftEnd: ruleForm.nightShiftEnd,
      status: 'active'
    }
    const res = await updateShiftRule(shiftRule.id, payload)
    Object.assign(shiftRule, {
      id: res.id,
      name: res.name,
      shiftMode: res.shiftMode,
      cycleName: res.cycleName,
      dayShiftStart: res.dayShiftStart,
      dayShiftEnd: res.dayShiftEnd,
      middleShiftStart: res.middleShiftStart || '08:00',
      middleShiftEnd: res.middleShiftEnd || '16:00',
      nightShiftStart: res.nightShiftStart,
      nightShiftEnd: res.nightShiftEnd
    })
    notify.success(t('common.success'))
    if (current === ruleDialogGeneration) handleRuleDialogClose()
  } catch (error) {
    if (current === ruleDialogGeneration) notify.error(t('common.error'))
  } finally {
    ruleSaving.value = false
  }
}

onMounted(() => {
  loadTeams()
  loadShifts()
  loadShiftRule()
})
</script>

<style scoped>
.shift-page {
  display: block;
}

:deep(.shift-main-card > .base-card__body) {
  padding: 0;
}

:deep(.shift-main-card > .base-card__header) {
  min-height: 76px;
}

.shift-tools-section {
  display: grid;
  grid-template-columns: minmax(280px, 0.55fr) minmax(560px, 1.45fr);
  align-items: start;
  gap: 24px;
  padding: 24px;
  border-bottom: 1px solid var(--border-secondary);
}

.shift-filter-column,
.shift-side-column {
  display: grid;
  gap: 24px;
  align-content: start;
}

.month-filter-card {
  height: auto;
}

.month-filter-form {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--space-sm);
}

.month-filter-form :deep(.ant-form-item) {
  flex: 1 1 min(100%, 112px);
  min-width: 0;
  margin: 0;
}

.month-filter-actions { margin-inline-start: auto; }

.month-filter-form :deep(.ant-picker) {
  width: 100%;
}

.schedule-content-section {
  display: grid;
  gap: 24px;
  padding: 24px;
}

.calendar-card :deep(.base-card__body),
.schedule-card :deep(.base-card__body) {
  padding: 0;
}

.shift-legend {
  display: flex;
  gap: 14px;
  align-items: center;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 510;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
}

.dot.day {
  background: var(--success);
}

.dot.night {
  background: var(--info);
}

.calendar-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  padding: 6px;
}

.calendar-cell .day {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 590;
}

.shift-tags {
  display: grid;
  gap: 4px;
  align-content: start;
}

.rule-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 116px), 1fr));
  gap: 10px;
}

.rule-desc {
  grid-column: 1 / -1;
  margin: 0 0 4px;
  color: var(--text-tertiary);
  font-size: 13px;
  line-height: 1.6;
}

.team-table {
  width: 100%;
}

.table-scroll {
  padding: 24px 24px 0;
}

.pagination {
  margin: 0 24px 24px;
}

.standard-dialog-form {
  display: grid;
  gap: 28px;
}

.dialog-section {
  display: grid;
  gap: 18px;
}

.dialog-section h3 {
  margin: 0;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-secondary);
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 680;
}

.dialog-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.dialog-form-grid :deep(.ant-form-item) {
  margin: 0;
}

.dialog-form-grid :deep(.ant-input-number),
.dialog-form-grid :deep(.ant-select),
.dialog-form-grid :deep(.ant-picker) {
  width: 100%;
}

.time-separator {
  color: var(--text-tertiary);
}

.time-range {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  width: 100%;
}

.time-range :deep(.ant-picker) {
  width: 100%;
}

:deep(.ant-calendar) {
  --pw-calendar-border-color: var(--border-secondary);
  background: transparent;
}

:deep(.ant-calendar-header) {
  padding: 18px 24px;
  border-bottom-color: var(--border-secondary);
}

:deep(.ant-calendar-body) {
  padding: 0 24px 24px;
}

:deep(.ant-calendar-table .ant-calendar-day) {
  height: 96px;
  padding: 0;
}

:deep(.ant-calendar-table .ant-calendar-day:hover) {
  background: var(--sidebar-active-bg);
}

:deep(.ant-calendar-table td.is-selected) {
  background: var(--primary-subtle);
}

@media (max-width: 1280px) {
  .shift-tools-section {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dialog-form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
