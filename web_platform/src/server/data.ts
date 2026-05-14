import type { EcosystemAsset, EcosystemOverview, ForumPost, ResourceItem } from '../shared/types';

export const seedAssets: EcosystemAsset[] = [
  {
    id: 'asset-dual-ma-cn-v1',
    title: 'A 股双均线趋势策略',
    summary: '面向日线趋势跟随的双均线参数化策略，适合进行本地回测、参数寻优和组合验证。',
    type: 'strategy',
    author: '智弈官方',
    authorLevel: 'official',
    version: '1.2.0',
    license: 'Apache-2.0',
    tags: ['趋势跟随', '参数化', 'A股', '日线'],
    markets: ['A股'],
    riskLevel: 'medium',
    auditStatus: 'verified',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'python-signal-provider',
      requires: ['pandas', 'numpy']
    },
    metrics: {
      annualReturn: 0.236,
      maxDrawdown: 0.118,
      sharpe: 1.42,
      winRate: 0.538,
      profitFactor: 1.74,
      sampleTrades: 182
    },
    downloads: 4218,
    favorites: 832,
    discussionCount: 74,
    createdAt: '2026-03-15T10:30:00.000Z',
    updatedAt: '2026-05-02T08:00:00.000Z',
    readme: '使用短长均线上下穿生成边缘触发信号，可继续调整窗口参数、交易周期和标的池。',
    files: ['manifest.json', 'strategy.py', 'params.schema.json', 'README.md']
  },
  {
    id: 'asset-rsi-rotation-v2',
    title: '跨品种 RSI 动量轮动',
    summary: '将 RSI 反转与截面动量结合，适合加密货币和 ETF 标的池的择强轮动研究。',
    type: 'strategy',
    author: 'QuantLab 南风',
    authorLevel: 'verified',
    version: '2.0.1',
    license: 'MIT',
    tags: ['截面动量', 'RSI', '轮动', 'ETF'],
    markets: ['Crypto', 'ETF', '美股'],
    riskLevel: 'high',
    auditStatus: 'verified',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'python-signal-provider',
      requires: ['pandas', 'numpy']
    },
    metrics: {
      annualReturn: 0.342,
      maxDrawdown: 0.214,
      sharpe: 1.71,
      winRate: 0.492,
      profitFactor: 1.91,
      sampleTrades: 316
    },
    downloads: 2890,
    favorites: 641,
    discussionCount: 119,
    createdAt: '2026-02-26T09:20:00.000Z',
    updatedAt: '2026-05-08T12:20:00.000Z',
    readme: '适合高波动标的池，需要结合手续费、滑点和仓位约束重新回测。',
    files: ['manifest.json', 'strategy.py', 'universe.sample.json', 'README.md']
  },
  {
    id: 'asset-macd-pressure-map',
    title: 'MACD 多周期压力图',
    summary: '指标包将 15m、1h、4h 的 MACD 状态映射为压力矩阵，用于图表叠加和趋势确认。',
    type: 'indicator',
    author: '指标工坊',
    authorLevel: 'verified',
    version: '1.4.3',
    license: 'Apache-2.0',
    tags: ['MACD', '多周期', '图表叠加'],
    markets: ['Crypto', '外汇', '期货'],
    riskLevel: 'low',
    auditStatus: 'verified',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'indicator-plot',
      requires: ['pandas']
    },
    metrics: {
      annualReturn: 0.121,
      maxDrawdown: 0.072,
      sharpe: 1.08,
      winRate: 0.566,
      profitFactor: 1.35,
      sampleTrades: 96
    },
    downloads: 6120,
    favorites: 1204,
    discussionCount: 45,
    createdAt: '2026-01-11T07:00:00.000Z',
    updatedAt: '2026-04-30T06:15:00.000Z',
    readme: '不直接生成交易指令，适合作为趋势状态辅助指标使用。',
    files: ['manifest.json', 'indicator.py', 'palette.json', 'README.md']
  },
  {
    id: 'asset-risk-parity-template',
    title: '风险平价研究模板',
    summary: '从数据清洗、相关性估计到权重约束的研究模板，帮助团队沉淀组合研究流程。',
    type: 'template',
    author: '智弈官方',
    authorLevel: 'official',
    version: '1.1.0',
    license: 'Apache-2.0',
    tags: ['组合', '风险平价', '研究模板'],
    markets: ['ETF', '期货', '美股'],
    riskLevel: 'medium',
    auditStatus: 'verified',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'research-template',
      requires: ['pandas', 'numpy']
    },
    metrics: {
      annualReturn: 0.184,
      maxDrawdown: 0.096,
      sharpe: 1.38,
      winRate: 0.601,
      profitFactor: 1.52,
      sampleTrades: 64
    },
    downloads: 1756,
    favorites: 390,
    discussionCount: 28,
    createdAt: '2026-04-04T11:00:00.000Z',
    updatedAt: '2026-05-05T13:30:00.000Z',
    readme: '模板侧重研究流程，不替代用户本地资产和交易账户配置。',
    files: ['manifest.json', 'notebook.md', 'portfolio.schema.json', 'README.md']
  },
  {
    id: 'asset-exchange-symbol-cleaner',
    title: '交易所标的清洗适配器',
    summary: '统一 Binance、OKX、Bybit、KuCoin 的永续合约命名，用于构建标准化标的池。',
    type: 'connector',
    author: '社区维护组',
    authorLevel: 'community',
    version: '0.9.7',
    license: 'MIT',
    tags: ['交易所', '标的池', '数据适配'],
    markets: ['Crypto'],
    riskLevel: 'low',
    auditStatus: 'reviewing',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'data-adapter',
      requires: ['requests']
    },
    metrics: {
      annualReturn: 0.071,
      maxDrawdown: 0.035,
      sharpe: 0.82,
      winRate: 0.57,
      profitFactor: 1.18,
      sampleTrades: 42
    },
    downloads: 980,
    favorites: 167,
    discussionCount: 17,
    createdAt: '2026-04-18T08:10:00.000Z',
    updatedAt: '2026-05-10T09:45:00.000Z',
    readme: '该适配器只处理符号和元数据，不接触 API Key，也不直接发送交易请求。',
    files: ['manifest.json', 'adapter.py', 'symbols.mapping.json', 'README.md']
  },
  {
    id: 'asset-cn-factor-dataset',
    title: 'A 股因子样例数据集',
    summary: '用于教学和策略验证的脱敏因子样例，覆盖动量、波动率、成交量和估值类字段。',
    type: 'dataset',
    author: '数据开放计划',
    authorLevel: 'verified',
    version: '1.0.2',
    license: 'CC-BY-4.0',
    tags: ['因子', '数据集', '教学'],
    markets: ['A股'],
    riskLevel: 'low',
    auditStatus: 'community',
    compatibility: {
      desktopMinVersion: '1.0.4',
      protocol: 'zyq-asset-v1',
      engine: 'data-adapter',
      requires: []
    },
    metrics: {
      annualReturn: 0.092,
      maxDrawdown: 0.041,
      sharpe: 0.94,
      winRate: 0.516,
      profitFactor: 1.12,
      sampleTrades: 0
    },
    downloads: 2404,
    favorites: 508,
    discussionCount: 33,
    createdAt: '2026-03-30T10:05:00.000Z',
    updatedAt: '2026-05-01T16:40:00.000Z',
    readme: '仅用于研究教学和样例验证，不作为实盘交易数据源。',
    files: ['manifest.json', 'factors.parquet', 'fields.json', 'README.md']
  }
];

export const seedForumPosts: ForumPost[] = [
  {
    id: 'post-001',
    title: '双均线策略如何避免震荡行情连续止损？',
    author: '回测小周',
    channel: '策略讨论',
    tags: ['趋势跟随', '风控', '参数优化'],
    replies: 28,
    views: 1482,
    heat: 93,
    solved: true,
    excerpt: '我在沪深 300 日线回测里遇到横盘期连续止损，想讨论是否应该加入 ATR 过滤或波动率开关。',
    createdAt: '2026-05-11T09:30:00.000Z'
  },
  {
    id: 'post-002',
    title: '分享一个多交易所永续合约标的池命名实践',
    author: '社区维护组',
    channel: '资源互助',
    tags: ['Crypto', '交易所', '数据适配'],
    replies: 16,
    views: 986,
    heat: 74,
    solved: false,
    excerpt: '目前已经覆盖 Binance、OKX、Bybit 和 KuCoin，希望大家补充异常 symbol 的映射规则。',
    createdAt: '2026-05-10T13:10:00.000Z'
  },
  {
    id: 'post-003',
    title: '实盘复盘：轮动策略在高波动周的仓位降速',
    author: 'QuantLab 南风',
    channel: '实盘复盘',
    tags: ['轮动', '仓位', '复盘'],
    replies: 35,
    views: 2230,
    heat: 108,
    solved: false,
    excerpt: '记录一次高波动环境下的信号延迟、仓位衰减和止盈移动逻辑调整。',
    createdAt: '2026-05-09T20:00:00.000Z'
  },
  {
    id: 'post-004',
    title: '生态资产包签名规范草案 v1',
    author: '智弈官方',
    channel: '公告',
    tags: ['资产包', '签名', '安全'],
    replies: 12,
    views: 1208,
    heat: 81,
    solved: true,
    excerpt: '草案定义 manifest、checksum、最低版本、权限声明和人工审核字段。',
    createdAt: '2026-05-08T11:00:00.000Z'
  }
];

export const seedResources: ResourceItem[] = [
  {
    id: 'resource-strategy-guide',
    title: 'Python 策略开发指南',
    kind: 'guide',
    owner: '智弈官方',
    summary: '解释 Signal Provider 模式、df 输入、buy/sell 边缘触发和 output 绘图结构。',
    tags: ['入门', '策略', 'Python'],
    downloads: 5120,
    updatedAt: '2026-05-03T08:00:00.000Z'
  },
  {
    id: 'resource-backtest-checklist',
    title: '回测可信度检查清单',
    kind: 'toolkit',
    owner: '策略审核组',
    summary: '覆盖未来函数、样本长度、手续费、滑点、停牌、参数过拟合和样本外验证。',
    tags: ['回测', '审核', '风控'],
    downloads: 2106,
    updatedAt: '2026-05-06T10:00:00.000Z'
  },
  {
    id: 'resource-factor-demo',
    title: '因子研究 Notebook 模板',
    kind: 'notebook',
    owner: '数据开放计划',
    summary: '用样例数据完成因子 IC、分层收益、换手率和组合约束分析。',
    tags: ['因子', 'Notebook', '教学'],
    downloads: 1744,
    updatedAt: '2026-04-28T12:45:00.000Z'
  },
  {
    id: 'resource-desktop-bridge',
    title: '客户端资产安装指南',
    kind: 'guide',
    owner: '智弈官方',
    summary: '定义 zyq-asset-v1 manifest、安装意图、权限声明和兼容性字段。',
    tags: ['桌面桥接', 'manifest', '生态协议'],
    downloads: 1328,
    updatedAt: '2026-05-09T15:00:00.000Z'
  }
];

export const seedOverview: EcosystemOverview = {
  assets: seedAssets.length,
  verifiedAssets: seedAssets.filter((item) => item.auditStatus === 'verified').length,
  forumPosts: seedForumPosts.length,
  resources: seedResources.length,
  activeDesktopClients: 324,
  weeklyInstalls: 1860,
  topMarkets: [
    { name: 'Crypto', assets: 3, installs: 4920 },
    { name: 'A股', assets: 2, installs: 6622 },
    { name: 'ETF', assets: 2, installs: 2146 },
    { name: '美股', assets: 2, installs: 1918 }
  ],
  syncPipeline: [
    {
      name: '资产包 manifest',
      status: 'stable',
      description: '生成签名清单，客户端只安装标准化资产，不执行未知权限。'
    },
    {
      name: '桌面安装意图',
      status: 'stable',
      description: '返回 zhiyiquant:// 安装链接，客户端确认后写入本地资产库。'
    },
    {
      name: '云端收藏与版本提醒',
      status: 'reviewing',
      description: '只同步资产元数据、收藏和版本，不同步账户、API Key 或实盘持仓。'
    },
    {
      name: '策略实盘榜单',
      status: 'planned',
      description: '后续通过用户主动发布的脱敏绩效构建社区榜单。'
    }
  ]
};
