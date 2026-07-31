<script setup>
defineProps({ compact: { type: Boolean, default: false } })
</script>

<template>
  <RouterLink to="/" class="inline-flex items-center gap-2 text-zinc-950" aria-label="TinyHop 首頁">
    <svg
      class="h-7 w-11 shrink-0 text-emerald-800"
      viewBox="0 0 48 30"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.5 23.5C1.5 17.8 5.3 14.5 10.5 14.5C15.7 14.5 18.5 18.1 18.5 23.5C18.5 15.2 23 9.5 30 9.5C36.9 9.5 40.8 14.6 40.8 20.8"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <circle cx="45" cy="21" r="2.5" fill="currentColor" />
    </svg>
    <strong :class="compact ? 'text-xl' : 'text-2xl sm:text-3xl'" class="font-bold">TinyHop</strong>
  </RouterLink>
</template>
