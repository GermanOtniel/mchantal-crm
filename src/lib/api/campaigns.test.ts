import { describe, it, expect } from 'vitest'
import {
  buildCampaignUrl,
  buildPlatformUrls,
  PLATFORM_ORIGIN_PARAM_KEY,
} from './campaigns'

describe('campaigns url helpers', () => {
  it('buildCampaignUrl sin params → URL base sin query', () => {
    expect(buildCampaignUrl('https://crm.test', 'demo', {})).toBe('https://crm.test/go/demo')
  })

  it('buildCampaignUrl quita slash final del baseUrl', () => {
    expect(buildCampaignUrl('https://crm.test/', 'demo', {})).toBe('https://crm.test/go/demo')
  })

  it('buildCampaignUrl con origin → /go/:slug?origin=valor', () => {
    expect(buildCampaignUrl('https://crm.test', 'demo', { origin: 'Facebook' })).toBe(
      'https://crm.test/go/demo?origin=Facebook',
    )
  })

  it('buildPlatformUrls devuelve una URL por plataforma con origin', () => {
    const urls = buildPlatformUrls('https://crm.test', 'demo', ['Facebook', 'Instagram'])
    expect(urls).toEqual([
      { platform: 'Facebook', url: 'https://crm.test/go/demo?origin=Facebook' },
      { platform: 'Instagram', url: 'https://crm.test/go/demo?origin=Instagram' },
    ])
  })

  it('buildPlatformUrls vacío → []', () => {
    expect(buildPlatformUrls('https://crm.test', 'demo', [])).toEqual([])
  })

  it('PLATFORM_ORIGIN_PARAM_KEY es "origin"', () => {
    expect(PLATFORM_ORIGIN_PARAM_KEY).toBe('origin')
  })
})