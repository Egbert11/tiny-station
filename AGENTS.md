# tiny-transit (3D 玩具城市巴士与地铁)

## 项目定位
- 面向 3~6 岁儿童（重点适配 iPad Safari 与触控平板）的 Three.js 3D 双语城市公交与地铁启蒙小游戏。
- 核心玩法：半自动环线巡航 + 大按钮互动（开车/刹车、开关车门、中英双语报站、斑马线礼让小鸭子、雨天雨刮器与隧道车灯），在游戏中自然融入双语词汇、1~5 数感、颜色配对与基础交通安全。
- 技术栈：React 19 + TypeScript + Vite 8 + Three.js + Tailwind CSS 4 + `vite-plugin-pwa` + Vitest + `oxlint`。

## 目录结构
- `src/game/`：纯逻辑物理与事件状态机（自由驾驶、飞天模式、彩虹圆环、泥坑洗车、充电、灭火救援、吊桥道岔与双语语音音效）
- `src/components/CityScene3D.tsx`：Three.js 3D 玩具沙盘渲染层（射线点击彩蛋、可撞飞纸箱/雪糕筒、4 种可换装车型+机翼、天气光照）
- `src/components/VirtualJoystick.tsx`：跨鼠键与平板触控的虚拟方向摇杆
- `src/components/ControlHud.tsx` & `src/components/GarageModal.tsx`：极简 3 大按钮触控台与车库换装弹窗
- `public/icon.svg`：PWA 应用图标
- `.github/workflows/deploy.yml`：推送 `main` 后自动执行 `test -> lint -> build -> SSH/tar 部署 dist/`

## 常用命令
- 安装依赖：`npm install`
- 本地开发：`npm run dev -- --host`
- 单元测试：`npm test`（Vitest）
- 代码检查：`npm run lint`（`oxlint`）
- 生产构建：`npm run build`（`tsc -b && vite build`）

## 本项目约定与已知坑点
- **构建门禁**：每次提交前必须确保 `npm test`、`npm run lint`、`npm run build` 全部通过。
- **Three.js 生命周期**：`CityScene3D` 必须在卸载时完整清理 `requestAnimationFrame`、ResizeObserver/事件监听以及几何体/材质/Renderer，防止内存泄漏。
- **音频与触控限制**：iPad Safari 下 `AudioContext` 与 `speechSynthesis` 必须由用户首次点击按钮触发解锁。
- **部署安全**：腾讯云服务器信息全走 GitHub Secrets（`SERVER_HOST` / `SERVER_PORT` / `SERVER_USER` / `SERVER_SSH_KEY` / `SERVER_DEPLOY_PATH`），严禁写入仓库。
