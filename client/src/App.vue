<script setup>
import { isRouteLoading } from './lib/loading-state.js'
import LoadingScreen from './components/LoadingScreen.vue'
</script>

<template>
  <LoadingScreen v-if="isRouteLoading" />
  <RouterView />
</template>
