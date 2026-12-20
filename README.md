# Tiny Station · 广州公交 327 路模拟驾驶

当前版本为「广州公交 327 路模拟驾驶」（萝岗香雪 ⇄ 长岭居，纯电动公交车，Three.js 3D 场景）。

- 去程 / 返程各 23 站配置
- 嵌入 WGS84 OSM 道路参考快照（2026-12-07，仅作游戏演示，不可据此乘车）与可折叠实时导航地图
- 三语报站（粤语 / 普通话 / 英文）
- 晴天午后 / 黄昏晚高峰 / 岭南雷阵雨天气、雨刮器与湿滑路面效果
- 键鼠与触控按钮操作、港湾停靠、红绿灯与 AI 车流、服务安全分结算

## 本地运行

```bash
npm install
npm run dev -- --host
```

## 校验与构建

```bash
npm test
npm run lint
npm run build
```

## 腾讯云自动部署

推送到 `main` 分支后由 `.github/workflows/deploy.yml` 自动构建 `dist/` 并通过 SSH 部署到服务器。需在 GitHub Repository Secrets 中配置：
- `SERVER_HOST`
- `SERVER_PORT`（可选，默认 `22`）
- `SERVER_USER`
- `SERVER_SSH_KEY`
- `SERVER_DEPLOY_PATH`

## 396 路与路线选择
- 发车前选择 327 / 396 路，方向、站牌、车身路号、三语报站、导航与结算随路线切换。
- `src/routes396.js`：396 去程 29 站、返程 28 站及英文站名，包含彩频路/玉树新村口、黄埔军校小学等方向差异。
- 396 道路和里程为游戏示意，不显示 WGS84 坐标；327 保留原 OSM 数据。
- 站序核对：2026-12-20，https://m.modiauto.com.cn/cx/bus_693.html 和 https://www.modiauto.com.cn/cx/bus_69938.html 。
