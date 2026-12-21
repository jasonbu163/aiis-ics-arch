<!-- 字段旁问号提示：悬停或键盘聚焦查看解释，复用Element Plus与主题token。 -->
<template>
  <ElTooltip ref="tooltip" @before-show="listen" @before-hide="stopListening" :content="text" placement="top" popper-class="ds-help-tooltip" :show-after="150" :trigger="['hover', 'focus']">
    <button type="button" @touchend="touch" class="ds-field-help" :aria-label="t('simulator.helpFor', {field: label})">
      <ElIcon><QuestionFilled /></ElIcon>
    </button>
  </ElTooltip>
</template>
<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { ElIcon, ElTooltip } from 'element-plus';
import { QuestionFilled } from '@element-plus/icons-vue';
import { useI18n } from 'vue-i18n';
const props = defineProps<{ label: string; text: string; dismissOnEscape?: boolean }>();
const tooltip = ref<InstanceType<typeof ElTooltip>>();
function touch(event: TouchEvent) {
  if (!props.dismissOnEscape) return;
  event.preventDefault();
  (event.currentTarget as HTMLButtonElement).focus();
  tooltip.value?.onOpen(event);
}
function dismiss(event: KeyboardEvent) {
  if (event.key === 'Escape') tooltip.value?.hide();
}
function listen() {
  if (props.dismissOnEscape) document.addEventListener('keydown', dismiss);
}
function stopListening() {
  document.removeEventListener('keydown', dismiss);
}
onBeforeUnmount(stopListening);
const { t } = useI18n();
</script>
