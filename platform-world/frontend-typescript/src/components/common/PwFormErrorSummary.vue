<!-- 保存动作旁的常驻反馈，定位项可通过键盘激活。 -->
<template>
  <div class="pw-form-error-summary" :class="{ 'pw-form-error-summary--visible': issues.length || message }">
    <div role="status" class="pw-form-error-summary__status" aria-atomic="true">
      {{ message || (issues.length ? $t('common.formErrors', { count: issues.length }) : '') }}
    </div>
    <ul v-if="issues.length" class="pw-form-error-summary__issues">
      <li v-for="issue in issues" :key="issue.key">
        <button type="button" class="pw-form-error-summary__link" @click="$emit('locate', issue.key)">
          {{ issue.label }} · {{ issue.message }}
        </button>
      </li>
    </ul>
    <slot name="recovery" />
  </div>
</template>

<script setup lang="ts">
defineProps({
  issues: { type: Array as import('vue').PropType<{key: string; label: string; message: string}[]>, default: () => [] },
  message: { type: String, default: '' }
})
defineEmits<{ locate: [key: string] }>()
</script>

<style scoped>
:global(.pw-form-error-field) {
  color: color-mix(in srgb, var(--danger) 78%, var(--text-primary));
  overflow-wrap: anywhere;
}
.pw-form-error-summary {
  text-align: start;
  color: color-mix(in srgb, var(--danger) 78%, var(--text-primary));
  overflow-wrap: anywhere;
}
.pw-form-error-summary--visible { margin-block-end: 10px; }
.pw-form-error-summary__status { font-weight: 600; }
.pw-form-error-summary__issues {
  margin: 4px 0 0;
  padding-inline-start: 20px;
  max-height: min(88px, 15dvh);
  overflow: auto;
}
.pw-form-error-summary__link {
  padding: 2px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  text-decoration: underline;
  cursor: pointer;
}
.pw-form-error-summary__link:focus-visible { outline: 2px solid currentColor; outline-offset: -1px; }
</style>
