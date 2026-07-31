<script setup>
import logoMark from '../assets/logo-mark.png'

defineProps({ compact: { type: Boolean, default: false } })
</script>

<template>
  <RouterLink to="/" class="inline-flex items-center gap-2 text-zinc-950" aria-label="TinyHop 首頁">
    <img :src="logoMark" alt="" class="h-7 w-auto shrink-0" aria-hidden="true">
    <strong :class="compact ? 'text-xl' : 'text-2xl sm:text-3xl'" class="font-bold">TinyHop</strong>
  </RouterLink>
</template>
