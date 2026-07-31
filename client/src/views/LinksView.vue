<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, ExternalLink, Lock, Plus, Search, Trash2, X } from '@lucide/vue'
import ManagementLayout from '../components/ManagementLayout.vue'
import { apiRequest } from '../lib/api.js'

const state = reactive({ items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 0 })
const search = ref('')
const status = ref('all')
const loading = ref(true)
const error = ref('')
const copiedId = ref('')
const deleting = ref(null)
const mutatingId = ref('')
let debounceTimer

const pages = computed(() => {
  const total = state.totalPages
  if (total <= 1) return []
  const start = Math.max(1, Math.min(state.page - 1, total - 2))
  return Array.from({ length: Math.min(3, total) }, (_, index) => start + index)
})

function shortUrl(alias) { return `${window.location.origin}/${alias}` }

async function loadLinks(page = state.page) {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams({ page: String(page), pageSize: String(state.pageSize), status: status.value })
    if (search.value.trim()) params.set('search', search.value.trim())
    Object.assign(state, await apiRequest(`/api/links?${params}`))
  } catch (requestError) { error.value = requestError.message } finally { loading.value = false }
}

watch(search, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => loadLinks(1), 350)
})
watch(status, () => loadLinks(1))
onBeforeUnmount(() => clearTimeout(debounceTimer))
onMounted(() => loadLinks(1))

async function copyLink(link) {
  await navigator.clipboard.writeText(shortUrl(link.alias))
  copiedId.value = link.id
  setTimeout(() => { if (copiedId.value === link.id) copiedId.value = '' }, 1800)
}

async function toggleStatus(link) {
  mutatingId.value = link.id
  error.value = ''
  try {
    const updated = await apiRequest(`/api/links/${link.id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive: !link.isActive }) })
    Object.assign(link, updated)
    state.page = 1
  } catch (requestError) { error.value = requestError.message } finally { mutatingId.value = '' }
}

async function confirmDelete() {
  if (!deleting.value) return
  mutatingId.value = deleting.value.id
  try {
    await apiRequest(`/api/links/${deleting.value.id}`, { method: 'DELETE' })
    deleting.value = null
    await loadLinks(state.items.length === 1 && state.page > 1 ? state.page - 1 : state.page)
  } catch (requestError) { error.value = requestError.message } finally { mutatingId.value = '' }
}
</script>

<template>
  <ManagementLayout>
    <div class="relative isolate overflow-hidden">
      <div class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_70%_55%_at_88%_0%,rgba(255,251,198,0.32),transparent_60%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_8%_100%,rgba(255,189,163,0.18),transparent_55%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_92%_0%,rgba(255,189,163,0.18),transparent_55%)]"></div>
      <div class="page-shell relative py-8 sm:py-10">
      <nav class="mb-5 flex gap-3 text-sm text-zinc-500" aria-label="麵包屑"><RouterLink to="/" class="hover:text-[#8f6528]">首頁</RouterLink><span>/</span><span aria-current="page">我的短網址</span></nav>
      <div class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><h1 class="text-3xl font-bold sm:text-4xl">我的短網址</h1><p class="mt-3 text-zinc-600">管理你建立的短連結與分享狀態</p></div><RouterLink to="/links/new" class="btn-primary"><Plus :size="21" />建立短網址</RouterLink></div>

      <div class="mt-8 flex flex-col gap-3 sm:flex-row">
        <label class="relative block w-full max-w-lg"><span class="sr-only">搜尋短網址</span><Search class="absolute left-4 top-3.5 text-zinc-500" :size="21" /><input v-model="search" class="text-field pl-12" placeholder="搜尋短網址、原始網址或備註"></label>
        <label class="relative block"><span class="sr-only">篩選狀態</span><select v-model="status" class="text-field min-w-52 appearance-none pr-10"><option value="all">全部狀態</option><option value="active">啟用</option><option value="inactive">停用</option></select><ChevronDown class="pointer-events-none absolute right-4 top-3.5 text-zinc-500" :size="21" /></label>
      </div>

      <p v-if="error" class="mt-5 rounded-md bg-red-50 p-3 text-red-800" role="alert">{{ error }} <button class="ml-2 underline" @click="loadLinks()">重試</button></p>

      <div class="relative mt-6 min-h-[330px]">
        <div v-if="loading" class="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/80" aria-live="polite"><span class="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-[#e8a83c]" /><span class="sr-only">載入中</span></div>
        <div v-if="!loading && !state.items.length" class="flex min-h-[330px] flex-col items-center justify-center rounded-lg border border-dashed border-[#f0d9a8] bg-white px-5 text-center"><h2 class="text-xl font-semibold">目前沒有符合條件的短網址</h2><p class="mt-2 text-zinc-600">建立第一組短網址，或調整搜尋與篩選條件。</p><RouterLink to="/links/new" class="btn-primary mt-6"><Plus :size="20" />建立短網址</RouterLink></div>

        <div v-else class="hidden overflow-hidden rounded-lg border border-[#f5e6c8] bg-white lg:block">
          <table class="w-full table-fixed text-left"><thead><tr class="h-20 border-b border-zinc-200 text-sm"><th class="w-[18%] px-7">短網址</th><th class="w-[28%] px-5">原始網址</th><th class="w-[15%] px-5">備註</th><th class="w-[11%] pl-5 pr-14 text-right">點擊數</th><th class="w-[12%] px-5">狀態</th><th class="w-[16%] px-5">操作</th></tr></thead>
            <tbody><tr v-for="link in state.items" :key="link.id" class="h-32 border-b border-zinc-200 last:border-0"><td class="px-7"><a :href="shortUrl(link.alias)" target="_blank" class="break-all font-semibold text-[#8f6528] hover:underline">{{ shortUrl(link.alias).replace(/^https?:\/\//, '') }}</a><span v-if="link.isPasswordProtected" class="ml-2 inline-flex align-middle text-[#8f6528]" role="img" aria-label="密碼保護" title="密碼保護"><Lock :size="17" aria-hidden="true" /></span></td><td class="px-5"><p class="line-clamp-3 break-all leading-6 text-zinc-600">{{ link.originalUrl }}</p></td><td class="px-5 text-zinc-700">{{ link.note || '—' }}</td><td class="pl-5 pr-14 text-right text-zinc-700">{{ link.clickCount.toLocaleString() }}</td><td class="px-5"><button role="switch" :aria-checked="link.isActive" :disabled="mutatingId === link.id" class="flex items-center gap-3" @click="toggleStatus(link)"><span class="relative h-6 w-11 rounded-full" :class="link.isActive ? 'bg-[#e8a83c]' : 'bg-zinc-300'"><span class="absolute top-1 h-4 w-4 rounded-full bg-white transition" :class="link.isActive ? 'left-6' : 'left-1'" /></span><span>{{ link.isActive ? '啟用' : '停用' }}</span></button></td><td class="px-5"><div class="flex gap-3"><button class="icon-button" :title="copiedId === link.id ? '已複製' : '複製'" @click="copyLink(link)"><Check v-if="copiedId === link.id" :size="19" /><Copy v-else :size="19" /></button><a class="icon-button" :href="shortUrl(link.alias)" target="_blank" title="開啟"><ExternalLink :size="19" /></a><button class="icon-button hover:border-red-600 hover:text-red-700" title="刪除" @click="deleting = link"><Trash2 :size="19" /></button></div></td></tr></tbody>
          </table>
        </div>

        <div v-if="state.items.length" class="grid gap-4 lg:hidden"><article v-for="link in state.items" :key="link.id" class="rounded-lg border border-[#f5e6c8] bg-white p-5"><div class="flex items-start gap-2"><a :href="shortUrl(link.alias)" target="_blank" class="min-w-0 break-all text-lg font-semibold text-[#8f6528]">{{ shortUrl(link.alias).replace(/^https?:\/\//, '') }}</a><span v-if="link.isPasswordProtected" class="mt-1 shrink-0 text-[#8f6528]" role="img" aria-label="密碼保護" title="密碼保護"><Lock :size="18" aria-hidden="true" /></span></div><p class="mt-4 break-all text-sm leading-6 text-zinc-600">{{ link.originalUrl }}</p><p v-if="link.note" class="mt-3 text-sm text-zinc-700">{{ link.note }}</p><p class="mt-3 text-sm text-zinc-500">點擊數 {{ link.clickCount.toLocaleString() }}</p><div class="mt-5 flex items-center justify-between border-t border-zinc-200 pt-4"><button role="switch" :aria-checked="link.isActive" class="flex items-center gap-2" @click="toggleStatus(link)"><span class="relative h-6 w-11 rounded-full" :class="link.isActive ? 'bg-[#e8a83c]' : 'bg-zinc-300'"><span class="absolute top-1 h-4 w-4 rounded-full bg-white" :class="link.isActive ? 'left-6' : 'left-1'" /></span>{{ link.isActive ? '啟用' : '停用' }}</button><div class="flex gap-2"><button class="icon-button" aria-label="複製" @click="copyLink(link)"><Copy :size="18" /></button><a class="icon-button" :href="shortUrl(link.alias)" target="_blank" aria-label="開啟"><ExternalLink :size="18" /></a><button class="icon-button" aria-label="刪除" @click="deleting = link"><Trash2 :size="18" /></button></div></div></article></div>
      </div>

      <div v-if="state.totalItems" class="mt-7 flex flex-col items-center justify-between gap-4 sm:flex-row"><p class="text-zinc-600">共 {{ state.totalItems }} 組短網址</p><nav v-if="state.totalPages > 1" class="flex items-center gap-2" aria-label="分頁"><button class="icon-button" :disabled="state.page === 1 || loading" aria-label="上一頁" @click="loadLinks(state.page - 1)"><ChevronLeft :size="20" /></button><button v-for="pageNumber in pages" :key="pageNumber" class="h-11 min-w-11 rounded-md border px-3" :class="pageNumber === state.page ? 'border-[#e8a83c] bg-[#e8a83c] text-[#5c3a12]' : 'border-zinc-300 bg-white'" :aria-current="pageNumber === state.page ? 'page' : undefined" @click="loadLinks(pageNumber)">{{ pageNumber }}</button><button class="icon-button" :disabled="state.page === state.totalPages || loading" aria-label="下一頁" @click="loadLinks(state.page + 1)"><ChevronRight :size="20" /></button></nav></div>
      </div>
    </div>

    <div v-if="deleting" class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-5" @click.self="deleting = null"><section class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="delete-title"><div class="flex justify-between gap-4"><h2 id="delete-title" class="text-xl font-semibold">刪除這組短網址？</h2><button class="text-zinc-500" aria-label="關閉" @click="deleting = null"><X :size="22" /></button></div><p class="mt-4 leading-7 text-zinc-600">刪除後無法復原，代碼 <strong class="text-zinc-900">{{ deleting.alias }}</strong> 也不會開放重新使用。</p><div class="mt-6 flex justify-end gap-3"><button class="btn-secondary" @click="deleting = null">取消</button><button class="inline-flex h-12 items-center justify-center rounded-md bg-red-700 px-5 font-medium text-white hover:bg-red-800" :disabled="mutatingId === deleting.id" @click="confirmDelete">確認刪除</button></div></section></div>
  </ManagementLayout>
</template>
