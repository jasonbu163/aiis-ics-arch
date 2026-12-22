<!-- 通用计划列表、详情与管理员字段配置入口。 -->
<template><TaskPage kind="plan" :api="api" /></template>
<script setup lang="ts">
import TaskPage from '../../components/TaskPage.vue'
import * as api from '../../api'
</script>
