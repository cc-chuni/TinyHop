<template>
  <div class="fixed inset-0 z-50 flex flex-col items-center justify-center gap-12 bg-[#fdfdfc]" role="status" aria-live="polite">
    <div class="spinner">
      <div v-for="n in 5" :key="n" />
    </div>
    <p class="animate-pulse text-base font-medium text-zinc-600">Loading...</p>
    <span class="sr-only">頁面載入中</span>
  </div>
</template>

<style scoped>
/* Mirrored in cloudflare-proxy/worker.js's LOADING_HTML — keep both in sync:
   background #fdfdfc | spinner dot #e8a83c | orbit duration 2s */
.spinner {
  position: relative;
  width: 96px;
  height: 16px;
  transform: scale(1.44);
}

.spinner div {
  position: absolute;
  width: 16px;
  height: 16px;
  background-color: #e8a83c;
  border-radius: 50%;
  animation: spinner-orbit 2s infinite linear;
}

.spinner div:nth-child(1) {
  left: 0px;
  animation-delay: 0.15s;
  background-color: rgba(232, 168, 60, 0.9);
}

.spinner div:nth-child(2) {
  left: 20px;
  animation-delay: 0.3s;
  background-color: rgba(232, 168, 60, 0.8);
}

.spinner div:nth-child(3) {
  left: 40px;
  animation-delay: 0.45s;
  background-color: rgba(232, 168, 60, 0.7);
}

.spinner div:nth-child(4) {
  left: 60px;
  animation-delay: 0.6s;
  background-color: rgba(232, 168, 60, 0.6);
}

.spinner div:nth-child(5) {
  left: 80px;
  animation-delay: 0.75s;
  background-color: rgba(232, 168, 60, 0.5);
}

@keyframes spinner-orbit {
  0% {
    transform: rotate(0deg) translateX(-100%);
  }

  100% {
    transform: rotate(360deg) translateX(-100%);
  }
}
</style>
