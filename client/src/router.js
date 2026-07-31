import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import CreateLinkView from './views/CreateLinkView.vue'
import { isRouteLoading } from './lib/loading-state.js'

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/links', name: 'links', component: () => import('./views/LinksView.vue') },
  { path: '/links/new', name: 'create-link', component: CreateLinkView },
  { path: '/unlock/:alias', name: 'unlock', component: () => import('./views/PublicLinkView.vue') },
  { path: '/redirecting/:alias', name: 'redirecting', component: () => import('./views/PublicLinkView.vue') },
  { path: '/unavailable', name: 'unavailable', component: () => import('./views/UnavailableView.vue') },
  { path: '/:alias', name: 'public-link', component: () => import('./views/PublicLinkView.vue') },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach(() => { isRouteLoading.value = true })
router.afterEach(() => { isRouteLoading.value = false })
router.onError(() => { isRouteLoading.value = false })

export default router
