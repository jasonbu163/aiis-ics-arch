<!-- 显式选择现有版本，并保留未保存编辑的取消入口。 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElDialog } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { ConsoleActionButton, StatusCapsule } from '@aw-ui'
import type { Saved } from '../../services/caFlow'

const props = defineProps<{ flowId: string; versions: Saved[]; current?: number; guard: boolean; busy: boolean; requested?: number }>()
const emit = defineEmits<{ close: []; choose: [revision: number] }>()
const { t } = useI18n()
const key = (name: string) => 'flow-editor.' + name
const replacement = ref(props.requested)
const title = computed(() => replacement.value ? t(key('discardDraftTitle')) : `${props.flowId} · ${t(key('historyVersions'))}`)
function close() {
  if (replacement.value&&!props.requested) replacement.value = undefined
  else emit('close')
}
function choose(revision: number) {
  if (props.guard) replacement.value = revision
  else emit('choose', revision)
}
</script>

<template>
  <ElDialog :model-value="true" :title="title" class="ffs-dialog" width="min(520px, calc(100% - 32px))"
    :before-close="close" :show-close="!busy" :close-on-click-modal="!busy" :close-on-press-escape="!busy">
    <div class="ffs-dialog-body">
      <p v-if="replacement">{{ t(key('discardDraftText'),{revision:'r'+replacement}) }}</p>
      <div v-else v-for="(item,index) in versions" :key="item.document.flow.revision" class="ffs-version">
        <div class="ca-fields">
          <div class="ca-actions">
            <strong>r{{item.document.flow.revision}}</strong>
            <StatusCapsule v-if="index===0" :label="t(key('latestVersion'))" tone="success" />
            <StatusCapsule v-if="item.document.flow.revision===current" :label="t(key('currentVersion'))" tone="neutral" />
          </div>
          <span>{{ t(key('interval')) }} · {{ item.document.flow.trigger.interval_ms }}</span>
        </div>
        <ConsoleActionButton size="small" :tone="index===0?'primary':'secondary'" :disabled="busy"
          :label="t(key('openRevision'),{revision:'r'+item.document.flow.revision})" @click="choose(item.document.flow.revision)" />
      </div>
    </div>
    <template #footer>
      <div class="ffs-dialog-actions">
        <ConsoleActionButton size="small" :disabled="busy" :label="t(key('cancel'))" @click="close" />
        <ConsoleActionButton v-if="replacement" size="small" tone="danger" :disabled="busy" :label="t(key('discardDraft'))"
          @click="emit('choose',replacement!)" />
      </div>
    </template>
  </ElDialog>
</template>
