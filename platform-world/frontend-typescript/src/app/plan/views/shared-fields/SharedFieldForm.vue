<!-- 按字段作用域展示单项新增和编辑表单，草稿由字段管理页面管理。 -->
<template>
  <a-form :model="draft" :disabled="disabled" class="shared-field-form" @submit.prevent layout="vertical">
    <section class="field-form-section">
      <h3>{{ tr('dialog.definition') }}</h3>
      <div class="field-form-grid">
        <a-form-item :label="tr('fieldName')"><a-input :disabled="!isNew" :maxlength="64" v-model:value="draft.name" /></a-form-item>
        <a-form-item :label="tr('slot')"><a-input-number :min="1" :max="100" :precision="0" :disabled="!isNew" v-model:value="draft.slotNo" /></a-form-item>
        <a-form-item :label="tr('type')">
          <a-select :disabled="!isNew" v-model:value="draft.type">
            <a-select-option v-for="type in ['string','number','boolean']" :key="type" :value="type">{{ tr('types.' + type) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="tr('labelZh')"><a-input :maxlength="128" v-model:value="draft.labels['zh-CN']" /></a-form-item>
        <a-form-item :label="tr('labelEn')"><a-input :maxlength="128" v-model:value="draft.labels['en-US']" /></a-form-item>
        <a-form-item :label="tr('unit')"><a-input :disabled="!isNew" :maxlength="32" :value="draft.unit ?? undefined" @update:value="draft.unit = String($event)" /></a-form-item>
      </div>
    </section>
    <section v-for="group in groups" :key="group.name" class="field-form-section">
      <div class="field-form-heading">
        <h3>{{ tr('dialog.' + group.name) }}</h3>
        <a-tooltip placement="bottomLeft" :open="activeHelp === group.name" @open-change="activeHelp = $event ? group.name : ''" :trigger="['hover', 'focus']">
          <template #title>
            <div class="field-form-help">
              <p v-for="hint in group.hints" :key="hint">{{ tr('fieldHelp.' + hint) }}</p>
            </div>
          </template>
          <a-button class="field-form-help-trigger" :aria-label="tr('fieldHelp.label', { section: tr('dialog.' + group.name) })" @click="activeHelp = group.name" @keydown.esc.stop="activeHelp = ''" html-type="button" type="link">
            <span class="pw-icon"><QuestionFilled /></span>
          </a-button>
        </a-tooltip>
      </div>
      <div class="field-form-grid">
        <a-form-item v-if="group.name === 'usage' && settings.owners.length" :label="tr('owner')">
          <a-select @change="updateFieldOwner(draft)" :value="draft.performanceOwner ?? undefined" @update:value="setOwner($event)">
            <a-select-option v-for="owner in settings.owners" :key="owner" :value="owner">{{ tr('owners.' + owner) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-for="name in group.switches" :key="name">
          <a-checkbox :disabled="settingDisabled(draft, name)" v-model:checked="draft[name]">
            {{ tr(name) }}
          </a-checkbox>
        </a-form-item>
        <a-form-item v-for="name in group.orders" :key="name" :label="tr(name)">
          <a-input-number :min="0" :max="65535" :precision="0" :placeholder="tr('slotDefault')" :value="draft[name] ?? undefined" @update:value="draft[name] = $event == null ? null : Number($event)" />
        </a-form-item>
      </div>
    </section>
  </a-form>
</template>

<script setup lang="ts">
import type { TaskField } from '../../types'
import { ref } from 'vue'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import { fieldSettings, settingDisabled, updateFieldOwner } from '../../components/fieldSettings'

const props = defineProps({ tr: { type: Function as import('vue').PropType<(key: string, params?: Record<string, string>) => string>, required: true }, kind: { type: String, default: 'shared' }, isNew: Boolean, disabled: Boolean })
const draft = defineModel<TaskField>({ required: true })
function setOwner(value: unknown) {
  if (value === 'order_snapshot' || value === 'automated' || value === 'manual' || value === 'snapshot_auto') {
    draft.value.performanceOwner = value
  }
}
const settings = fieldSettings[props.kind]
const groups = [
  {
    name: 'usage', orders: [],
    switches: settings.switches.filter(name => !/^(plan|performance)/.test(name)),
    hints: [
      'enabled', 'nullable',
      ...(settings.owners.length ? ['manual', 'automated'] : []),
      ...(props.kind === 'shared' ? ['snapshot', 'snapshotAuto', 'writeback'] : [])
    ]
  },
  ...settings.orders.map(order => {
    const module = order === 'planOrder' ? 'plan' : 'performance'
    return { name: module, switches: settings.switches.filter(name => name.startsWith(module)), orders: [order], hints: [module, 'order'] }
  })
]
const activeHelp = ref('')
</script>

<style scoped>
.shared-field-form { display: grid; gap: 12px; }
.field-form-section { min-width: 0; padding: 14px 16px; border: 1px solid var(--border-secondary); border-radius: 12px; }
.field-form-section h3 { margin: 0 0 12px; color: var(--text-primary); font-size: 14px; font-weight: 590; }
.field-form-heading { display: flex; align-items: center; gap: 4px; margin-bottom: 12px; }
.field-form-heading h3 { margin: 0; }
.field-form-help-trigger.ant-btn { width: 24px; height: 24px; flex: 0 0 auto; font-size: 16px; }
.field-form-help { max-width: min(340px, calc(100vw - 56px)); white-space: normal; overflow-wrap: anywhere; }
.field-form-help p { margin: 0; }
.field-form-help p + p { margin-top: 6px; }
.field-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; }
.field-form-grid :deep(.ant-form-item) { min-width: 0; margin-bottom: 0; }
.field-form-grid :deep(.ant-form-item-label) { height: auto; line-height: 1.4; white-space: normal; overflow-wrap: anywhere; }
.field-form-grid :deep(.ant-input-number), .field-form-grid :deep(.ant-select) { width: 100%; }
.field-form-grid :deep(.ant-checkbox-wrapper), .field-form-grid :deep(.ant-checkbox-label) { height: auto; white-space: normal; }
@media (max-width: 520px) { .field-form-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
