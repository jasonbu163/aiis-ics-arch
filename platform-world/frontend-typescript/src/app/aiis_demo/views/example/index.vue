<!-- 文件路径: /frontend-typescript/src/app/aiis_demo/views/example/index.vue
     功能描述: 纯离线模板页，使用现有主题与双语文案，无外部 I/O。 -->
<template>
  <div class="page-layout">
    <a-card>
      <template #title>{{ $t('aiis_demo.example.title') }}</template>
      <p>{{ $t('aiis_demo.example.description') }}</p>
    </a-card>
  </div>
</template>
