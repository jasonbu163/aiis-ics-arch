<!-- 能耗配置管理首开采样组，并按配置用途排列工作区。 -->
<template>
  <div class="page-layout energy-configuration">
    <BaseCard class="workspace-switch-card">
      <template #title>
        <el-radio-group v-model="active" class="card-action-segmented card-action-segmented--independent"
          :aria-label="t('energy.configuration')">
          <el-radio-button value="groups"><ActionButton tag="span" :variant="active === 'groups' ? 'primary' : 'secondary'">{{ t('energy.samplingGroups.title') }}</ActionButton></el-radio-button>
          <el-radio-button value="meters"><ActionButton tag="span" :variant="active === 'meters' ? 'primary' : 'secondary'">{{ t('energy.meters.title') }}</ActionButton></el-radio-button>
          <el-radio-button value="metrics"><ActionButton tag="span" :variant="active === 'metrics' ? 'primary' : 'secondary'">{{ t('energy.observation.energyConfig') }}</ActionButton></el-radio-button>
          <el-radio-button value="curves"><ActionButton tag="span" :variant="active === 'curves' ? 'primary' : 'secondary'">{{ t('energy.curves.title') }}</ActionButton></el-radio-button>
          <el-radio-button value="sources"><ActionButton tag="span" :variant="active === 'sources' ? 'primary' : 'secondary'">{{ t('energy.writeSources.title') }}</ActionButton></el-radio-button>
          <el-radio-button value="prices"><ActionButton tag="span" :variant="active === 'prices' ? 'primary' : 'secondary'">{{ t('energy.pricing.items') }}</ActionButton></el-radio-button>
        </el-radio-group>
      </template>
    </BaseCard>
    <EnergySamplingGroups v-if="active === 'groups'" />
    <EnergyMeters v-else-if="active === 'meters'" />
    <EnergyAdmin v-else-if="active === 'metrics'" kind="config" />
    <EnergyWriteSources v-else-if="active === 'sources'" />
    <EnergyPriceItems v-else-if="active === 'prices'" />
    <EnergyCurveGroups v-else-if="active === 'curves'" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import EnergySamplingGroups from '../components/EnergySamplingGroups.vue'
import EnergyMeters from '../components/EnergyMeters.vue'
import EnergyAdmin from '../components/EnergyAdmin.vue'
import EnergyPriceItems from '../components/EnergyPriceItems.vue'
import EnergyCurveGroups from '../components/EnergyCurveGroups.vue'
import EnergyWriteSources from '../components/EnergyWriteSources.vue'

const { t } = useI18n()
const active = ref('groups')
</script>

<style scoped>
.energy-configuration {
  display: grid;
  align-content: start;
  gap: var(--space-md);
  min-width: 0;
  container: energy-config / inline-size;
}
.energy-configuration > :deep(.base-card) { height: auto; min-width: 0; }
.energy-configuration :deep(.base-card:not(.workspace-switch-card) > .base-card__header) { flex-wrap: wrap; padding-block: 10px; }
@media (max-width: 1279px) {
  :global(body:has(.energy-configuration)) { min-width: 0; }
}
@media (max-width: 768px) {
  /* 展开侧栏时，为多行应用顶栏预留空间。 */
  @container energy-config (max-width: 300px) {
    .energy-configuration > :deep(.base-card:first-child) { margin-block-start: 56px; }
  }
  @container energy-config (max-width: 250px) {
    .energy-configuration > :deep(.base-card:first-child) { margin-block-start: 108px; }
  }
  @container energy-config (max-width: 200px) {
    .energy-configuration > :deep(.base-card:first-child) { margin-block-start: 160px; }
  }
}
</style>
