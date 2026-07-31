<script setup>
import AppHeader from './AppHeader.vue'
import AppFooter from './AppFooter.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#fdfdfc]">
    <AppHeader />
    <main class="flex-1"><slot /></main>
    <AppFooter />
  </div>
</template>
