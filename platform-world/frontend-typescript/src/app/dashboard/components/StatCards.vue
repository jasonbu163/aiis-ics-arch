<!--
  文件路径: /frontend-typescript/src/app/dashboard/components/StatCards.vue
  功能描述: Dashboard 统计卡片组件
  主要功能:
    - 展示今日产量、待执行计划、已完成卷数、OEE 等核心指标
    - 支持日夜模式适配
    - 响应式布局
-->
<template>
  <a-row :gutter="20" class="stats-row">
    <a-col :xs="24" :sm="12" :md="6">
      <MetricCard
        :title="`${$t('dashboard.stats.todayProduction')}(${$t('common.unit.ton')})`"
        :value="stats.todayProduction ?? ''"
      >
        <template #icon>
          <span class="pw-icon" :style="{ fontSize: (32) + 'px' }"><Box /></span>
        </template>
      </MetricCard>
    </a-col>
    <a-col :xs="24" :sm="12" :md="6">
      <MetricCard :title="$t('dashboard.stats.pendingPlans')" :value="stats.pendingPlans ?? ''">
        <template #icon>
          <span class="pw-icon" :style="{ fontSize: (32) + 'px' }"><Document /></span>
        </template>
      </MetricCard>
    </a-col>
    <a-col :xs="24" :sm="12" :md="6">
      <MetricCard :title="$t('dashboard.stats.completedCoils')" :value="stats.completedCoils ?? ''">
        <template #icon>
          <span class="pw-icon" :style="{ fontSize: (32) + 'px' }"><Checked /></span>
        </template>
      </MetricCard>
    </a-col>
    <a-col :xs="24" :sm="12" :md="6">
      <MetricCard :title="$t('dashboard.stats.oee')" :value="stats.oee ?? ''" unit="%">
        <template #icon>
          <span class="pw-icon" :style="{ fontSize: (32) + 'px' }"><Cpu /></span>
        </template>
      </MetricCard>
    </a-col>
  </a-row>
</template>

<script setup lang="ts">
import MetricCard from '@/components/common/MetricCard.vue'

defineProps({
  stats: {
    type: Object as import('vue').PropType<Partial<import('../types').Dashboard['DashboardStats']>>,
    required: true,
    default: () => ({
      todayProduction: 0,
      pendingPlans: 0,
      completedCoils: 0,
      oee: 0
    })
  }
})
</script>

<style scoped>
/* 间距由父组件 index.vue 统一控制，但内部栅格列 需要设置 margin-bottom 防止贴在一起 */
.stats-row { margin-bottom: 0; }
.stats-row .ant-col { margin-bottom: 20px; }

/* 在大屏幕上，如果一行显示4个，最后一个不需要 margin-bottom */
@media (min-width: 992px) {
  .stats-row .ant-col:nth-last-child(-n+4) { margin-bottom: 0; }
}

/* 在中等屏幕上，如果一行显示2个，最后两个不需要 margin-bottom */
@media (min-width: 768px) and (max-width: 991px) {
  .stats-row .ant-col:nth-last-child(-n+2) { margin-bottom: 0; }
}
</style>
