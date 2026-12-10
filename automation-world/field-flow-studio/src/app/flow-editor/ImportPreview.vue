<!-- 流程包预览与缺失资源续办。文件选择和确认 token 由工作区保管。 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElDialog } from 'element-plus'
import { useI18n } from 'vue-i18n'
import { ConsoleActionButton, StatusCapsule } from '@aw-ui'
import { copyIdError, type FlowPreview, type Issue, type Kind } from '../../services/caFlow'
import type { Resources } from '../../services/caResources'
import PlcResources from '../plc-catalog/PlcResources.vue'
import HttpResources from '../http-connections/HttpResources.vue'

type BindingStep =
  | { kind: 'plc'; plc: string; point: string; type: Kind }
  | { kind: 'http'; id: string }

const props = defineProps<{ preview: FlowPreview; resources: Resources; flowIds: string[]; busy: boolean; error: string; invalidated: boolean }>()
const emit = defineEmits<{ cancel: []; refresh: []; confirm: [copyId: string | null]; reselect: [] }>()
const { t, te } = useI18n()
const key = (name: string) => 'flow-editor.' + name
const local = (name: string) => te(key(name)) ? t(key(name)) : name
const step = ref<BindingStep>()
const optionalCopy = ref(false)
const copyId = ref('')
const copy = computed(() => props.preview.status === 'conflict' || optionalCopy.value)
const copyError = computed(() => copyIdError(copyId.value, props.preview.document.flow.flow_id, props.flowIds))
const title = computed(() => t(key(step.value?.kind === 'plc' ? 'bindImportPlc' : step.value?.kind === 'http' ? 'bindHttp' : 'importPreview')))
const canConfirm = computed(() => !props.busy && !props.invalidated && !props.preview.issues.length
  && (!copy.value || !copyError.value))

function binding(issue: Issue): BindingStep | undefined {
  if (issue.code !== 'resource_reference_invalid') return
  const node = props.preview.document.flow.nodes.find(node => node.id === issue.node_id)
  if (node?.type === 'plc.read' || node?.type === 'plc.write') {
    return { kind: 'plc', plc: node.config.plc_ref, point: node.config.point_ref, type: node.config.value_type }
  }
  if (node?.type === 'http.request') return { kind: 'http', id: node.config.endpoint_ref }
}
const unresolved = computed(() => props.preview.issues.map(issue => ({ issue, binding: binding(issue) })))

function returnToPreview() {
  step.value = undefined
  emit('refresh')
}
function closeStep() {
  if (step.value) returnToPreview()
  else emit('cancel')
}
defineExpose({ closeStep })
</script>

<template>
  <ElDialog
    :model-value="true" :title="title" class="ffs-dialog" width="min(640px, calc(100% - 32px))"
    :close-on-click-modal="!busy" :close-on-press-escape="!busy" :show-close="!busy"
    :before-close="closeStep">
    <div class="ca-fields ffs-dialog-body">
      <p v-if="error" class="ca-error" role="alert">{{ local(error) }}</p>
      <template v-if="!step">
        <div class="ca-bar">
          <strong>{{ preview.document.flow.flow_id }} · r{{ preview.document.flow.revision }}</strong>
          <StatusCapsule :label="t(key('import_'+preview.status))" :tone="preview.status==='conflict'?'warning':'neutral'" />
        </div>
        <p class="ca-digest">SHA-256 · {{ preview.file_sha256 }}</p>
        <p v-if="unresolved.length" class="ca-note" role="status">{{ t(key('issues'), { count: unresolved.length }) }}</p>
        <p v-else role="status">{{ t(key('valid')) }}</p>
        <div v-for="({issue, binding:target}, index) in unresolved" :key="index" class="ffs-import-issue">
          <div class="ffs-import-description">
            <strong>{{ issue.node_id || t(key('flowSettings')) }}</strong>
            <code v-if="target?.kind==='plc'">{{ target.plc }} / {{ target.point }} · {{ target.type }}</code>
            <code v-else-if="target?.kind==='http'">{{ target.id }}</code>
            <span>{{ local(issue.resource_reason || issue.code) }}</span>
          </div>
          <ConsoleActionButton v-if="target" size="small" :disabled="busy||invalidated"
            :label="t(key(target.kind==='plc'?'goBindPlc':'goBindHttp'))" @click="step=target" />
        </div>
        <label v-if="preview.status==='identical'&&!unresolved.length&&!invalidated" class="ca-check">
          <input v-model="optionalCopy" type="checkbox">{{ t(key('newCopy')) }}
        </label>
        <label v-if="copy&&!invalidated">
          {{ t(key('copyFlowId')) }}
          <input v-model.trim="copyId" maxlength="100" :aria-invalid="!!copyId&&!!copyError" :aria-describedby="copyId&&copyError?'ffs-copy-id-error':undefined">
        </label>
        <p v-if="copy&&copyId&&copyError&&!invalidated" id="ffs-copy-id-error" class="ca-error" role="alert">{{ local(copyError) }}</p>
      </template>
      <template v-else-if="step.kind==='plc'">
        <p class="ca-digest">{{ step.plc }} / {{ step.point }} · {{ step.type }}</p>
        <PlcResources :plcs="resources.plcs" :required-point="{plc:step.plc,point:step.point,kind:step.type}"
          @changed="emit('refresh')" @bound="returnToPreview" />
      </template>
      <template v-else>
        <HttpResources :connections="resources.http" :required-id="step.id" @bound="returnToPreview" />
      </template>
    </div>
    <template #footer>
      <div class="ffs-dialog-actions">
        <ConsoleActionButton size="small" :disabled="busy" :label="t(key(step?'returnPreview':'cancel'))" @click="closeStep" />
        <ConsoleActionButton v-if="!step" size="small" tone="primary" :disabled="invalidated?busy:!canConfirm"
          :label="t(key(invalidated?'selectFileAgain':copy?'newCopy':preview.status==='identical'?'openExisting':'confirmImport'))"
          @click="invalidated?emit('reselect'):emit('confirm',copy?copyId:null)" />
      </div>
    </template>
  </ElDialog>
</template>
