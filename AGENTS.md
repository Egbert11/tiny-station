# tiny-station (小小站长 · 城市地铁与公交)

## 项目定位
- 面向喜爱地铁公交线路、对站名认字和不同城市地理充满兴趣的儿童（适配 iPad Safari 与触控平板）。
- 核心玩法：6 座城市（深圳、广州、北京、上海、香港、成都）真实涂装地铁线与明星公交线；2.5D 轨道站台与屏蔽门滑开动画 + 车厢动态 LED 闪灯线路图 + 换乘站一线切换 + 小乘客认字找站任务 + 有声城市站名认字图鉴与听音找字小游戏。
- 技术栈：React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + `canvas-confetti` + `vite-plugin-pwa` + Vitest + `oxlint`。

## 目录结构
- `src/data/cities.ts`：6 座城市真实地铁/公交线路数据（线路色、站名汉字、拼音、英文、地标、趣味小百科与换乘映射）
- `src/game/`：列车/公交运行状态机（区间移动、对齐进站、屏蔽门开关、双向折返、换乘、认字乘客送达）
- `src/utils/audio.ts`：真实地铁/公交叮咚报站提示音 + 普通话/英文/粤语（广深港可选）语音播报
- `src/components/`：
  - `TransitStage.tsx`：2.5D 列车/巴士动态驶入站台、玻璃屏蔽门/车门滑开、城市地标天际线与站台大汉字牌
  - `DynamicLedStrip.tsx`：车厢顶部真实动态闪灯线路图（支持点站名朗读与换乘站直切）
  - `DriverConsole.tsx`：简洁拟物推进杆、屏蔽门按钮、报站喇叭与小乘客问路卡
  - `StationAtlas.tsx`：全城市有声线路认字图鉴 + 听音找站牌小游戏
  - `CityLineDrawer.tsx`：城市与地铁/公交线路选择面板
- `.github/workflows/deploy.yml`：推送 `main` 后自动执行 `test -> lint -> build -> SSH/tar 部署 dist/`

## 常用命令
- 安装依赖：`npm install`
- 本地开发：`npm run dev -- --host`
- 单元测试：`npm test`（Vitest）
- 代码检查：`npm run lint`（`oxlint`）
- 生产构建：`npm run build`（`tsc -b && vite build`）

## 本项目约定与已知坑点
- **构建门禁**：每次提交前必须确保 `npm test`、`npm run lint`、`npm run build` 全部通过。
- **语音播报**：iPad Safari 下 `speechSynthesis` 和 `AudioContext` 需由用户点击按钮触发激活。
- **站名数据准确性**：所有城市线路色、站名汉字与换乘关系均需保持真实准确，方便小朋友建立正确地理与识字认知。
- **部署安全**：腾讯云服务器信息全走 GitHub Secrets（`SERVER_HOST` / `SERVER_PORT` / `SERVER_USER` / `SERVER_SSH_KEY` / `SERVER_DEPLOY_PATH`），严禁写入仓库。
