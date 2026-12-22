<!-- PW 列表主卡：有筛选为三栏，无筛选为两栏。数据、权限和分页状态由页面持有。 -->
<template>
  <BaseCard class="pw-list-card" :title="title" body-class="pw-list-card-body">
    <template v-if="$slots.title" #title><slot name="title" /></template>
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
    <div v-if="$slots.filters" class="pw-list-card-filters pw-card-tools"><slot name="filters" /></div>
    <div class="pw-list-panel">
      <div v-if="$slots.tools" class="pw-list-toolbar"><slot name="tools" /></div>
      <slot />
      <slot name="footer" />
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import BaseCard from './BaseCard.vue'

defineProps({ title: { type: String, default: '' } })
</script>

<style scoped>
.pw-list-card { container-type: inline-size; }
.pw-list-panel { grid-template-columns: minmax(0, 1fr); }
.pw-list-card :deep(.pw-list-card-body) { padding: 0; }
.pw-list-card :deep(.base-card__header) {
  flex-wrap: wrap;
  padding: 12px var(--pw-list-inset, 24px);
}
.pw-list-card :deep(.base-card__actions) { min-width: 0; max-width: 100%; flex: 0 1 auto; }
.pw-list-card-filters {
  padding: 16px var(--pw-list-inset, 24px);
  border-bottom: 1px solid var(--border-secondary);
}
@media (max-width: 600px) {
  .pw-list-card { --pw-list-inset: 16px; }
}
</style>
