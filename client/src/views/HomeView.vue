<script setup>
import { ArrowRight, Link2, LockKeyhole, Plus, ToggleRight } from '@lucide/vue'
import HomeHeroVisual from '../components/HomeHeroVisual.vue'
import ManagementLayout from '../components/ManagementLayout.vue'
</script>

<template>
  <ManagementLayout>
    <section class="relative isolate overflow-hidden py-14 lg:py-20">
      <div class="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_95%_85%_at_50%_-5%,#fffbc6_0%,#fffcdd_28%,#fffef4_52%,#fefdef_72%,#ffffff_92%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_70%_28%,rgba(255,189,163,0.28),transparent_55%)]"></div>
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_88%,rgba(255,178,150,0.22),transparent_50%)]"></div>
      <div class="page-shell relative grid min-h-[640px] items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
        <div class="max-w-xl">
          <p class="mb-8 font-semibold text-[#b8863d]">簡單、可控的短網址管理</p>
          <h1 class="text-[clamp(2.5rem,4.3vw,4rem)] font-bold leading-[1.22] text-zinc-950">讓每一條長網址，<br>都更容易分享</h1>
          <p class="mt-8 text-lg leading-8 text-zinc-600">建立容易記住的短連結，隨時管理啟用狀態與密碼保護。</p>
          <div class="mt-10 flex flex-wrap items-center gap-5">
            <RouterLink to="/links/new" class="inline-flex h-14 min-w-64 items-center justify-center gap-2 rounded-md bg-[#e8a83c] px-8 text-lg font-medium text-[#5c3a12] transition hover:bg-[#d89a2c]"><Plus :size="24" />建立短網址<ArrowRight :size="22" /></RouterLink>
            <RouterLink to="/links" class="inline-flex h-12 items-center gap-2 px-2 font-medium text-[#b8863d] hover:text-[#8f6528]">查看我的短網址<ArrowRight :size="20" /></RouterLink>
          </div>
        </div>

        <div class="hidden lg:block">
          <HomeHeroVisual />
        </div>
      </div>
    </section>

    <section class="bg-white py-16">
      <div class="page-shell grid gap-6 md:grid-cols-3">
        <div v-for="feature in [{ icon: Link2, title: '自訂短碼', text: '自訂專屬短碼，打造容易記住、值得信賴的品牌連結。' }, { icon: LockKeyhole, title: '密碼保護', text: '為重要連結加上密碼保護，只分享給對的人。' }, { icon: ToggleRight, title: '啟用控制', text: '隨時啟用或停用短連結，靈活掌控分享狀態。' }]" :key="feature.title" class="flex gap-5 rounded-2xl border border-[#fff1d6] bg-[#fffdf7] p-6 shadow-[0_10px_28px_-18px_rgba(184,134,61,0.55)]">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#fff6d8] text-[#b8863d] ring-1 ring-[#ffd9c2]"><component :is="feature.icon" :size="27" /></span>
          <div><h2 class="text-xl font-semibold">{{ feature.title }}</h2><p class="mt-3 leading-7 text-zinc-600">{{ feature.text }}</p></div>
        </div>
      </div>
    </section>
  </ManagementLayout>
</template>
