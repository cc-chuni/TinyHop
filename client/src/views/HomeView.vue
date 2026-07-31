<script setup>
import { ArrowRight, Link2, LockKeyhole, Plus, ToggleRight } from '@lucide/vue'
import HomeHeroVisual from '../components/HomeHeroVisual.vue'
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
          <RouterLink to="/links/new" class="btn-primary h-14 min-w-64 px-8 text-lg"><Plus :size="24" />建立短網址<ArrowRight :size="22" /></RouterLink>
          <RouterLink to="/links" class="inline-flex h-12 items-center gap-2 px-2 font-medium text-emerald-800 hover:text-emerald-950">查看我的短網址<ArrowRight :size="20" /></RouterLink>
        </div>
      </div>

      <div class="hidden lg:block">
        <HomeHeroVisual />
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
