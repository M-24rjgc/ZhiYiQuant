import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BellRing,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronRight,
  CircleGauge,
  ClipboardCheck,
  CloudCog,
  Compass,
  Download,
  FileJson,
  Filter,
  Flame,
  Gauge,
  LayoutDashboard,
  LibraryBig,
  LockKeyhole,
  MessageSquareText,
  PackageCheck,
  PlugZap,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  UploadCloud,
  UsersRound,
  Workflow
} from 'lucide-react';
import type { DesktopManifest, EcosystemAsset, EcosystemOverview, ForumPost, ResourceItem, RiskLevel } from '../shared/types';
import { seedAssets, seedForumPosts, seedOverview, seedResources } from '../server/data';

type Section = 'overview' | 'market' | 'forum' | 'resources' | 'bridge';

type InstallIntent = {
  manifest: DesktopManifest;
  deepLink: string;
  nextStep: string;
};

type SyncPlan = {
  compatible: boolean;
  protocol: string;
  deviceId: string;
  recommendedUpdates: EcosystemAsset[];
  blocked: Array<{ assetId: string; reason: string }>;
  privacyBoundary: string[];
};

type InstalledAsset = {
  id: string;
  title: string;
  type: EcosystemAsset['type'];
  version: string;
  checksum: string;
  installedAt: string;
};

type AssetDraft = {
  title: string;
  author: string;
  type: EcosystemAsset['type'];
  markets: string;
  tags: string;
  riskLevel: RiskLevel;
  summary: string;
};

type PostDraft = {
  title: string;
  author: string;
  channel: ForumPost['channel'];
  tags: string;
  excerpt: string;
};

const sectionItems: Array<{ id: Section; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: '首页', icon: LayoutDashboard },
  { id: 'market', label: '资产市场', icon: Boxes },
  { id: 'forum', label: '研究社区', icon: MessageSquareText },
  { id: 'resources', label: '资源中心', icon: LibraryBig },
  { id: 'bridge', label: '客户端服务', icon: CloudCog }
];

const typeLabel: Record<EcosystemAsset['type'], string> = {
  strategy: '策略',
  indicator: '指标',
  template: '模板',
  dataset: '数据',
  connector: '连接器'
};

const riskLabel: Record<RiskLevel, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高风险',
  experimental: '实验'
};

const statusLabel = {
  verified: '认证资产',
  reviewing: '审核中',
  community: '社区校验',
  rejected: '未通过'
};

const markets = ['all', 'A股', 'Crypto', 'ETF', '美股', '期货', '外汇'];
const assetTypes = ['all', 'strategy', 'indicator', 'template', 'dataset', 'connector'];
const risks = ['all', 'low', 'medium', 'high', 'experimental'];
const pageBase = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
const publicAsset = (fileName: string) => `${pageBase}${fileName}`;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(path, init);
    if (!response.ok) {
      throw new Error(`API ${path} failed: ${response.status}`);
    }
    return response.json() as Promise<T>;
  } catch (error) {
    if (window.location.hostname.endsWith('github.io')) {
      return staticApi<T>(path, init);
    }
    throw error;
  }
}

const staticKeys = {
  assets: 'zyq-static-assets',
  posts: 'zyq-static-posts',
  resources: 'zyq-static-resources'
};

function readStatic<T>(key: string, fallback: T) {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : fallback;
}

function writeStatic<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function withScore(asset: EcosystemAsset): EcosystemAsset {
  const auditBoost = asset.auditStatus === 'verified' ? 18 : asset.auditStatus === 'reviewing' ? 8 : 4;
  const score = Math.round(Math.min(100, 46 + asset.metrics.sharpe * 13 + asset.metrics.annualReturn * 60 - asset.metrics.maxDrawdown * 35 + auditBoost));
  return {
    ...asset,
    qualityScore: asset.qualityScore ?? score,
    installDeepLink: buildStaticDeepLink(asset)
  };
}

function buildStaticManifest(asset: EcosystemAsset): DesktopManifest {
  const checksum = btoa(`${asset.id}:${asset.version}:${asset.files.join('|')}`).replace(/=+$/g, '').slice(0, 40);
  return {
    schema: 'zyq-asset-manifest-v1',
    assetId: asset.id,
    title: asset.title,
    type: asset.type,
    version: asset.version,
    desktopMinVersion: asset.compatibility.desktopMinVersion,
    engine: asset.compatibility.engine,
    files: asset.files,
    checksum,
    issuedAt: new Date().toISOString(),
    permissions: asset.type === 'strategy' ? ['read-market-data', 'write-local-asset-library', 'run-local-backtest'] : ['read-market-data', 'write-local-asset-library']
  };
}

function buildStaticDeepLink(asset: EcosystemAsset) {
  const manifest = buildStaticManifest(asset);
  const params = new URLSearchParams({
    assetId: asset.id,
    version: asset.version,
    checksum: manifest.checksum
  });
  return `zhiyiquant://asset/install?${params.toString()}`;
}

function staticApi<T>(path: string, init?: RequestInit): Promise<T> {
  const url = new URL(path, window.location.origin);
  const method = init?.method ?? 'GET';
  const assets = readStatic<EcosystemAsset[]>(staticKeys.assets, seedAssets);
  const posts = readStatic<ForumPost[]>(staticKeys.posts, seedForumPosts);
  const resources = readStatic<ResourceItem[]>(staticKeys.resources, seedResources);

  if (url.pathname === '/api/overview') {
    return Promise.resolve({
      ...seedOverview,
      assets: assets.length,
      verifiedAssets: assets.filter((asset) => asset.auditStatus === 'verified').length,
      forumPosts: posts.length,
      resources: resources.length
    } as T);
  }

  if (url.pathname === '/api/assets' && method === 'GET') {
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const type = url.searchParams.get('type') ?? 'all';
    const market = url.searchParams.get('market') ?? 'all';
    const risk = url.searchParams.get('risk') ?? 'all';
    const items = assets
      .map(withScore)
      .filter((asset) => {
        const matchesQuery =
          !q || [asset.title, asset.summary, asset.author, ...asset.tags, ...asset.markets].some((value) => value.toLowerCase().includes(q));
        const matchesType = type === 'all' || asset.type === type;
        const matchesMarket = market === 'all' || asset.markets.includes(market);
        const matchesRisk = risk === 'all' || asset.riskLevel === risk;
        return matchesQuery && matchesType && matchesMarket && matchesRisk;
      })
      .sort((left, right) => (right.qualityScore ?? 0) - (left.qualityScore ?? 0));
    return Promise.resolve({ items } as T);
  }

  if (url.pathname === '/api/assets' && method === 'POST') {
    const payload = JSON.parse(String(init?.body ?? '{}')) as Pick<EcosystemAsset, 'title' | 'summary' | 'type' | 'author' | 'tags' | 'markets' | 'riskLevel' | 'readme'>;
    const now = new Date().toISOString();
    const asset: EcosystemAsset = {
      id: `asset-${Date.now().toString(36)}`,
      ...payload,
      authorLevel: 'community',
      version: '0.1.0',
      license: 'Community Review',
      auditStatus: 'reviewing',
      compatibility: {
        desktopMinVersion: '1.0.4',
        protocol: 'zyq-asset-v1',
        engine: payload.type === 'indicator' ? 'indicator-plot' : payload.type === 'template' ? 'research-template' : payload.type === 'dataset' || payload.type === 'connector' ? 'data-adapter' : 'python-signal-provider',
        requires: payload.type === 'strategy' ? ['pandas', 'numpy'] : []
      },
      metrics: { annualReturn: 0, maxDrawdown: 0, sharpe: 0, winRate: 0, profitFactor: 0, sampleTrades: 0 },
      downloads: 0,
      favorites: 0,
      discussionCount: 0,
      createdAt: now,
      updatedAt: now,
      files: ['manifest.json', 'README.md']
    };
    writeStatic(staticKeys.assets, [asset, ...assets]);
    return Promise.resolve({ item: asset } as T);
  }

  const assetInstallMatch = url.pathname.match(/^\/api\/assets\/([^/]+)\/install-intent$/);
  if (assetInstallMatch && method === 'POST') {
    const asset = assets.find((item) => item.id === assetInstallMatch[1]);
    if (!asset) {
      throw new Error('asset not found');
    }
    const nextAssets = assets.map((item) => (item.id === asset.id ? { ...item, downloads: item.downloads + 1 } : item));
    writeStatic(staticKeys.assets, nextAssets);
    const manifest = buildStaticManifest(asset);
    return Promise.resolve({ manifest, deepLink: buildStaticDeepLink(asset), nextStep: '客户端收到安装链接后展示权限和 checksum，由用户确认导入本地资产库。' } as T);
  }

  const assetExportMatch = url.pathname.match(/^\/api\/assets\/([^/]+)\/export$/);
  if (assetExportMatch) {
    const asset = assets.find((item) => item.id === assetExportMatch[1]);
    if (!asset) {
      throw new Error('asset not found');
    }
    return Promise.resolve({ manifest: buildStaticManifest(asset), asset, readme: `# ${asset.title}\n\n${asset.readme}\n`, sampleFiles: asset.files } as T);
  }

  if (url.pathname === '/api/forum' && method === 'GET') {
    return Promise.resolve({ items: [...posts].sort((left, right) => right.heat - left.heat) } as T);
  }

  if (url.pathname === '/api/forum' && method === 'POST') {
    const payload = JSON.parse(String(init?.body ?? '{}')) as Pick<ForumPost, 'title' | 'author' | 'channel' | 'tags' | 'excerpt'>;
    const post: ForumPost = { id: `post-${Date.now().toString(36)}`, ...payload, replies: 0, views: 0, heat: 12, solved: false, createdAt: new Date().toISOString() };
    writeStatic(staticKeys.posts, [post, ...posts]);
    return Promise.resolve({ item: post } as T);
  }

  if (url.pathname === '/api/resources') {
    return Promise.resolve({ items: [...resources].sort((left, right) => right.downloads - left.downloads) } as T);
  }

  const resourceDownloadMatch = url.pathname.match(/^\/api\/resources\/([^/]+)\/download$/);
  if (resourceDownloadMatch) {
    const resource = resources.find((item) => item.id === resourceDownloadMatch[1]);
    if (!resource) {
      throw new Error('resource not found');
    }
    writeStatic(
      staticKeys.resources,
      resources.map((item) => (item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item))
    );
    return Promise.resolve({ filename: `${resource.id}.md`, content: `# ${resource.title}\n\n${resource.summary}\n` } as T);
  }

  if (url.pathname === '/api/desktop/handshake' && method === 'POST') {
    const payload = JSON.parse(String(init?.body ?? '{}')) as { installedAssetIds?: string[] };
    const recommendedUpdates = assets.map(withScore).filter((asset) => !(payload.installedAssetIds ?? []).includes(asset.id)).slice(0, 3);
    return Promise.resolve({
      compatible: true,
      protocol: 'zyq-asset-v1',
      deviceId: 'github-pages-client',
      recommendedUpdates,
      blocked: [],
      privacyBoundary: ['不上传 API Key', '不上传实盘持仓', '不上传本地策略源码，除非用户主动发布资产包']
    } as T);
  }

  throw new Error(`Static API route not implemented: ${method} ${url.pathname}`);
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(value));
}

function parseList(value: string) {
  return value
    .split(/[,，、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function downloadText(filename: string, content: string, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function downloadJson(filename: string, data: unknown) {
  downloadText(filename, `${JSON.stringify(data, null, 2)}\n`, 'application/json;charset=utf-8');
}

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [overview, setOverview] = useState<EcosystemOverview | null>(null);
  const [assets, setAssets] = useState<EcosystemAsset[]>([]);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [market, setMarket] = useState('all');
  const [risk, setRisk] = useState('all');
  const [installIntent, setInstallIntent] = useState<InstallIntent | null>(null);
  const [syncPlan, setSyncPlan] = useState<SyncPlan | null>(null);
  const [installedAssets, setInstalledAssets] = useState<InstalledAsset[]>([]);
  const [assetDraft, setAssetDraft] = useState<AssetDraft>({
    title: '多因子择时策略包',
    author: '认证研究者',
    type: 'strategy',
    markets: 'A股 ETF',
    tags: '社区投稿 参数化 风控',
    riskLevel: 'medium',
    summary: '结合动量、波动率和成交量过滤的择时策略，适用于中低频研究和组合验证。'
  });
  const [postDraft, setPostDraft] = useState<PostDraft>({
    title: '如何评价一个策略资产是否值得长期跟踪？',
    author: '研究员',
    channel: '策略讨论',
    tags: '回测 风控 策略评估',
    excerpt: '我想讨论样本外收益、最大回撤、交易次数和参数稳定性在资产筛选中的权重。'
  });

  useEffect(() => {
    void Promise.all([
      api<EcosystemOverview>('/api/overview').then(setOverview),
      api<{ items: ForumPost[] }>('/api/forum').then((data) => setPosts(data.items)),
      api<{ items: ResourceItem[] }>('/api/resources').then((data) => setResources(data.items))
    ]);
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem('zyq-installed-assets');
    if (raw) {
      setInstalledAssets(JSON.parse(raw) as InstalledAsset[]);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ q: query, type, market, risk });
    void api<{ items: EcosystemAsset[] }>(`/api/assets?${params.toString()}`).then((data) => {
      setAssets(data.items);
      setSelectedAssetId((current) => current || data.items[0]?.id || '');
    });
  }, [query, type, market, risk]);

  const selectedAsset = useMemo(
    () => assets.find((asset) => asset.id === selectedAssetId) ?? assets[0],
    [assets, selectedAssetId]
  );

  async function createInstallIntent(asset: EcosystemAsset) {
    const intent = await api<InstallIntent>(`/api/assets/${asset.id}/install-intent`, { method: 'POST' });
    setInstallIntent(intent);
    const installed: InstalledAsset = {
      id: asset.id,
      title: asset.title,
      type: asset.type,
      version: asset.version,
      checksum: intent.manifest.checksum,
      installedAt: new Date().toISOString()
    };
    setInstalledAssets((current) => {
      const next = [installed, ...current.filter((item) => item.id !== asset.id)];
      localStorage.setItem('zyq-installed-assets', JSON.stringify(next));
      return next;
    });
    downloadJson(`${asset.id}-manifest.json`, intent.manifest);
    const data = await api<{ items: EcosystemAsset[] }>('/api/assets');
    setAssets(data.items);
  }

  async function runHandshake() {
    const plan = await api<SyncPlan>('/api/desktop/handshake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        desktopVersion: '1.0.4',
        deviceId: 'zyq-client-local-001',
        installedAssetIds: installedAssets.map((item) => item.id),
        preferredMarkets: ['A股', 'Crypto'],
        riskPreference: 'medium'
      })
    });
    setSyncPlan(plan);
    setActiveSection('bridge');
  }

  async function submitAsset() {
    await api<{ item: EcosystemAsset }>('/api/assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: assetDraft.title,
        summary: assetDraft.summary,
        type: assetDraft.type,
        author: assetDraft.author,
        tags: parseList(assetDraft.tags),
        markets: parseList(assetDraft.markets),
        riskLevel: assetDraft.riskLevel,
        readme: assetDraft.summary
      })
    });
    const data = await api<{ items: EcosystemAsset[] }>('/api/assets');
    setAssets(data.items);
    setSelectedAssetId(data.items[0]?.id ?? '');
  }

  async function submitPost() {
    await api<{ item: ForumPost }>('/api/forum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: postDraft.title,
        author: postDraft.author,
        channel: postDraft.channel,
        tags: parseList(postDraft.tags),
        excerpt: postDraft.excerpt
      })
    });
    const data = await api<{ items: ForumPost[] }>('/api/forum');
    setPosts(data.items);
  }

  async function downloadResource(resource: ResourceItem) {
    const data = await api<{ filename: string; content: string }>(`/api/resources/${resource.id}/download`);
    downloadText(data.filename, data.content, 'text/markdown;charset=utf-8');
    const next = await api<{ items: ResourceItem[] }>('/api/resources');
    setResources(next.items);
  }

  async function exportAsset(asset: EcosystemAsset) {
    const data = await api<unknown>(`/api/assets/${asset.id}/export`);
    downloadJson(`${asset.id}-asset-package.json`, data);
  }

  return (
    <main className="site-shell">
      <header className="site-header">
        <button className="brand-lockup" type="button" onClick={() => setActiveSection('overview')}>
          <img src={publicAsset('brand-mark.png')} alt="智弈量化" />
          <span>
            <strong>智弈量化</strong>
            <small>生态平台</small>
          </span>
        </button>

        <nav className="site-nav" aria-label="主导航">
          {sectionItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={activeSection === item.id ? 'nav-link active' : 'nav-link'}
                onClick={() => setActiveSection(item.id)}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <button className="secondary-button" type="button" onClick={runHandshake}>
            <BellRing size={17} />
            同步状态
          </button>
          <button className="primary-button" type="button" onClick={() => setActiveSection('market')}>
            <PackageCheck size={17} />
            进入市场
          </button>
        </div>
      </header>

      {activeSection === 'overview' && overview && (
        <HomePage
          overview={overview}
          assets={assets}
          posts={posts}
          resources={resources}
          onOpenMarket={() => setActiveSection('market')}
          onOpenForum={() => setActiveSection('forum')}
          onOpenBridge={runHandshake}
        />
      )}

      {activeSection === 'market' && (
        <MarketSection
          assets={assets}
          selectedAsset={selectedAsset}
          selectedAssetId={selectedAssetId}
          query={query}
          type={type}
          market={market}
          risk={risk}
          installIntent={installIntent}
          installedAssets={installedAssets}
          assetDraft={assetDraft}
          onQuery={setQuery}
          onType={setType}
          onMarket={setMarket}
          onRisk={setRisk}
          onSelect={setSelectedAssetId}
          onInstall={createInstallIntent}
          onAssetDraft={setAssetDraft}
          onSubmitAsset={submitAsset}
          onExportAsset={exportAsset}
        />
      )}

      {activeSection === 'forum' && <ForumSection posts={posts} postDraft={postDraft} onPostDraft={setPostDraft} onSubmitPost={submitPost} />}
      {activeSection === 'resources' && <ResourcesSection resources={resources} onDownloadResource={downloadResource} />}
      {activeSection === 'bridge' && (
        <ClientSection syncPlan={syncPlan} selectedAsset={selectedAsset} installedAssets={installedAssets} onRunHandshake={runHandshake} />
      )}
    </main>
  );
}

function HomePage({
  overview,
  assets,
  posts,
  resources,
  onOpenMarket,
  onOpenForum,
  onOpenBridge
}: {
  overview: EcosystemOverview;
  assets: EcosystemAsset[];
  posts: ForumPost[];
  resources: ResourceItem[];
  onOpenMarket: () => void;
  onOpenForum: () => void;
  onOpenBridge: () => void;
}) {
  const leader = assets[0];
  const featured = assets.slice(0, 3);

  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">Professional Quant Ecosystem</p>
          <h1>智弈量化生态平台</h1>
          <p className="hero-subtitle">发现经过校验的策略资产，连接研究者社区，沉淀可复用的量化工作流。</p>
          <div className="hero-actions">
            <button className="primary-button large" type="button" onClick={onOpenMarket}>
              探索资产市场
              <ArrowRight size={18} />
            </button>
            <button className="secondary-button large" type="button" onClick={onOpenForum}>
              浏览研究社区
            </button>
          </div>
          <div className="trust-row" aria-label="平台能力">
            <span>
              <ShieldCheck size={16} />
              资产审核
            </span>
            <span>
              <ClipboardCheck size={16} />
              版本校验
            </span>
            <span>
              <LockKeyhole size={16} />
              权限透明
            </span>
          </div>
        </div>

        <div className="hero-visual" aria-label="市场概览">
          <div className="visual-header">
            <span>Market Intelligence</span>
            <strong>{leader?.qualityScore ?? 0}</strong>
          </div>
          <div className="signal-chart">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          {leader && (
            <div className="visual-asset">
              <BadgeCheck size={18} />
              <div>
                <strong>{leader.title}</strong>
                <small>年化 {formatPercent(leader.metrics.annualReturn)} · Sharpe {leader.metrics.sharpe.toFixed(2)}</small>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="metric-band" aria-label="平台数据">
        <Metric icon={Boxes} label="资产包" value={overview.assets.toString()} />
        <Metric icon={CheckCircle2} label="认证资产" value={overview.verifiedAssets.toString()} />
        <Metric icon={UsersRound} label="活跃客户端" value={overview.activeDesktopClients.toString()} />
        <Metric icon={Download} label="本周安装" value={overview.weeklyInstalls.toLocaleString('zh-CN')} />
      </section>

      <section className="content-band two-column">
        <div className="section-heading">
          <p className="eyebrow">精选资产</p>
          <h2>从可验证的策略开始</h2>
          <p>按表现、风险、热度和审核状态综合排序，快速筛选适合的研究起点。</p>
        </div>
        <div className="featured-assets">
          {featured.map((asset) => (
            <button className="featured-row" type="button" key={asset.id} onClick={onOpenMarket}>
              <span className={`asset-badge ${asset.type}`}>{typeLabel[asset.type]}</span>
              <div>
                <strong>{asset.title}</strong>
                <small>{asset.author} · {asset.markets.join(' / ')}</small>
              </div>
              <b>{asset.qualityScore}</b>
            </button>
          ))}
        </div>
      </section>

      <section className="content-band split-detail">
        <div className="community-panel">
          <p className="eyebrow">研究社区</p>
          <h2>讨论、复盘与协作沉淀</h2>
          <div className="community-list">
            {posts.slice(0, 3).map((post) => (
              <article key={post.id}>
                <span>{post.channel}</span>
                <strong>{post.title}</strong>
                <small>{post.replies} 回复 · {post.views} 阅读</small>
              </article>
            ))}
          </div>
        </div>
        <div className="resource-panel">
          <p className="eyebrow">资源中心</p>
          <h2>指南、模板与工具包</h2>
          <div className="resource-mini-list">
            {resources.slice(0, 3).map((resource) => (
              <article key={resource.id}>
                <BookOpen size={17} />
                <div>
                  <strong>{resource.title}</strong>
                  <small>{resource.downloads.toLocaleString('zh-CN')} 下载</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div>
          <p className="eyebrow">客户端服务</p>
          <h2>订阅、安装与版本更新统一管理</h2>
        </div>
        <button className="primary-button large" type="button" onClick={onOpenBridge}>
          查看同步状态
          <ArrowRight size={18} />
        </button>
      </section>
    </>
  );
}

function MarketSection(props: {
  assets: EcosystemAsset[];
  selectedAsset?: EcosystemAsset;
  selectedAssetId: string;
  query: string;
  type: string;
  market: string;
  risk: string;
  installIntent: InstallIntent | null;
  installedAssets: InstalledAsset[];
  assetDraft: AssetDraft;
  onQuery: (value: string) => void;
  onType: (value: string) => void;
  onMarket: (value: string) => void;
  onRisk: (value: string) => void;
  onSelect: (value: string) => void;
  onInstall: (asset: EcosystemAsset) => void;
  onAssetDraft: (value: AssetDraft) => void;
  onSubmitAsset: () => void;
  onExportAsset: (asset: EcosystemAsset) => void;
}) {
  const { selectedAsset } = props;
  const isInstalled = selectedAsset ? props.installedAssets.some((asset) => asset.id === selectedAsset.id) : false;
  return (
    <section className="page-section">
      <PageHeading
        eyebrow="Asset Marketplace"
        title="资产市场"
        description="筛选策略、指标、研究模板和数据适配器，查看表现、风险、版本和审核状态。"
      />

      <div className="filter-bar">
        <label className="search-box">
          <Search size={17} />
          <input value={props.query} placeholder="搜索资产、作者、标签或市场" onChange={(event) => props.onQuery(event.target.value)} />
        </label>
        <SelectFilter icon={Filter} label="类型" value={props.type} options={assetTypes} onChange={props.onType} />
        <SelectFilter icon={Compass} label="市场" value={props.market} options={markets} onChange={props.onMarket} />
        <SelectFilter icon={CircleGauge} label="风险" value={props.risk} options={risks} onChange={props.onRisk} />
      </div>

      <div className="market-grid">
        <div className="asset-table" aria-label="资产列表">
          {props.assets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              className={props.selectedAssetId === asset.id ? 'asset-row selected' : 'asset-row'}
              onClick={() => props.onSelect(asset.id)}
            >
              <span className={`asset-badge ${asset.type}`}>{typeLabel[asset.type]}</span>
              <div>
                <strong>{asset.title}</strong>
                <p>{asset.summary}</p>
                <small>{asset.author} · {asset.markets.join(' / ')} · {formatDate(asset.updatedAt)}</small>
              </div>
              <b>{asset.qualityScore}</b>
            </button>
          ))}
        </div>

        {selectedAsset && (
          <aside className="asset-detail">
            <div className="detail-title">
              <span className={`audit ${selectedAsset.auditStatus}`}>{statusLabel[selectedAsset.auditStatus]}</span>
              <h2>{selectedAsset.title}</h2>
              <p>{selectedAsset.readme}</p>
            </div>

            <div className="tag-cloud">
              {selectedAsset.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>

            <div className="score-grid">
              <Metric icon={Gauge} label="综合评分" value={`${selectedAsset.qualityScore ?? 0}`} />
              <Metric icon={TrendingUp} label="年化" value={formatPercent(selectedAsset.metrics.annualReturn)} />
              <Metric icon={BarChart3} label="最大回撤" value={formatPercent(selectedAsset.metrics.maxDrawdown)} />
            </div>

            <dl className="detail-list">
              <div>
                <dt>最低版本</dt>
                <dd>{selectedAsset.compatibility.desktopMinVersion}</dd>
              </div>
              <div>
                <dt>运行引擎</dt>
                <dd>{selectedAsset.compatibility.engine}</dd>
              </div>
              <div>
                <dt>风险等级</dt>
                <dd>{riskLabel[selectedAsset.riskLevel]}</dd>
              </div>
              <div>
                <dt>资产文件</dt>
                <dd>{selectedAsset.files.join(', ')}</dd>
              </div>
            </dl>

            <button className="primary-button wide" type="button" onClick={() => props.onInstall(selectedAsset)}>
              <ArrowDownToLine size={17} />
              {isInstalled ? '重新下载清单' : '获取资产'}
            </button>
            <button className="secondary-button wide" type="button" onClick={() => props.onExportAsset(selectedAsset)}>
              <FileJson size={17} />
              导出资产包
            </button>

            {props.installIntent && props.installIntent.manifest.assetId === selectedAsset.id && (
              <div className="manifest-preview">
                <FileJson size={17} />
                <div>
                  <strong>{isInstalled ? '已加入我的资产库' : '安装清单已生成'}</strong>
                  <span>manifest 已下载，checksum {props.installIntent.manifest.checksum.slice(0, 22)}...</span>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      <section className="contribute-strip">
        <div>
          <p className="eyebrow">Creator Program</p>
          <h2>发布你的策略资产</h2>
        </div>
        <input
          value={props.assetDraft.title}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, title: event.target.value })}
          aria-label="资产名称"
        />
        <input
          value={props.assetDraft.author}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, author: event.target.value })}
          aria-label="作者"
        />
        <select
          value={props.assetDraft.type}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, type: event.target.value as EcosystemAsset['type'] })}
          aria-label="资产类型"
        >
          <option value="strategy">策略</option>
          <option value="indicator">指标</option>
          <option value="template">模板</option>
          <option value="dataset">数据</option>
          <option value="connector">连接器</option>
        </select>
        <input
          value={props.assetDraft.markets}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, markets: event.target.value })}
          aria-label="市场"
        />
        <input
          value={props.assetDraft.tags}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, tags: event.target.value })}
          aria-label="标签"
        />
        <select
          value={props.assetDraft.riskLevel}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, riskLevel: event.target.value as RiskLevel })}
          aria-label="风险等级"
        >
          <option value="low">低风险</option>
          <option value="medium">中风险</option>
          <option value="high">高风险</option>
          <option value="experimental">实验</option>
        </select>
        <textarea
          value={props.assetDraft.summary}
          rows={3}
          onChange={(event) => props.onAssetDraft({ ...props.assetDraft, summary: event.target.value })}
          aria-label="资产简介"
        />
        <button className="secondary-button" type="button" onClick={props.onSubmitAsset}>
          <UploadCloud size={17} />
          提交审核
        </button>
      </section>
    </section>
  );
}

function ForumSection({
  posts,
  postDraft,
  onPostDraft,
  onSubmitPost
}: {
  posts: ForumPost[];
  postDraft: PostDraft;
  onPostDraft: (value: PostDraft) => void;
  onSubmitPost: () => void;
}) {
  return (
    <section className="page-section">
      <PageHeading eyebrow="Research Community" title="研究社区" description="围绕策略逻辑、指标研究、复盘记录和资源互助建立可检索的知识网络。" />
      <section className="post-composer">
        <div>
          <p className="eyebrow">Create Post</p>
          <h2>发布研究讨论</h2>
        </div>
        <input value={postDraft.title} onChange={(event) => onPostDraft({ ...postDraft, title: event.target.value })} aria-label="帖子标题" />
        <input value={postDraft.author} onChange={(event) => onPostDraft({ ...postDraft, author: event.target.value })} aria-label="作者" />
        <select
          value={postDraft.channel}
          onChange={(event) => onPostDraft({ ...postDraft, channel: event.target.value as ForumPost['channel'] })}
          aria-label="频道"
        >
          <option value="策略讨论">策略讨论</option>
          <option value="指标研究">指标研究</option>
          <option value="实盘复盘">实盘复盘</option>
          <option value="资源互助">资源互助</option>
          <option value="公告">公告</option>
        </select>
        <input value={postDraft.tags} onChange={(event) => onPostDraft({ ...postDraft, tags: event.target.value })} aria-label="标签" />
        <textarea value={postDraft.excerpt} rows={3} onChange={(event) => onPostDraft({ ...postDraft, excerpt: event.target.value })} aria-label="内容摘要" />
        <button className="primary-button" type="button" onClick={onSubmitPost}>
          <MessageSquareText size={17} />
          发布帖子
        </button>
      </section>
      <div className="forum-grid">
        {posts.map((post) => (
          <article className="post-row" key={post.id}>
            <div className="post-channel">{post.channel}</div>
            <div>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
              <div className="tag-cloud">
                {post.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>
            <div className="post-stats">
              <strong>{post.heat}</strong>
              <span>热度</span>
              <small>{post.replies} 回复</small>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ResourcesSection({ resources, onDownloadResource }: { resources: ResourceItem[]; onDownloadResource: (resource: ResourceItem) => void }) {
  return (
    <section className="page-section">
      <PageHeading eyebrow="Resource Center" title="资源中心" description="标准化指南、研究模板、样例数据和工具包，帮助团队提高策略研发效率。" />
      <div className="resource-grid">
        {resources.map((resource) => (
          <article className="resource-row" key={resource.id}>
            <BookOpen size={20} />
            <div>
              <span>{resource.kind}</span>
              <h3>{resource.title}</h3>
              <p>{resource.summary}</p>
              <small>{resource.owner} · {resource.downloads.toLocaleString('zh-CN')} 下载 · {formatDate(resource.updatedAt)}</small>
            </div>
            <button className="icon-button" type="button" onClick={() => onDownloadResource(resource)} aria-label={`下载 ${resource.title}`}>
              <Download size={18} />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function ClientSection({
  syncPlan,
  selectedAsset,
  installedAssets,
  onRunHandshake
}: {
  syncPlan: SyncPlan | null;
  selectedAsset?: EcosystemAsset;
  installedAssets: InstalledAsset[];
  onRunHandshake: () => void;
}) {
  return (
    <section className="page-section">
      <PageHeading eyebrow="Client Services" title="客户端服务" description="集中管理资产订阅、安装确认、版本更新和本地客户端状态。" />
      <div className="client-layout">
        <section className="client-steps">
          {[
            ['资产订阅', '关注策略、指标和模板的更新状态。', PackageCheck],
            ['安装确认', '展示版本、权限、文件清单和校验信息。', ShieldCheck],
            ['更新提醒', '重要资产更新及时通知，保持研究环境一致。', BellRing]
          ].map(([title, body, Icon]) => (
            <article className="client-step" key={title as string}>
              <Icon size={20} />
              <h3>{title as string}</h3>
              <p>{body as string}</p>
            </article>
          ))}
        </section>

        <section className="sync-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Status</p>
              <h2>同步状态</h2>
            </div>
            <button className="secondary-button" type="button" onClick={onRunHandshake}>
              <Workflow size={17} />
              刷新
            </button>
          </div>

          {syncPlan ? (
            <>
              <div className="sync-banner">
                <CheckCircle2 size={18} />
                <span>{syncPlan.deviceId} 已连接，{syncPlan.recommendedUpdates.length} 个推荐更新</span>
              </div>
              <div className="pipeline-list">
                {syncPlan.recommendedUpdates.map((asset) => (
                  <article className="pipeline-item stable" key={asset.id}>
                    <span>推荐更新</span>
                    <h4>{asset.title}</h4>
                    <p>{asset.summary}</p>
                  </article>
                ))}
              </div>
              <div className="privacy-list">
                {syncPlan.privacyBoundary.map((item) => (
                  <span key={item}>
                    <ShieldCheck size={14} />
                    {item}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="empty-state">点击“刷新”获取当前客户端的资产版本和更新建议。</p>
          )}
        </section>

        {selectedAsset && (
          <section className="selected-client">
            <p className="eyebrow">Selected Asset</p>
            <h2>{selectedAsset.title}</h2>
            <p>{selectedAsset.compatibility.engine}</p>
            <span>{selectedAsset.compatibility.protocol}</span>
          </section>
        )}

        <section className="library-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">My Library</p>
              <h2>我的资产库</h2>
            </div>
            <strong>{installedAssets.length}</strong>
          </div>
          {installedAssets.length > 0 ? (
            <div className="library-list">
              {installedAssets.map((asset) => (
                <article key={asset.id}>
                  <span className={`asset-dot ${asset.type}`} />
                  <div>
                    <strong>{asset.title}</strong>
                    <small>v{asset.version} · {formatDate(asset.installedAt)} · {asset.checksum.slice(0, 12)}...</small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">你获取的资产会出现在这里，并参与客户端同步推荐。</p>
          )}
        </section>
      </div>
    </section>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="page-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: typeof Boxes; label: string; value: string }) {
  return (
    <div className="metric">
      <Icon size={18} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SelectFilter({
  icon: Icon,
  label,
  value,
  options,
  onChange
}: {
  icon: typeof Filter;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="select-filter">
      <span>
        <Icon size={16} />
        {label}
      </span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option value={option} key={option}>
            {option === 'all' ? '全部' : typeLabel[option as EcosystemAsset['type']] ?? riskLabel[option as RiskLevel] ?? option}
          </option>
        ))}
      </select>
    </label>
  );
}
