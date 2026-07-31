<script setup>
import { ArrowRight, Copy, Eye, LockKeyhole } from '@lucide/vue'
</script>

<template>
  <div class="relative mx-auto aspect-[720/520] w-full max-w-[760px]" aria-hidden="true">
    <div class="absolute left-[7%] top-[3%] z-20 w-[80%] rounded-lg border border-zinc-200 bg-white px-7 py-6 shadow-[0_12px_30px_rgba(24,39,33,0.09)]">
      <div class="mb-6 flex items-center justify-between">
        <span class="text-sm text-zinc-600">長網址</span>
        <span class="flex gap-1.5" aria-hidden="true">
          <span v-for="dot in 3" :key="dot" class="h-2 w-2 rounded-full bg-zinc-300" />
        </span>
      </div>
      <p class="text-[15px] leading-7 text-zinc-700">
        https://www.example.com/launch-campaign/<br>
        utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=launch
      </p>
    </div>

    <svg
      class="absolute inset-0 z-30 h-full w-full overflow-visible"
      viewBox="0 0 720 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M620 170H650C682 170 700 188 700 220V270C700 293 688 305 662 305H143C118 305 105 319 105 344V420H170"
        stroke="#176B4B"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <path d="M165 305Q215 225 265 305" stroke="#176B4B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 8" />
      <path d="M265 305Q315 211 365 305" stroke="#176B4B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 8" />
      <path d="M365 305Q415 198 465 305" stroke="#176B4B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 8" />
      <path d="M465 305Q515 190 565 305" stroke="#176B4B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 8" />
      <path d="M565 305Q615 183 665 305" stroke="#176B4B" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 8" />

      <circle v-for="x in [165, 265, 365, 465, 565, 665]" :key="x" :cx="x" cy="305" r="8" fill="#FDFDFC" stroke="#176B4B" stroke-width="2.5" />
      <circle cx="620" cy="170" r="10" fill="#176B4B" />
      <circle cx="170" cy="420" r="9" fill="#176B4B" />
    </svg>

    <div class="absolute bottom-[1%] left-[23.6%] z-20 w-[72.5%] rounded-lg border border-zinc-200 bg-white px-7 py-6 shadow-[0_12px_30px_rgba(24,39,33,0.1)]">
      <span class="text-sm text-zinc-600">短網址</span>
      <div class="mt-5 flex items-center justify-between gap-4 border-b border-zinc-200 pb-5">
        <strong class="min-w-0 text-[28px] font-semibold leading-none text-emerald-800">tinyhop.onrender.com</strong>
        <span class="icon-button h-10 w-10" aria-hidden="true"><Copy :size="19" /></span>
      </div>
      <div class="mt-5 flex items-center gap-4 whitespace-nowrap text-[13px] text-zinc-700">
        <span class="flex items-center gap-2"><span class="h-2.5 w-2.5 rounded-full bg-emerald-700" />啟用中</span>
        <span class="h-5 w-px bg-zinc-200" />
        <span class="flex items-center gap-1.5"><LockKeyhole :size="16" />密碼保護</span>
        <span class="h-5 w-px bg-zinc-200" />
        <span class="flex items-center gap-1.5"><Eye :size="16" />點擊數 1,288（示意）</span>
      </div>
    </div>

    <div class="absolute left-[8.6%] top-[72.5%] z-40 flex aspect-square w-[12%] items-center justify-center rounded-full border border-zinc-200 bg-white text-emerald-800 shadow-[0_9px_22px_rgba(24,39,33,0.14)]">
      <ArrowRight class="h-[48%] w-[48%]" :stroke-width="2.2" />
    </div>
  </div>
</template>
