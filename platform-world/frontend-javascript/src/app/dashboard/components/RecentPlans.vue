<!--
  文件路径: /frontend-js/src/app/dashboard/components/RecentPlans.vue
  功能描述: Dashboard 近期计划列表组件
  主要功能:
    - 展示近期生产计划列表
    - 支持状态标签显示
    - 支持跳转到计划列表页面
-->
<template>
  <BaseCard class="chart-card" :title="$t('dashboard.recentPlans')">
    <template #actions>
      <a-button v-if="canViewPlans" type="text" size="small" class="card-action-button" @click="$router.push('/plan/list')">
        {{ $t('dashboard.viewAll') }}
      </a-button>
    </template>
    <a-table size="small" :data-source="recentPlans" bordered :scroll="{ x: &quot;max-content&quot;, y: &quot;260&quot; }" :pagination="false">
      <a-table-column :title="$t('plan.coilNo')" data-index="coilNo" :width="120" />
      <a-table-column :title="$t('plan.steelGrade')" data-index="grade" :width="80" />
      <a-table-column :title="$t('plan.weight')" data-index="weight" :width="100">
        <template #default="{ record: row }">{{ row.weight?.toFixed(3) }}</template>
      </a-table-column>
      <a-table-column :title="$t('plan.status')" data-index="status">
        <template #default="{ record: row }">
          <PlanStatusTag :status="row.status" size="small" />
        </template>
      </a-table-column>
    </a-table>
  </BaseCard>
</template>

<script setup>
import PlanStatusTag from '@/app/plan/components/PlanStatusTag.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { computed } from 'vue'
import { moduleRegistry } from '@/app/moduleRegistry'
import { canAccessRoute } from '@/app/moduleManifest'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const canViewPlans = computed(() => canAccessRoute(
  moduleRegistry.routeRecords.find(route => route.meta.pageId === 'plan.list'), userStore
))

defineProps({
  recentPlans: {
    type: Array,
    required: true,
    default: () => []
  }
})
</script>
