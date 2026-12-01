<!-- 表格右侧操作列按表头和当前页按钮组的实际宽度定宽。 -->
<template>
  <el-table-column :label="label" :width="columnWidth" fixed="right" align="center" :resizable="false">
    <template #header>
      <span v-measure class="action-column-content">{{ label }}</span>
    </template>
    <template #default="scope">
      <div v-if="scope.$index >= 0" v-measure class="action-column-content">
        <slot v-bind="scope" />
      </div>
    </template>
  </el-table-column>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

const props = defineProps({
  label: { type: String, required: true },
  minWidth: { type: Number, default: 0 }
})

const widestContent = ref(0)
const columnWidth = computed(() => Math.max(80, props.minWidth, Math.ceil(widestContent.value) + 32))
const elements = new Set()
let observer

function measure() {
  let widest = 0
  for (const element of elements) widest = Math.max(widest, element.getBoundingClientRect().width)
  widestContent.value = widest
}

const vMeasure = {
  mounted(element) {
    observer ??= new ResizeObserver(measure)
    elements.add(element)
    observer.observe(element)
  },
  unmounted(element) {
    observer?.unobserve(element)
    elements.delete(element)
    measure()
  }
}

onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.action-column-content {
  display: inline-block;
  width: max-content;
  vertical-align: middle;
  white-space: nowrap;
}
</style>
