# 智弈量化

智弈量化是一个以 `Tauri 2` 为桌面主框架的本地优先量化工作台。

本仓库已新增独立的 `Web 生态平台` 原型，用于承载策略资产市场、研究论坛、资源库与桌面端资产桥接。桌面端继续负责本地研究、回测和交易执行，Web 端负责协作、分发、审核、评分和非敏感元数据同步。

V1 版本只面向单人本地使用，核心工作流包括：

- 行情搜索、自选、图表与技术分析
- AI 分析与分析历史
- 自定义指标、参数化指标、回测与回测历史
- 策略创建、策略运行与交易助手
- 组合持仓、价格同步、预警与监控
- 本地设置、账户资料与密码管理

当前技术栈：

- `Tauri 2`
- `Vue 2 + Ant Design Vue`
- `Python` 专业引擎
- `SQLite`

## 目录结构

```text
ZhiYiQuant/
├─ src-tauri/          # Tauri 2 桌面宿主
├─ zhiyiquant_vue/     # 桌面前端
├─ backend_api_python/ # 本地 Python 引擎
├─ web_platform/       # Web 生态平台原型
└─ docs/               # V1 文档与 V2 规划
```

## 本地开发

```bash
cd zhiyiquant_vue
npm install
npm run serve
```

```bash
cd src-tauri
cargo tauri dev
```

### Web 生态平台

```bash
cd web_platform
npm install
npm run dev
```

- Web：http://127.0.0.1:5174
- API：http://127.0.0.1:5057

## 打包 Windows 安装包

```bash
cd zhiyiquant_vue
npm run build

cd ../backend_api_python
python scripts/build_sidecar.py

cd ../src-tauri
cargo tauri build --bundles msi
```

## 当前边界

V1 仓库只承载个人桌面产品，聚焦本地研究、分析、策略执行与资产管理。

未来生态能力请见 [docs/V2_DESKTOP_ECOSYSTEM_PLAN.md](docs/V2_DESKTOP_ECOSYSTEM_PLAN.md)。
