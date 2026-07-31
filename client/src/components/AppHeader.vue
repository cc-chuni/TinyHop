<script setup>
import { Menu, X } from '@lucide/vue'
import { ref } from 'vue'
import AppLogo from './AppLogo.vue'

const open = ref(false)
const links = [
  { to: '/', label: '首頁' },
  { to: '/links', label: '我的短網址' },
]
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-white/70 bg-white/80 shadow-[0_10px_30px_-12px_rgba(184,134,61,0.45)] backdrop-blur-xl backdrop-saturate-150">
    <div class="page-shell flex h-20 items-center justify-between sm:h-24">
      <AppLogo />
      <button class="icon-button md:hidden" type="button" :aria-expanded="open" aria-label="開啟導覽" @click="open = !open">
        <X v-if="open" :size="22" />
        <Menu v-else :size="22" />
      </button>
      <nav class="hidden h-full items-center gap-10 md:flex" aria-label="主要導覽">
        <RouterLink v-for="item in links" :key="item.to" :to="item.to" class="flex h-full items-center border-b-[3px] border-transparent px-2 text-base font-medium hover:text-[#b8863d]" active-class="!border-[#b8863d] text-[#8f6528]" exact-active-class="!border-[#b8863d] text-[#8f6528]">
          {{ item.label }}
        </RouterLink>
        <RouterLink to="/links/new" class="flex h-full items-center border-b-[3px] border-transparent px-2 text-base font-medium hover:text-[#b8863d]" active-class="!border-[#b8863d] text-[#8f6528]" exact-active-class="!border-[#b8863d] text-[#8f6528]">建立短網址</RouterLink>
      </nav>
    </div>
    <nav v-if="open" class="border-t border-white/70 bg-white/90 px-5 py-4 backdrop-blur-xl md:hidden" aria-label="行動版導覽">
      <RouterLink v-for="item in links" :key="item.to" :to="item.to" class="block py-3 font-medium" @click="open = false">{{ item.label }}</RouterLink>
      <RouterLink to="/links/new" class="block py-3 font-medium" @click="open = false">建立短網址</RouterLink>
    </nav>
  </header>
</template>
