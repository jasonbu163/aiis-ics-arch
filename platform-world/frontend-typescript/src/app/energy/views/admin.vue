<!-- 能耗配置管理首开采样组，并按配置用途排列工作区。 -->
<template>
  <div class="page-layout energy-configuration">
    <BaseCard class="workspace-switch-card">
      <template #title>
        <a-radio-group name="energy-config-workspace" class="card-action-segmented card-action-segmented--independent" :aria-label="t('energy.configuration')" v-model:value="active">
          <a-radio-button value="groups">{{ t('energy.samplingGroups.title') }}</a-radio-button>
          <a-radio-button value="meters">{{ t('energy.meters.title') }}</a-radio-button>
          <a-radio-button value="metrics">{{ t('energy.observation.energyConfig') }}</a-radio-button>
          <a-radio-button value="curves">{{ t('energy.curves.title') }}</a-radio-button>
          <a-radio-button value="sources">{{ t('energy.writeSources.title') }}</a-radio-button>
          <a-radio-button value="prices">{{ t('energy.pricing.items') }}</a-radio-button>
        </a-radio-group>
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

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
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
