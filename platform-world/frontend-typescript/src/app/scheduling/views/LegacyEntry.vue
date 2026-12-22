<!-- 旧书签通过原路由守卫，再检查独立排班页面授权。 -->
<template>
  <BaseCard v-if="!canOpen" :title="t('scheduling.title')">
    <a-alert type="warning" show-icon :message="t('scheduling.error.noPageAccess')" />
  </BaseCard>
  <div v-else aria-busy="true" />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BaseCard from '@/components/common/BaseCard.vue'
import { schedulingAdopted } from '../manifest.ts'
import { useUserStore } from '@/store/user'

const router = useRouter()
const { t } = useI18n()
const user = useUserStore()
const canOpen = computed(() => schedulingAdopted && user.hasPageAccess('scheduling.calendar'))
onMounted(() => {
  if (canOpen.value) router.replace({ name: 'SchedulingCalendar' })
})
</script>
