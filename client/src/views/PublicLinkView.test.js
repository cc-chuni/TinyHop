import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PublicLinkView from './PublicLinkView.vue'
import { apiRequest } from '../lib/api.js'
import { navigateToDestination } from '../lib/navigation.js'

const replace = vi.fn()
vi.mock('vue-router', () => ({ useRoute: () => ({ name: 'public-link', params: { alias: 'launch' } }), useRouter: () => ({ replace }) }))
vi.mock('../lib/api.js', () => ({ apiRequest: vi.fn() }))
vi.mock('../lib/navigation.js', () => ({ navigateToDestination: vi.fn() }))
const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

describe('PublicLinkView', () => {
  beforeEach(() => { vi.clearAllMocks(); vi.useFakeTimers() })

  it('keeps the alias URL, verifies the password, then navigates to the destination', async () => {
    apiRequest.mockResolvedValueOnce({ alias: 'launch', requiresPassword: true })
    const wrapper = mount(PublicLinkView, { global })
    await flushPromises()
    expect(wrapper.text()).toContain('這個連結受到密碼保護')

    apiRequest.mockResolvedValueOnce({ destinationUrl: 'https://example.com/target' })
    await wrapper.get('#accessPassword').setValue('secret123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('正在帶你前往目的地')

    vi.advanceTimersByTime(900)
    expect(navigateToDestination).toHaveBeenCalledWith('https://example.com/target')
  })
})
