import cors from 'cors';
import express from 'express';
import { z } from 'zod';
import type { DesktopHandshake, EcosystemAsset } from '../shared/types';
import { buildDesktopManifest, buildInstallDeepLink, filterAssets, planDesktopSync, rankAssets, recommendAssets } from './algorithms';
import { seedOverview } from './data';
import { loadDatabase, makeId, persistDatabase } from './store';

const app = express();
const port = Number.parseInt(process.env.PORT ?? '5057', 10);
let database = loadDatabase();

app.use(
  cors({
    origin: ['http://127.0.0.1:5174', 'http://localhost:5174', 'http://127.0.0.1:4174', 'http://localhost:4174']
  })
);
app.use(express.json({ limit: '2mb' }));

const createAssetSchema = z.object({
  title: z.string().min(3),
  summary: z.string().min(10),
  type: z.enum(['strategy', 'indicator', 'template', 'dataset', 'connector']),
  author: z.string().min(2),
  tags: z.array(z.string()).min(1),
  markets: z.array(z.string()).min(1),
  riskLevel: z.enum(['low', 'medium', 'high', 'experimental']),
  readme: z.string().min(10)
});

const createPostSchema = z.object({
  title: z.string().min(3),
  author: z.string().min(2),
  channel: z.enum(['策略讨论', '指标研究', '实盘复盘', '资源互助', '公告']),
  tags: z.array(z.string()).default([]),
  excerpt: z.string().min(8)
});

const handshakeSchema = z.object({
  desktopVersion: z.string().default('1.0.4'),
  deviceId: z.string().min(4),
  installedAssetIds: z.array(z.string()).default([]),
  preferredMarkets: z.array(z.string()).default(['A股', 'Crypto']),
  riskPreference: z.enum(['low', 'medium', 'high', 'experimental']).default('medium')
});

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    service: 'zhiyiquant-ecosystem-web',
    protocol: 'zyq-asset-v1',
    time: new Date().toISOString()
  });
});

app.get('/api/overview', (_request, response) => {
  response.json({
    ...seedOverview,
    assets: database.assets.length,
    verifiedAssets: database.assets.filter((asset) => asset.auditStatus === 'verified').length,
    forumPosts: database.forumPosts.length,
    resources: database.resources.length
  });
});

app.get('/api/assets', (request, response) => {
  const assets = filterAssets(database.assets, {
    q: String(request.query.q ?? ''),
    type: String(request.query.type ?? 'all'),
    market: String(request.query.market ?? 'all'),
    risk: String(request.query.risk ?? 'all')
  }).map((asset) => ({
    ...asset,
    installDeepLink: buildInstallDeepLink(buildDesktopManifest(asset))
  }));

  response.json({ items: assets });
});

app.get('/api/assets/:id', (request, response) => {
  const asset = rankAssets(database.assets).find((item) => item.id === request.params.id);
  if (!asset) {
    response.status(404).json({ message: 'asset not found' });
    return;
  }

  response.json({
    item: {
      ...asset,
      installDeepLink: buildInstallDeepLink(buildDesktopManifest(asset))
    }
  });
});

app.post('/api/assets', (request, response) => {
  const parsed = createAssetSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'invalid asset payload', issues: parsed.error.flatten() });
    return;
  }

  const now = new Date().toISOString();
  const asset: EcosystemAsset = {
    id: makeId('asset'),
    ...parsed.data,
    authorLevel: 'community',
    version: '0.1.0',
    license: 'Community Review',
    auditStatus: 'reviewing',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine:
        parsed.data.type === 'indicator'
          ? 'indicator-plot'
          : parsed.data.type === 'template'
            ? 'research-template'
            : parsed.data.type === 'connector' || parsed.data.type === 'dataset'
              ? 'data-adapter'
              : 'python-signal-provider',
      requires: parsed.data.type === 'strategy' ? ['pandas', 'numpy'] : []
    },
    metrics: {
      annualReturn: 0,
      maxDrawdown: 0,
      sharpe: 0,
      winRate: 0,
      profitFactor: 0,
      sampleTrades: 0
    },
    downloads: 0,
    favorites: 0,
    discussionCount: 0,
    createdAt: now,
    updatedAt: now,
    files: ['manifest.json', 'README.md']
  };

  database = {
    ...database,
    assets: [asset, ...database.assets]
  };
  persistDatabase(database);
  response.status(201).json({ item: asset });
});

app.post('/api/assets/:id/install-intent', (request, response) => {
  const asset = database.assets.find((item) => item.id === request.params.id);
  if (!asset) {
    response.status(404).json({ message: 'asset not found' });
    return;
  }

  database = {
    ...database,
    assets: database.assets.map((item) => (item.id === asset.id ? { ...item, downloads: item.downloads + 1 } : item))
  };
  persistDatabase(database);

  const manifest = buildDesktopManifest(asset);
  response.json({
    manifest,
    deepLink: buildInstallDeepLink(manifest),
    nextStep: '客户端收到安装链接后展示权限和 checksum，由用户确认导入本地资产库。'
  });
});

app.get('/api/assets/:id/export', (request, response) => {
  const asset = database.assets.find((item) => item.id === request.params.id);
  if (!asset) {
    response.status(404).json({ message: 'asset not found' });
    return;
  }

  const manifest = buildDesktopManifest(asset);
  response.json({
    manifest,
    asset,
    readme: `# ${asset.title}\n\n${asset.readme}\n\n## Tags\n\n${asset.tags.map((tag) => `- ${tag}`).join('\n')}\n`,
    sampleFiles: asset.files
  });
});

app.post('/api/assets/:id/favorite', (request, response) => {
  const asset = database.assets.find((item) => item.id === request.params.id);
  if (!asset) {
    response.status(404).json({ message: 'asset not found' });
    return;
  }

  database = {
    ...database,
    assets: database.assets.map((item) => (item.id === asset.id ? { ...item, favorites: item.favorites + 1 } : item))
  };
  persistDatabase(database);
  response.json({ item: database.assets.find((item) => item.id === asset.id) });
});

app.get('/api/recommendations', (request, response) => {
  const market = String(request.query.market ?? 'A股');
  const risk = String(request.query.risk ?? 'medium') as DesktopHandshake['riskPreference'];
  const tag = String(request.query.tag ?? '趋势跟随');
  response.json({
    items: recommendAssets(database.assets, {
      preferredMarkets: [market],
      preferredTags: [tag],
      riskPreference: risk
    })
  });
});

app.get('/api/forum', (_request, response) => {
  response.json({
    items: [...database.forumPosts].sort((left, right) => right.heat - left.heat)
  });
});

app.post('/api/forum', (request, response) => {
  const parsed = createPostSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'invalid forum payload', issues: parsed.error.flatten() });
    return;
  }

  const post = {
    id: makeId('post'),
    ...parsed.data,
    replies: 0,
    views: 0,
    heat: 12,
    solved: false,
    createdAt: new Date().toISOString()
  };

  database = {
    ...database,
    forumPosts: [post, ...database.forumPosts]
  };
  persistDatabase(database);
  response.status(201).json({ item: post });
});

app.get('/api/resources', (_request, response) => {
  response.json({
    items: [...database.resources].sort((left, right) => right.downloads - left.downloads)
  });
});

app.get('/api/resources/:id/download', (request, response) => {
  const resource = database.resources.find((item) => item.id === request.params.id);
  if (!resource) {
    response.status(404).json({ message: 'resource not found' });
    return;
  }

  database = {
    ...database,
    resources: database.resources.map((item) => (item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item))
  };
  persistDatabase(database);

  response.json({
    filename: `${resource.id}.md`,
    content: `# ${resource.title}\n\n${resource.summary}\n\n## 标签\n\n${resource.tags.map((tag) => `- ${tag}`).join('\n')}\n\n更新日期：${resource.updatedAt}\n`
  });
});

app.post('/api/desktop/handshake', (request, response) => {
  const parsed = handshakeSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: 'invalid handshake payload', issues: parsed.error.flatten() });
    return;
  }

  response.json(planDesktopSync(database.assets, parsed.data));
});

app.listen(port, '127.0.0.1', () => {
  console.log(`ZhiYiQuant ecosystem API listening on http://127.0.0.1:${port}`);
});
