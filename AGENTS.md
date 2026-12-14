# tiny-transit (3D 玩具城市巴士与地铁)

## 项目定位
- 面向 3~6 岁儿童（重点适配 iPad Safari 与触控平板）的 Three.js 3D 特技玩具车乐园小游戏（参考《Toca Cars》爽快感）。
- 核心玩法：宽阔 3D 玩具草坪与公路、自由摇杆驾驶 + 转弯侧倾与挤压弹跳手感、3 座彩虹跳台自动飞天、5 个空中彩虹圆环、保龄球/积木塔/气球撞飞物理与一键还原、小鸭池塘水花、喷射加速与 4 种趣味车型换装。
- 技术栈：React 19 + TypeScript + Vite 8 + Three.js + Tailwind CSS 4 + `vite-plugin-pwa` + Vitest + `oxlint`。

## 目录结构
- `src/game/`：特技物理状态机（惯性、侧倾、跳跃、飞行高度弹簧、水塘/跳台/圆环判定）与玩具音效合成器
- `src/components/CityScene3D.tsx`：Three.js 3D 玩具乐园渲染层（粒子池拖尾与爆裂、可撞飞积木/保龄球/气球物理、飞天机翼、镜头跟拍与微震）
- `src/components/VirtualJoystick.tsx`：跨鼠键与平板触控的虚拟方向摇杆
- `src/components/ControlHud.tsx` & `src/components/GarageModal.tsx`：无文字干扰的纯图标操作台与换装弹窗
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
