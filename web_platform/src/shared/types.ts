export type AssetType = 'strategy' | 'indicator' | 'template' | 'dataset' | 'connector';

export type RiskLevel = 'low' | 'medium' | 'high' | 'experimental';

export type AuditStatus = 'verified' | 'reviewing' | 'community' | 'rejected';

export interface BacktestMetrics {
  annualReturn: number;
  maxDrawdown: number;
  sharpe: number;
  winRate: number;
  profitFactor: number;
  sampleTrades: number;
}

export interface CompatibilityProfile {
  desktopMinVersion: string;
  protocol: 'zyq-asset-v1';
  engine: 'python-signal-provider' | 'indicator-plot' | 'research-template' | 'data-adapter';
  requires: string[];
}

export interface EcosystemAsset {
  id: string;
  title: string;
  summary: string;
  type: AssetType;
  author: string;
  authorLevel: 'official' | 'verified' | 'community';
  version: string;
  license: string;
  tags: string[];
  markets: string[];
  riskLevel: RiskLevel;
  auditStatus: AuditStatus;
  compatibility: CompatibilityProfile;
  metrics: BacktestMetrics;
  downloads: number;
  favorites: number;
  discussionCount: number;
  createdAt: string;
  updatedAt: string;
  readme: string;
  files: string[];
  qualityScore?: number;
  installDeepLink?: string;
}

export interface ForumPost {
  id: string;
  title: string;
  author: string;
  channel: '策略讨论' | '指标研究' | '实盘复盘' | '资源互助' | '公告';
  tags: string[];
  replies: number;
  views: number;
  heat: number;
  solved: boolean;
  excerpt: string;
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  kind: 'guide' | 'dataset' | 'notebook' | 'video' | 'toolkit';
  owner: string;
  summary: string;
  tags: string[];
  downloads: number;
  updatedAt: string;
}

export interface EcosystemOverview {
  assets: number;
  verifiedAssets: number;
  forumPosts: number;
  resources: number;
  activeDesktopClients: number;
  weeklyInstalls: number;
  topMarkets: Array<{ name: string; assets: number; installs: number }>;
  syncPipeline: Array<{ name: string; status: 'stable' | 'reviewing' | 'planned'; description: string }>;
}

export interface DesktopManifest {
  schema: 'zyq-asset-manifest-v1';
  assetId: string;
  title: string;
  type: AssetType;
  version: string;
  desktopMinVersion: string;
  engine: CompatibilityProfile['engine'];
  files: string[];
  checksum: string;
  issuedAt: string;
  permissions: string[];
}

export interface DesktopHandshake {
  desktopVersion: string;
  deviceId: string;
  installedAssetIds: string[];
  preferredMarkets: string[];
  riskPreference: RiskLevel;
}

export interface RecommendationProfile {
  preferredTags: string[];
  preferredMarkets: string[];
  riskPreference: RiskLevel;
}
