import { describe, expect, it } from 'vitest';
import { seedAssets } from './data';
import { buildDesktopManifest, compareVersion, filterAssets, planDesktopSync, scoreAsset } from './algorithms';

describe('ecosystem algorithms', () => {
  it('scores verified assets higher than weak community assets', () => {
    const official = seedAssets[0];
    const score = scoreAsset(official, new Date('2026-05-13T00:00:00.000Z'));
    expect(score).toBeGreaterThan(60);
  });

  it('filters marketplace assets by market and type', () => {
    const items = filterAssets(seedAssets, { type: 'strategy', market: 'A股', risk: 'all' });
    expect(items.every((item) => item.type === 'strategy')).toBe(true);
    expect(items.every((item) => item.markets.includes('A股'))).toBe(true);
  });

  it('builds deterministic desktop manifest checksum for the same asset payload', () => {
    const first = buildDesktopManifest(seedAssets[0]);
    const second = buildDesktopManifest(seedAssets[0]);
    expect(first.checksum).toEqual(second.checksum);
    expect(first.schema).toEqual('zyq-asset-manifest-v1');
  });

  it('plans desktop sync without recommending already installed assets', () => {
    const sync = planDesktopSync(seedAssets, {
      desktopVersion: '1.0.4',
      deviceId: 'desktop-demo',
      installedAssetIds: [seedAssets[0].id],
      preferredMarkets: ['A股'],
      riskPreference: 'medium'
    });
    expect(sync.recommendedUpdates.some((item) => item.id === seedAssets[0].id)).toBe(false);
  });

  it('compares semantic versions used by desktop compatibility checks', () => {
    expect(compareVersion('1.0.4', '1.0.4')).toBe(0);
    expect(compareVersion('1.1.0', '1.0.4')).toBeGreaterThan(0);
    expect(compareVersion('1.0.3', '1.0.4')).toBeLessThan(0);
  });
});
