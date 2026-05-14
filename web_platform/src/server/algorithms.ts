import { createHash } from 'node:crypto';
import type {
  DesktopHandshake,
  DesktopManifest,
  EcosystemAsset,
  RecommendationProfile,
  RiskLevel
} from '../shared/types';

const riskPenalty: Record<RiskLevel, number> = {
  low: 0,
  medium: 6,
  high: 15,
  experimental: 26
};

const riskOrder: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
  experimental: 4
};

export function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

export function scoreAsset(asset: EcosystemAsset, now = new Date()): number {
  const { metrics } = asset;
  const performance =
    metrics.annualReturn * 72 +
    metrics.sharpe * 13 +
    metrics.winRate * 16 +
    metrics.profitFactor * 7 -
    metrics.maxDrawdown * 55;
  const social = Math.log10(asset.downloads + 10) * 5.4 + Math.log10(asset.favorites + 10) * 4.2;
  const audit =
    asset.auditStatus === 'verified'
      ? 14
      : asset.auditStatus === 'reviewing'
        ? 6
        : asset.auditStatus === 'community'
          ? 2
          : -30;
  const sampleConfidence = clamp(metrics.sampleTrades / 220, 0, 1) * 8;
  const daysSinceUpdate = Math.max(0, (now.getTime() - new Date(asset.updatedAt).getTime()) / 86_400_000);
  const freshness = daysSinceUpdate <= 14 ? 8 : daysSinceUpdate <= 45 ? 4 : 0;
  const officialBoost = asset.authorLevel === 'official' ? 5 : asset.authorLevel === 'verified' ? 3 : 0;

  return Math.round(clamp(performance + social + audit + sampleConfidence + freshness + officialBoost - riskPenalty[asset.riskLevel]));
}

export function rankAssets(assets: EcosystemAsset[]) {
  return [...assets]
    .map((asset) => ({ ...asset, qualityScore: scoreAsset(asset) }))
    .sort((left, right) => (right.qualityScore ?? 0) - (left.qualityScore ?? 0));
}

export function filterAssets(
  assets: EcosystemAsset[],
  filters: {
    q?: string;
    type?: string;
    market?: string;
    risk?: string;
  }
) {
  const query = filters.q?.trim().toLowerCase();
  return rankAssets(assets).filter((asset) => {
    const matchesQuery =
      !query ||
      [asset.title, asset.summary, asset.author, ...asset.tags, ...asset.markets].some((value) => value.toLowerCase().includes(query));
    const matchesType = !filters.type || filters.type === 'all' || asset.type === filters.type;
    const matchesMarket = !filters.market || filters.market === 'all' || asset.markets.includes(filters.market);
    const matchesRisk = !filters.risk || filters.risk === 'all' || asset.riskLevel === filters.risk;
    return matchesQuery && matchesType && matchesMarket && matchesRisk;
  });
}

export function recommendAssets(assets: EcosystemAsset[], profile: RecommendationProfile) {
  return rankAssets(assets)
    .map((asset) => {
      const tagOverlap = asset.tags.filter((tag) => profile.preferredTags.includes(tag)).length;
      const marketOverlap = asset.markets.filter((market) => profile.preferredMarkets.includes(market)).length;
      const riskFit = Math.max(0, 4 - Math.abs(riskOrder[profile.riskPreference] - riskOrder[asset.riskLevel]));
      const recommendationScore = (asset.qualityScore ?? scoreAsset(asset)) + tagOverlap * 9 + marketOverlap * 10 + riskFit * 5;
      return { ...asset, qualityScore: Math.round(recommendationScore) };
    })
    .sort((left, right) => (right.qualityScore ?? 0) - (left.qualityScore ?? 0))
    .slice(0, 4);
}

export function isDesktopCompatible(asset: EcosystemAsset, desktopVersion: string) {
  return compareVersion(desktopVersion, asset.compatibility.desktopMinVersion) >= 0;
}

export function compareVersion(left: string, right: string) {
  const a = left.split('.').map((value) => Number.parseInt(value, 10) || 0);
  const b = right.split('.').map((value) => Number.parseInt(value, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const delta = (a[index] ?? 0) - (b[index] ?? 0);
    if (delta !== 0) {
      return delta;
    }
  }
  return 0;
}

export function buildDesktopManifest(asset: EcosystemAsset): DesktopManifest {
  const issuedAt = new Date().toISOString();
  const permissions = buildPermissions(asset);
  const checksumPayload = {
    assetId: asset.id,
    version: asset.version,
    files: asset.files,
    engine: asset.compatibility.engine,
    desktopMinVersion: asset.compatibility.desktopMinVersion
  };

  return {
    schema: 'zyq-asset-manifest-v1',
    assetId: asset.id,
    title: asset.title,
    type: asset.type,
    version: asset.version,
    desktopMinVersion: asset.compatibility.desktopMinVersion,
    engine: asset.compatibility.engine,
    files: asset.files,
    checksum: createHash('sha256').update(JSON.stringify(checksumPayload)).digest('hex'),
    issuedAt,
    permissions
  };
}

export function buildInstallDeepLink(manifest: DesktopManifest) {
  const params = new URLSearchParams({
    assetId: manifest.assetId,
    version: manifest.version,
    checksum: manifest.checksum
  });
  return `zhiyiquant://asset/install?${params.toString()}`;
}

export function planDesktopSync(assets: EcosystemAsset[], handshake: DesktopHandshake) {
  const ranked = recommendAssets(assets, {
    preferredTags: [],
    preferredMarkets: handshake.preferredMarkets,
    riskPreference: handshake.riskPreference
  });
  const recommendedUpdates = ranked
    .filter((asset) => !handshake.installedAssetIds.includes(asset.id))
    .filter((asset) => isDesktopCompatible(asset, handshake.desktopVersion))
    .slice(0, 3);

  return {
    compatible: true,
    protocol: 'zyq-asset-v1',
    deviceId: handshake.deviceId,
    recommendedUpdates,
    blocked: ranked
      .filter((asset) => !isDesktopCompatible(asset, handshake.desktopVersion))
      .map((asset) => ({
        assetId: asset.id,
        reason: `需要客户端 ${asset.compatibility.desktopMinVersion} 或更高版本`
      })),
    privacyBoundary: ['不上传 API Key', '不上传实盘持仓', '不上传本地策略源码，除非用户主动发布资产包']
  };
}

function buildPermissions(asset: EcosystemAsset) {
  const base = ['read-market-data', 'write-local-asset-library'];
  if (asset.type === 'strategy') {
    return [...base, 'run-local-backtest'];
  }
  if (asset.type === 'connector') {
    return [...base, 'read-public-exchange-metadata'];
  }
  return base;
}
