<script setup>
import { ArrowRight, Globe2, RefreshCw, Unlink } from '@lucide/vue'
import { useRoute } from 'vue-router'
import PublicBrand from '../components/PublicBrand.vue'
const route = useRoute()
const currentHost = window.location.host
function reloadPage() { window.location.reload() }
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden px-5 py-10 sm:py-14">
    <div class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_90%_70%_at_50%_-10%,#fffbc6_0%,#fffcdd_28%,#fffef4_52%,#fefdef_72%,#ffffff_92%)]"></div>
    <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_15%,rgba(255,189,163,0.22),transparent_55%)]"></div>
    <PublicBrand /><div class="mx-auto mt-16 w-full max-w-3xl sm:mt-20"><div class="mb-10 flex items-center gap-5" aria-hidden="true"><span class="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-zinc-300 bg-white px-4 py-3"><Globe2 :size="20" /><span class="truncate">{{ currentHost }}/{{ route.query.alias || 'link' }}</span></span><span class="h-px flex-1 border-t border-dashed border-zinc-300" /><span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-600"><Unlink :size="25" /></span></div><section class="rounded-lg border border-[#f5e6c8] bg-white p-7 text-center shadow-lg shadow-[#f5e6c8]/50 sm:p-12"><span class="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#fff6d8] text-[#b8863d] ring-1 ring-[#ffd9c2]"><Unlink :size="44" /></span><h1 class="mt-8 text-2xl font-bold sm:text-3xl">這個連結目前無法使用</h1><p class="mt-4 text-zinc-600">請向分享者確認連結，或稍後再試。</p><RouterLink to="/" class="btn-primary mx-auto mt-9 w-full max-w-xl">返回 TinyHop 首頁<ArrowRight :size="21" /></RouterLink><button class="mx-auto mt-6 flex items-center gap-2 text-zinc-600 hover:text-[#8f6528]" @click="reloadPage"><RefreshCw :size="20" />重新整理</button></section></div></main>
</template>
