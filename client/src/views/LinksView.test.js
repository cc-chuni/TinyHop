import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LinksView from './LinksView.vue'
import { apiRequest } from '../lib/api.js'

vi.mock('../lib/api.js', () => ({ apiRequest: vi.fn() }))
const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }
const item = { id: 'link-1', alias: 'launch', originalUrl: 'https://example.com', note: '活動', isActive: true, isPasswordProtected: false, clickCount: 0 }

describe('LinksView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiRequest.mockResolvedValue({ items: [item], page: 1, pageSize: 20, totalItems: 1, totalPages: 1 })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } })
  })

  it('loads owned links and toggles status through the owner-scoped API', async () => {
    const wrapper = mount(LinksView, { global })
    await flushPromises()
    expect(wrapper.text()).toContain('launch')
    expect(wrapper.text()).toContain('活動')

    apiRequest.mockResolvedValueOnce({ ...item, isActive: false })
    await wrapper.get('button[role="switch"]').trigger('click')
    await flushPromises()
    expect(apiRequest).toHaveBeenCalledWith('/api/links/link-1/status', expect.objectContaining({ method: 'PATCH' }))
    expect(wrapper.text()).toContain('停用')
  })
})
