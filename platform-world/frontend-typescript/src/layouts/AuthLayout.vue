<!--
  文件路径: /frontend-typescript/src/layouts/AuthLayout.vue
  功能描述: 未登录状态应用壳层
  主要功能:
    - 承载登录前页面内容
    - 显示未登录顶部工具胶囊
    - 使用共享背景并支持登录页纵向滚动
-->
<template>
  <div class="auth-layout">
    <HeaderUtilityCapsule />

    <main class="auth-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import HeaderUtilityCapsule from '@/components/shell/HeaderUtilityCapsule.vue'
</script>

<style scoped>
.auth-layout {
  position: relative;
  display: flex;
  justify-content: center;
  min-height: 100vh;
  padding: 88px 32px 32px;
  background: var(--bg-primary);
}

.auth-content {
  align-self: center;
  width: 100%;
  display: flex;
  justify-content: center;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 768px) {
  .auth-layout {
    align-items: stretch;
    flex-direction: column;
    justify-content: flex-start;
    padding: 16px;
  }

  .auth-content {
    display: block;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
