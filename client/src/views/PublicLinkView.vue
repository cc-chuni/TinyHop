<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Eye, EyeOff, Globe2, LockKeyhole, ShieldCheck } from '@lucide/vue'
import PublicBrand from '../components/PublicBrand.vue'
import { apiRequest } from '../lib/api.js'
import { navigateToDestination } from '../lib/navigation.js'

const route = useRoute()
const router = useRouter()
const alias = computed(() => route.params.alias)
const state = ref(route.name === 'unlock' ? 'password' : route.name === 'redirecting' ? 'redirecting' : 'loading')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const destination = ref('')
const submitting = ref(false)
const currentHost = window.location.host

async function resolve() {
  state.value = 'loading'
  try {
    const data = await apiRequest(`/api/public/links/${encodeURIComponent(alias.value)}`)
    state.value = data.requiresPassword ? 'password' : 'loading'
  } catch { router.replace({ name: 'unavailable', query: { alias: alias.value } }) }
}

async function unlock() {
  error.value = ''
  if (password.value.length < 6) { error.value = '請輸入至少 6 個字元的密碼。'; return }
  submitting.value = true
  try {
    const data = await apiRequest(`/api/public/links/${encodeURIComponent(alias.value)}/unlock`, { method: 'POST', body: JSON.stringify({ password: password.value }) })
    destination.value = data.destinationUrl
    password.value = ''
    state.value = 'redirecting'
    setTimeout(() => navigateToDestination(destination.value), 900)
  } catch (requestError) {
    if (requestError.code === 'LINK_UNAVAILABLE') router.replace({ name: 'unavailable', query: { alias: alias.value } })
    else error.value = requestError.message
  } finally { submitting.value = false }
}

onMounted(() => {
  if (route.name === 'public-link') resolve()
})
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden px-5 py-10 sm:py-14">
    <div class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_90%_70%_at_50%_-10%,#fffbc6_0%,#fffcdd_28%,#fffef4_52%,#fefdef_72%,#ffffff_92%)]"></div>
    <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_15%,rgba(255,189,163,0.22),transparent_55%)]"></div>
    <PublicBrand />
    <div class="mx-auto mt-16 w-full max-w-4xl sm:mt-20">
      <div class="mb-8 flex items-center gap-3 sm:gap-6" aria-hidden="true"><span class="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-zinc-300 bg-white px-4 py-3 sm:max-w-64"><Globe2 :size="20" /><span class="truncate">{{ currentHost }}/{{ alias }}</span></span><span class="h-px flex-1 border-t border-dashed border-zinc-300" /><span class="h-3 w-3 shrink-0 rounded-full bg-[#e8a83c] ring-8 ring-[#fff6d8]" /><span class="hidden h-px flex-1 border-t border-dashed border-zinc-300 sm:block" /><span class="hidden h-3 w-3 rounded-full bg-zinc-300 sm:block" /></div>

      <section v-if="state === 'password'" class="mx-auto max-w-3xl rounded-lg border border-[#f5e6c8] bg-white p-6 text-center shadow-lg shadow-[#f5e6c8]/50 sm:p-12">
        <span class="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#fff6d8] text-[#b8863d] ring-1 ring-[#ffd9c2]"><LockKeyhole :size="36" /></span><h1 class="mt-7 text-2xl font-bold sm:text-3xl">這個連結受到密碼保護</h1><p class="mt-4 text-zinc-600">請輸入分享者提供的密碼，才能繼續前往目的地。</p>
        <form class="mx-auto mt-8 max-w-xl text-left" @submit.prevent="unlock"><label for="accessPassword" class="field-label">存取密碼</label><div class="relative"><input id="accessPassword" v-model="password" class="text-field pr-12" :type="showPassword ? 'text' : 'password'" autocomplete="off"><button type="button" class="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-zinc-500" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="21" /><Eye v-else :size="21" /></button></div><p v-if="error" class="field-error" role="alert">{{ error }}</p><button class="btn-primary mt-5 w-full" :disabled="submitting">{{ submitting ? '驗證中…' : '解鎖並繼續' }}<ArrowRight :size="21" /></button></form>
        <p class="mt-5 flex items-center justify-center gap-2 text-sm text-zinc-600"><ShieldCheck :size="19" />密碼僅用於驗證，不會儲存在瀏覽器中</p>
      </section>

      <section v-else class="py-16 text-center">
        <h1 class="text-3xl font-bold sm:text-4xl">正在帶你前往目的地</h1><p class="mt-4 text-lg text-zinc-600">正在確認連結，請稍候片刻…</p><div class="mx-auto mt-10 h-2 max-w-xl overflow-hidden rounded-full bg-zinc-200"><div class="h-full w-3/4 animate-pulse rounded-full bg-[#e8a83c]" /></div><p v-if="destination" class="mt-6 break-all text-zinc-600">目的地：<span class="text-[#8f6528]">{{ destination }}</span></p><button v-if="destination" class="mt-20 inline-flex items-center gap-2 font-semibold text-[#8f6528]" @click="navigateToDestination(destination)">繼續前往<ArrowRight :size="20" /></button>
      </section>
    </div>
  </main>
</template>
