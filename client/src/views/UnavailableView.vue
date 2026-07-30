<script setup>
import { ArrowRight, Globe2, RefreshCw, Unlink } from '@lucide/vue'
import { useRoute } from 'vue-router'
import PublicBrand from '../components/PublicBrand.vue'
const route = useRoute()
const currentHost = window.location.host
function reloadPage() { window.location.reload() }
</script>

<template>
  <main class="min-h-screen bg-[#fdfdfc] px-5 py-10 sm:py-14"><PublicBrand /><div class="mx-auto mt-16 w-full max-w-3xl sm:mt-20"><div class="mb-10 flex items-center gap-5" aria-hidden="true"><span class="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-zinc-300 bg-white px-4 py-3"><Globe2 :size="20" /><span class="truncate">{{ currentHost }}/{{ route.query.alias || 'link' }}</span></span><span class="h-px flex-1 border-t border-dashed border-zinc-300" /><span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-600"><Unlink :size="25" /></span></div><section class="rounded-lg border border-zinc-200 bg-white p-7 text-center shadow-lg shadow-zinc-200/50 sm:p-12"><span class="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-50 text-emerald-800"><Unlink :size="44" /></span><h1 class="mt-8 text-2xl font-bold sm:text-3xl">這個連結目前無法使用</h1><p class="mt-4 text-zinc-600">請向分享者確認連結，或稍後再試。</p><RouterLink to="/" class="btn-primary mx-auto mt-9 w-full max-w-xl">返回 TinyHop 首頁<ArrowRight :size="21" /></RouterLink><button class="mx-auto mt-6 flex items-center gap-2 text-zinc-600 hover:text-emerald-800" @click="reloadPage"><RefreshCw :size="20" />重新整理</button></section></div></main>
</template>
