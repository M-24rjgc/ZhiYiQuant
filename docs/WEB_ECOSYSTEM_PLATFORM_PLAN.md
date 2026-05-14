# 智弈量化 Web 生态平台规划

## 1. 定位

现有桌面端继续作为本地优先的量化工作台，负责行情研究、指标分析、回测、策略运行、交易助手、组合和账户配置。Web 平台不复制桌面端能力，而是建设围绕桌面端的生态：

- 策略、指标、模板、数据适配器的资产市场
- 用户论坛、复盘讨论、资源互助和公告
- 资产审核、评分、版本、签名和兼容性校验
- 桌面端导入、升级提醒、收藏同步和非敏感元数据同步
- 官方教程、Notebook、数据样例和回测可信度工具包

核心边界：Web 端不保存交易 API Key、不保存本地实盘持仓、不远程执行交易策略；桌面端只接收用户确认后的标准化资产包。

## 2. 平台模块

### 2.1 生态总览

- 展示资产数量、验证资产、论坛热度、资源下载、桌面活跃客户端
- 展示市场热度、同步管线和社区讨论趋势
- 面向比赛演示时可以解释“桌面产品 + Web 生态”的完整闭环

### 2.2 策略资产市场

资产类型：

- `strategy`：Python 信号策略，导入桌面端做本地回测和运行
- `indicator`：指标绘图包，用于桌面端图表叠加
- `template`：研究流程模板、组合研究模板
- `dataset`：教学或脱敏样例数据
- `connector`：交易所标的、公共行情元数据等适配器

每个资产包包含：

- `manifest.json`
- 源文件或资源文件
- `params.schema.json` 或适配 schema
- `README.md`
- 版本号、许可证、最低桌面端版本、权限声明、checksum

### 2.3 研究论坛

频道：

- 策略讨论
- 指标研究
- 实盘复盘
- 资源互助
- 官方公告

论坛内容会反向影响资产评分，例如讨论热度、是否有已解决问题、审核反馈和社区复盘。

### 2.4 资源库

资源方向：

- Python 策略开发指南
- 回测可信度检查清单
- 因子研究 Notebook 模板
- 桌面端资产导入协议说明
- 数据样例和标的池模板

### 2.5 桌面桥接

桥接流程：

1. Web 端生成资产 `manifest`
2. Web 端生成 `zhiyiquant://asset/install?...` 深链
3. 桌面端收到 deep link 后展示权限、checksum、版本要求
4. 用户确认后导入本地资产库
5. 桌面端在本地运行回测、分析和交易执行

同步内容只包含：

- 已安装资产 ID 和版本
- 用户收藏
- 资产更新提醒
- 市场和风险偏好

不同步：

- 交易 API Key
- 实盘账户、持仓和订单
- 本地策略源码，除非用户主动发布为资产包

## 3. 技术架构

当前实现位于 `web_platform/`：

```text
web_platform/
├─ src/client/      # React + Vite 前端工作台
├─ src/server/      # Express API、评分算法、同步协议
├─ src/shared/      # 前后端共享类型
├─ data/            # 本地 JSON 持久化演示库
└─ public/          # 品牌资产
```

本地开发默认端口：

- Web：`http://127.0.0.1:5174`
- API：`http://127.0.0.1:5057`

推荐正式版架构：

- 前端：React / Vue 3 + TypeScript，组件化生态工作台
- 后端：Node.js NestJS 或 Python FastAPI
- 数据库：PostgreSQL，存资产、用户、论坛、审核、版本记录
- 缓存：Redis，存排行榜、热度和搜索缓存
- 搜索：Meilisearch 或 OpenSearch，支撑策略/帖子/资源搜索
- 对象存储：S3/R2/OSS，存资产包文件和资源附件
- 队列：BullMQ/Celery，做资产审核、checksum、静态扫描、通知
- 鉴权：JWT + OAuth，可扩展 GitHub 登录
- 审计：所有资产发布、版本变更和审核操作写入 audit log

## 4. 核心算法

### 4.1 资产综合评分

评分输入：

- 回测表现：年化、最大回撤、Sharpe、胜率、盈亏比
- 样本可信度：交易次数、更新时间
- 社区表现：下载、收藏、讨论数
- 审核状态：官方验证、审核中、社区校验、未通过
- 风险等级：低、中、高、实验
- 作者等级：官方、认证作者、社区作者

当前实现：

```text
score = performance + social + audit + sampleConfidence + freshness + authorBoost - riskPenalty
```

该评分只做生态排序，不代表投资建议。桌面端仍需要用户本地回测和风险确认。

### 4.2 推荐排序

推荐输入：

- 用户偏好市场
- 用户风险偏好
- 用户关注标签
- 桌面端版本兼容性
- 已安装资产列表

输出：

- 推荐更新
- 不兼容资产及原因
- 隐私边界说明

### 4.3 桌面兼容性校验

使用语义版本比较：

- `desktopVersion >= asset.compatibility.desktopMinVersion` 才能推荐安装
- Web 端生成 `manifest`
- 桌面端二次校验 checksum 和权限

## 5. API 设计

当前演示 API：

- `GET /api/overview`
- `GET /api/assets`
- `GET /api/assets/:id`
- `POST /api/assets`
- `POST /api/assets/:id/install-intent`
- `GET /api/recommendations`
- `GET /api/forum`
- `POST /api/forum`
- `GET /api/resources`
- `POST /api/desktop/handshake`

后续正式版需要补充：

- 用户注册、登录、个人主页
- 资产上传、版本发布、撤回、审核
- 评论、点赞、收藏、关注
- 通知中心
- 管理后台
- 资产包下载签名和 CDN 分发
- 桌面端 OAuth 设备码绑定

## 6. 比赛展示故事线

1. 展示桌面端：本地行情、策略、回测、交易助手
2. 展示 Web 生态平台：策略市场、论坛、资源库、同步桥接
3. 从 Web 市场选择一个策略，生成桌面导入意图
4. 解释 manifest、checksum、最低桌面版本和权限声明
5. 模拟桌面握手：Web 返回兼容推荐和隐私边界
6. 说明正式版如何扩展审核、榜单、搜索、用户体系和对象存储

这样项目从“单机软件”升级为“桌面端 + Web 生态”的完整软件赛道作品。
