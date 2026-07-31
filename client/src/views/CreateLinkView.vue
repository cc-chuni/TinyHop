<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Eye, EyeOff, RefreshCw, TrendingUp } from '@lucide/vue'
import ManagementLayout from '../components/ManagementLayout.vue'
import { apiRequest } from '../lib/api.js'

const router = useRouter()
const form = reactive({ originalUrl: '', alias: '', password: '', note: '', isActive: true })
const passwordEnabled = ref(false)
const showPassword = ref(false)
const loadingMetadata = ref(false)
const submitting = ref(false)
const errors = reactive({})
const serverError = ref('')
const metadataMessage = ref('')

const utm = computed(() => {
  try {
    const params = new URL(form.originalUrl).searchParams
    const values = {
      source: params.get('utm_source'),
      medium: params.get('utm_medium'),
      campaign: params.get('utm_campaign'),
    }
    return Object.values(values).some(Boolean) ? values : null
  } catch { return null }
})

watch(() => form.alias, (value) => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9-]/g, '')
  if (value !== normalized) form.alias = normalized
})

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])
  try {
    const url = new URL(form.originalUrl.trim())
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error()
  } catch { errors.originalUrl = '請輸入完整的 HTTP 或 HTTPS 網址。' }
  if (form.alias && (!/^(?!-)(?!.*--)[a-z0-9-]{3,40}(?<!-)$/.test(form.alias))) {
    errors.alias = '請輸入 3–40 個小寫英文字母、數字或單一連字號。'
  }
  if (passwordEnabled.value && !/^[\x21-\x7e]{6,64}$/.test(form.password)) {
    errors.password = '請輸入 6–64 個不含空白的英文字母、數字或符號。'
  }
  if (form.note.length > 500) errors.note = '備註最多 500 個字元。'
  return Object.keys(errors).length === 0
}

function regenerateAlias() {
  form.alias = Math.random().toString(36).slice(2, 9)
}

async function fetchMetadata() {
  serverError.value = ''
  metadataMessage.value = ''
  if (!validate() || errors.originalUrl) return
  loadingMetadata.value = true
  try {
    const data = await apiRequest('/api/metadata', { method: 'POST', body: JSON.stringify({ originalUrl: form.originalUrl.trim() }) })
    form.note = [data.title, data.description].filter(Boolean).join(' — ').slice(0, 500)
    metadataMessage.value = form.note ? '已取得頁面資訊，你仍可修改備註。' : '此頁面沒有可讀取的標題或描述。'
  } catch (error) {
    metadataMessage.value = `${error.message} 你仍可手動輸入備註並建立短網址。`
  } finally { loadingMetadata.value = false }
}

async function submit() {
  serverError.value = ''
  if (!validate()) return
  submitting.value = true
  try {
    await apiRequest('/api/links', {
      method: 'POST',
      body: JSON.stringify({
        originalUrl: form.originalUrl.trim(),
        alias: form.alias || undefined,
        password: passwordEnabled.value ? form.password : undefined,
        note: form.note.trim() || undefined,
        isActive: form.isActive,
      }),
    })
    router.push({ name: 'links', query: { created: '1' } })
  } catch (error) {
    Object.assign(errors, error.fields)
    serverError.value = error.message
  } finally { submitting.value = false }
}
</script>

<template>
  <ManagementLayout>
    <div class="relative isolate overflow-hidden">
      <div class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_70%_55%_at_88%_0%,rgba(255,251,198,0.32),transparent_60%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_8%_100%,rgba(255,189,163,0.18),transparent_55%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_92%_0%,rgba(255,189,163,0.18),transparent_55%)]"></div>
      <div class="page-shell relative py-7 sm:py-9">
      <nav class="mb-5 flex gap-3 text-sm text-zinc-500" aria-label="麵包屑"><RouterLink to="/links" class="hover:text-[#8f6528]">我的短網址</RouterLink><span>/</span><span aria-current="page">新增短網址</span></nav>
      <h1 class="text-3xl font-bold sm:text-4xl">新增短網址</h1>
      <p class="mt-2 text-zinc-600">建立一組新的短連結</p>

      <form class="mt-6 rounded-lg border border-[#f5e6c8] bg-white p-5 sm:p-7" novalidate @submit.prevent="submit">
        <div>
          <label for="originalUrl" class="field-label">原始網址 <span class="text-red-600">*</span></label>
          <input id="originalUrl" v-model="form.originalUrl" class="text-field" type="url" placeholder="https://www.example.com/page" maxlength="4096" :aria-invalid="Boolean(errors.originalUrl)">
          <p v-if="errors.originalUrl" class="field-error">{{ errors.originalUrl }}</p>
        </div>

        <section v-if="utm" class="mt-4 rounded-md border border-[#f2dca8] bg-[#fffdf7] p-4" aria-live="polite">
          <h2 class="flex items-center gap-2 font-semibold text-[#8f6528]"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fff6d8] ring-1 ring-[#ffd9c2]"><TrendingUp :size="16" /></span>已辨識 Google Analytics 活動參數</h2>
          <dl class="mt-4 grid gap-4 sm:grid-cols-3 sm:divide-x sm:divide-zinc-200">
            <div class="sm:px-4 first:pl-0"><dt class="text-sm text-zinc-600">來源</dt><dd class="mt-1 font-medium text-[#8f6528]">{{ utm.source || '未設定' }}</dd></div>
            <div class="sm:px-4"><dt class="text-sm text-zinc-600">媒介</dt><dd class="mt-1 font-medium text-[#8f6528]">{{ utm.medium || '未設定' }}</dd></div>
            <div class="sm:px-4"><dt class="text-sm text-zinc-600">活動名稱</dt><dd class="mt-1 font-medium text-[#8f6528]">{{ utm.campaign || '未設定' }}</dd></div>
          </dl>
        </section>

        <div class="mt-5">
          <label for="alias" class="field-label">短網址代碼</label>
          <div class="flex gap-2"><div class="flex min-w-0 flex-1"><span class="inline-flex h-12 items-center rounded-l-md border border-r-0 border-zinc-300 bg-zinc-50 px-3 text-zinc-600">tinyhop/</span><input id="alias" v-model="form.alias" class="text-field min-w-0 rounded-l-none" placeholder="自訂代碼（選填）" maxlength="40"></div><button type="button" class="icon-button" title="產生代碼" aria-label="產生短網址代碼" @click="regenerateAlias"><RefreshCw :size="20" /></button></div>
          <p class="field-help">只能輸入小寫英文字母、數字與單一連字號</p><p v-if="errors.alias" class="field-error">{{ errors.alias }}</p>
        </div>

        <div class="mt-5">
          <label class="flex items-center gap-3 font-semibold"><button type="button" role="switch" :aria-checked="passwordEnabled" class="relative h-6 w-11 rounded-full transition" :class="passwordEnabled ? 'bg-[#e8a83c]' : 'bg-zinc-300'" @click="passwordEnabled = !passwordEnabled"><span class="absolute top-1 h-4 w-4 rounded-full bg-white transition" :class="passwordEnabled ? 'left-6' : 'left-1'" /></button>密碼保護</label>
          <div class="relative mt-3"><input v-model="form.password" :disabled="!passwordEnabled" class="text-field pr-12" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="設定存取密碼"><button type="button" class="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-zinc-500" :disabled="!passwordEnabled" :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'" @click="showPassword = !showPassword"><EyeOff v-if="showPassword" :size="20" /><Eye v-else :size="20" /></button></div>
          <p class="field-help">6–64 個不含空白的英文字母、數字或符號</p><p v-if="errors.password" class="field-error">{{ errors.password }}</p>
        </div>

        <div class="mt-5">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2"><label for="note" class="font-semibold">備註說明</label><button type="button" class="btn-secondary h-10 px-4 text-sm" :disabled="loadingMetadata" @click="fetchMetadata"><Download :size="18" />{{ loadingMetadata ? '取得中…' : '取得頁面資訊' }}</button></div>
          <textarea id="note" v-model="form.note" class="min-h-28 w-full resize-y rounded-md border border-zinc-300 p-4 focus:border-[#e8a83c] focus:outline-none focus:ring-2 focus:ring-[#e8a83c]/15" maxlength="500" placeholder="輸入備註，或從原始頁面取得標題與描述" />
          <div class="mt-2 flex justify-between gap-4"><p class="text-sm text-zinc-600" aria-live="polite">{{ metadataMessage }}</p><span class="shrink-0 text-sm text-zinc-400">{{ form.note.length }}/500</span></div><p v-if="errors.note" class="field-error">{{ errors.note }}</p>
        </div>

        <label class="mt-5 flex items-center gap-3"><input v-model="form.isActive" type="checkbox" class="h-5 w-5 accent-[#e8a83c]">建立後立即啟用</label>
        <p v-if="serverError" class="mt-5 rounded-md bg-red-50 p-3 text-sm font-medium text-red-800" role="alert">{{ serverError }}</p>
        <div class="mt-6 flex flex-col-reverse gap-3 border-t border-zinc-200 pt-5 sm:flex-row sm:justify-end"><RouterLink to="/links" class="btn-secondary">取消</RouterLink><button class="btn-primary" type="submit" :disabled="submitting">{{ submitting ? '建立中…' : '建立短網址' }}</button></div>
      </form>
      </div>
    </div>
  </ManagementLayout>
</template>
