<script setup>
defineProps({ compact: { type: Boolean, default: false } })
</script>

<template>
  <RouterLink to="/" class="inline-flex items-center gap-2 text-zinc-950" aria-label="TinyHop 首頁">
    <span class="relative block h-7 w-12" aria-hidden="true">
      <span class="absolute left-0 top-3 h-3 w-5 rounded-t-full border-2 border-b-0 border-emerald-800" />
      <span class="absolute left-4 top-1 h-5 w-6 rounded-t-full border-2 border-b-0 border-emerald-800" />
      <span class="absolute right-0 top-4 h-2.5 w-2.5 rounded-full bg-emerald-700" />
    </span>
    <strong :class="compact ? 'text-xl' : 'text-2xl sm:text-3xl'" class="font-bold">TinyHop</strong>
  </RouterLink>
</template>
