<script setup>
import { ArrowRight, Copy, Eye, Link2, LockKeyhole, Plus, ToggleRight } from '@lucide/vue'
import ManagementLayout from '../components/ManagementLayout.vue'
</script>

<template>
  <ManagementLayout>
    <section class="page-shell grid min-h-[670px] items-center gap-12 py-14 lg:grid-cols-[.9fr_1.1fr] lg:py-20">
      <div class="max-w-xl">
        <p class="mb-8 font-semibold text-emerald-800">簡單、可控的短網址管理</p>
        <h1 class="text-[clamp(2.5rem,4.3vw,4rem)] font-bold leading-[1.22] text-zinc-950">讓每一條長網址，<br>都更容易分享</h1>
        <p class="mt-8 text-lg leading-8 text-zinc-600">建立容易記住的短連結，隨時管理啟用狀態與密碼保護。</p>
        <div class="mt-10 flex flex-wrap items-center gap-5">
          <RouterLink to="/links/new" class="btn-primary min-w-56"><Plus :size="22" />建立短網址<ArrowRight :size="21" /></RouterLink>
          <RouterLink to="/links" class="inline-flex h-12 items-center gap-2 px-2 font-medium text-emerald-800 hover:text-emerald-950">查看我的短網址<ArrowRight :size="20" /></RouterLink>
        </div>
      </div>

      <div class="relative hidden min-h-[480px] lg:block" aria-hidden="true">
        <div class="absolute right-8 top-2 w-[78%] rounded-lg border border-zinc-200 bg-white p-7 shadow-lg shadow-zinc-200/60">
          <div class="mb-6 flex justify-between"><span class="text-sm text-zinc-600">長網址</span><span class="tracking-[.3em] text-zinc-300">•••</span></div>
          <p class="leading-7 text-zinc-700">https://www.example.com/launch-campaign/<br>utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=launch</p>
        </div>
        <div class="absolute bottom-7 right-0 w-[72%] rounded-lg border border-zinc-200 bg-white p-7 shadow-lg shadow-zinc-200/60">
          <span class="text-sm text-zinc-600">短網址</span>
          <div class="mt-5 flex items-center justify-between border-b border-zinc-200 pb-5"><strong class="text-3xl text-emerald-800">tinyhop.cc/launch</strong><span class="icon-button"><Copy :size="20" /></span></div>
          <div class="mt-5 flex gap-5 text-sm text-zinc-700"><span>● 啟用中</span><span class="flex items-center gap-1"><LockKeyhole :size="16" />密碼保護</span><span class="flex items-center gap-1"><Eye :size="16" />點擊數 1,288（示意）</span></div>
        </div>
        <div class="absolute bottom-36 left-[20%] flex h-20 w-20 items-center justify-center rounded-full border border-zinc-200 bg-white text-emerald-800 shadow-lg"><ArrowRight :size="42" /></div>
        <div class="absolute bottom-[180px] left-[27%] right-[10%] border-t-2 border-emerald-800" />
      </div>
    </section>

    <section class="border-t border-zinc-100 bg-white py-14">
      <div class="page-shell grid gap-10 md:grid-cols-3 md:divide-x md:divide-zinc-200">
        <div v-for="feature in [{ icon: Link2, title: '自訂短碼', text: '自訂專屬短碼，打造容易記住、值得信賴的品牌連結。' }, { icon: LockKeyhole, title: '密碼保護', text: '為重要連結加上密碼保護，只分享給對的人。' }, { icon: ToggleRight, title: '啟用控制', text: '隨時啟用或停用短連結，靈活掌控分享狀態。' }]" :key="feature.title" class="flex gap-5 md:px-10 first:pl-0">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-800"><component :is="feature.icon" :size="27" /></span>
          <div><h2 class="text-xl font-semibold">{{ feature.title }}</h2><p class="mt-3 leading-7 text-zinc-600">{{ feature.text }}</p></div>
        </div>
      </div>
    </section>
  </ManagementLayout>
</template>
