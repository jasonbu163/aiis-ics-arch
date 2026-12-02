<!-- DS有界观测日志与配置库路径/容量；无采集历史清库/上传/ACK。 -->
<template>
  <section class="console-stack" data-testid="page-logs">
    <LocalLogPanel />
  </section>
</template>
<script setup lang="ts">
import LocalLogPanel from '../../../../components/console/LocalLogPanel.vue';
</script>
