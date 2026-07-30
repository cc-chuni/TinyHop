<script setup>
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="min-h-screen bg-[#fdfdfc]">
    <AppHeader />
    <main><slot /></main>
  </div>
</template>
