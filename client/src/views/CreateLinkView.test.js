import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CreateLinkView from './CreateLinkView.vue'
import { apiRequest } from '../lib/api.js'

const push = vi.fn()
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))
vi.mock('../lib/api.js', () => ({ apiRequest: vi.fn() }))

const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

describe('CreateLinkView', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('previews UTM values and normalizes a custom alias', async () => {
    const wrapper = mount(CreateLinkView, { global })
    await wrapper.get('#originalUrl').setValue('https://example.com/?utm_source=newsletter&utm_medium=email&utm_campaign=summer')
    await wrapper.get('#alias').setValue('Summer_Sale')

    expect(wrapper.text()).toContain('已辨識 Google Analytics 活動參數')
    expect(wrapper.text()).toContain('newsletter')
    expect(wrapper.text()).toContain('email')
    expect(wrapper.text()).toContain('summer')
    expect(wrapper.get('#alias').element.value).toBe('summersale')
  })

  it('submits the normalized form and returns to the list', async () => {
    apiRequest.mockResolvedValue({ id: 'link-1' })
    const wrapper = mount(CreateLinkView, { global })
    await wrapper.get('#originalUrl').setValue('https://example.com/path?utm_source=test')
    await wrapper.get('#alias').setValue('launch')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(apiRequest).toHaveBeenCalledWith('/api/links', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(apiRequest.mock.calls[0][1].body)).toMatchObject({ alias: 'launch', isActive: true })
    expect(push).toHaveBeenCalledWith({ name: 'links', query: { created: '1' } })
  })
})
