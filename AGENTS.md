# tiny-transit (3D 玩具城市巴士与地铁)

## 项目定位
- 面向 3~6 岁儿童的《熊猫博士巴士司机（Dr. Panda Bus Driver）》风格 Three.js 3D 第一视角驾驶模拟玩具（适配 iPad Safari 与触控平板）。
- 核心玩法：第一人称巴士驾驶室透视（带 3D 挡风玻璃边框与真实摆动雨刮器）+ 拟物玩具仪表盘（可旋转方向盘、油门/刹车踏板、车门开关拉杆、油表、雨刮/车灯开关），沿小镇闭环公路接送动物乘客，并体验加油站加油、泥坑与洗车房搓泡泡、放下跨河吊桥、斑马线按喇叭逗小鸭以及彩蛋飞天开关。
- 技术栈：React 19 + TypeScript + Vite 8 + Three.js + Tailwind CSS 4 + `vite-plugin-pwa` + Vitest + `oxlint`。

## 目录结构
- `public/models/`：Kenney CC0 卡通 3D `.glb` 模型与配套 `Textures/colormap.png`（动物乘客、车辆、小镇建筑、路灯与树木）
- `src/game/`：巴士环线驾驶物理、乘客上下车与目的地系统、加油/洗车/吊桥/斑马线事件状态机及合成音效/收音机旋律
- `src/components/CityScene3D.tsx`：Three.js 驾驶室第一视角 3D 场景（加载真实 `.glb` 动物与建筑、旋转毛刷洗车房、跨河升降吊桥、3D 双雨刮）
- `src/components/SteeringWheel.tsx`：可拖拽旋转方向盘 + 中心熊猫鸣笛键
- `src/components/GasPumpOverlay.tsx` / `FoamWashCanvas.tsx` / `BridgeLeverOverlay.tsx`：近景手势拖拽加油枪、屏幕手擦泡泡洗车、下拉式吊桥拉杆
- `src/components/DashboardHud.tsx`：拟物巴士仪表盘与后视镜乘客席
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
