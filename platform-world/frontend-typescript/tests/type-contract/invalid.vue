<!-- 仅用于独立的编译反例。每个 reject 标记所在行必须出现类型诊断。 -->
<script setup lang="ts">
import { createMetric, updateBinding, updateLatest } from '@/app/equipment/api/observations'
import { createRecord } from '@/app/maintenance/api/records'
import PwPagination from '@/components/common/PwPagination.vue'
import FieldValues from '@/app/scheduling/views/FieldValues.vue'
import { list, upsert } from '@/app/plan/api'
import { resetUserPassword, updateUser } from '@/app/system/api/user'
import { getHistory } from '@/app/acquisition-data/api'

list({ page: 'first' }) // reject
list({ pageSize: [10] }) // reject
list({ createdFrom: false }) // reject
getHistory({ dbNumber: ['bad'] }) // reject
getHistory({ page: {} }) // reject
resetUserPassword(1, { newPassword: false }) // reject
updateUser(1, { isActive: 'true' }) // reject
declare const metric: Parameters<typeof createMetric>[0]
createMetric({ ...metric, metricKey: false }) // reject
updateBinding('latest', 'g', 1, { listOrder: ['bad'] }) // reject
updateLatest('1', { remark: { nested: true } }) // reject
createRecord('maintenance-logs', { equipmentCode: 'A', cycleDays: ['bad'] }) // reject
createRecord('fault-logs', { equipmentCode: 'A', occurredAt: 'x', faultName: 'test', status: 'wrong' }) // reject
upsert({ taskNo: 'QA', priority: 'high' }) // reject
const wrong = (page: string) => page.toUpperCase()
</script>

<template>
  <PwPagination @current-change="wrong" /> <!-- reject -->
  <PwPagination @change="wrong" /> <!-- reject -->
  <PwPagination total="bad" /> <!-- reject -->
  <FieldValues :items="{weight:{bad:true}}" :errors="{}" :fields="[]" prefix="" /> <!-- reject -->
  <FieldValues :items="{}" :errors="{weight:42}" :fields="[]" prefix="" /> <!-- reject -->
  <FieldValues :items="{}" :errors="{}" :fields="[]" prefix="" @update:items="wrong" /> <!-- reject -->
</template>
