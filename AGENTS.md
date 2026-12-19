# tiny-station (小小站长 · 广州公交 327 路模拟驾驶)

## 项目定位
- 当前版本已切换为「广州公交 327 路模拟驾驶」（萝岗香雪 ⇄ 长岭居，纯电动公交车，Three.js 3D 场景）。
- 核心特性：去程/返程 23 站配置、嵌入 WGS84 OSM 道路参考快照与可折叠导航地图、三语报站（粤语/普通话/英文）、晴天/黄昏/雷阵雨天气与雨刮系统、AI 车流与红绿灯、港湾停靠与服务安全分结算、键鼠与触控按钮操作。
- 技术栈：Vite 8 + TypeScript + Three.js (`0.160.0`) + `vite-plugin-pwa` + Vitest + `oxlint`。

## 目录结构
- `index.html`：主页面结构、样式、开始菜单、HUD 与结算界面
- `src/main.ts`：Vite 入口，引入 `src/bus327.js`
- `src/bus327.js`：327 路 3D 模拟驾驶完整逻辑与嵌入 WGS84 线路快照（本地打包 Three.js，不依赖外部 CDN importmap）
- `src/bus327.d.ts`：`./bus327.js` 的 TypeScript 模块声明
- `src/bus327.test.ts`：页面与核心资源集成校验测试
- `.github/workflows/deploy.yml`：推送 `main` 后自动执行 `test -> lint -> build -> SSH/tar 部署 dist/`

## 常用命令
- 安装依赖：`npm install`
- 本地开发：`npm run dev -- --host`
- 单元测试：`npm test`（Vitest）
- 代码检查：`npm run lint`（`oxlint`）
- 生产构建：`npm run build`（`tsc -b && vite build`）

## 本项目约定与已知坑点
- **构建门禁**：每次提交前必须确保 `npm test`、`npm run lint`、`npm run build` 全部通过。
- **数据来源声明**：线路参考使用嵌入的 WGS84 OSM 快照（2026-12-07），仅作游戏演示，不可据此乘车。
- **部署安全**：服务器信息全走 GitHub Secrets（`SERVER_HOST` / `SERVER_PORT` / `SERVER_USER` / `SERVER_SSH_KEY` / `SERVER_DEPLOY_PATH`），严禁写入仓库。
