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

## 长岭居多线路（2026-12-20）
- 新增 333、327A、446 路，总计 5 条线路。`src/localRoutes.js` 存储各方向独立站序、来源和示意道路生成器。
- 333 使用 2026-07-11 调整后的大观路北至永和贤江线路，官方公告：https://jtj.gz.gov.cn/zwgg/ywgg/ggjt/gjxldzgg/content/post_10861894.html 。各方向站序来源见配置 `sources`。
- 333 去/返程 25/28 站，327A 为 31/31 站，446 为 25/26 站。333 返程两个华沙村站按来源保留为不同停靠点。
- 新线路道路、里程、站位均为游戏示意，英文站名为游戏译名，沿用粤普语音及英文字幕。

## iPad Safari 声音修复（2026-12-20）
- `src/audioSession.ts` 在用户手势中设置媒体 playback 会话，避免 Safari 默认 ambient 会话受静音模式影响；试听与返回前台时重新申请。
- 菜单和驾驶 HUD 提供试听/恢复声音入口及音频通道状态提示。状态 running 不等于扬声器实际可听，仍需真机核验音量及输出设备。
- `src/recordedVoice.ts` 优先播放 `public/voice/` 内置普通话片段，不依赖设备 TTS 或外部语音服务；失败时回退原浏览器语音。粤语及英文字幕保留。片段随 PWA 预缓存。
- Windows 重新生成录音：`powershell -ExecutionPolicy Bypass -File scripts/generate-voice.ps1`，需要 Microsoft Huihui Desktop 和 System.Speech；生成后的 WAV 已提交，部署无需 Windows。
- Safari 静音模式参考：https://bugs.webkit.org/show_bug.cgi?id=237322 。

## 夜60 路（2026-12-20）
- 新增永和总站（万科里享家）⇄ 联和总站（惠联路）①，去程31站、返程34站，总计6条可选路线。
- 去程含摇田河路中、新安路；返程含天鹿小区、联和路口、甘竹村口和布岭路等单向差异。来源：https://www.modiauto.com.cn/cx/bus_30976.html 、https://www.modiauto.com.cn/cx/bus_15459.html 。道路及里程为游戏示意。
- 新增路号及站名的普通话录音随站点打包，沿用 iPad 声音修复。音频生成器保留已有片段编号，仅生成缺少的文件，避免新增线路重排缓存路径。

## 328 路环线（2026-12-20）
- 新增天鹅谷总站经长岭居小学返回天鹅谷的单行向环线，34个停靠序号；重复站名保留不同停靠点，不生成虚构反向线路。总计7条可选线路。
- 以原30站环线站序叠加2026-08-26总站迁移及新增站点公告，新增天鹅中路（龙眼寨）、天鹅谷（鹅山经济社）双向停靠；游戏站序及里程仅供演示。
- 来源：https://www.modiauto.com.cn/cx/bus_39035.html 、https://jtj.gz.gov.cn/zwgg/ywgg/ggjt/gjxldzgg/content/post_10972091.html 、https://chelaile.net.cn/routes/guangzhou/328 。
- `createLocalGeo` 和菜单支持单行向 `loop` 配置，切入环线时重置此前的返程选择；所有新增站名附带离线普通话录音。

## 手机 HUD 布局（2026-12-20）
- 仪表盘使用明确高度与底部间距，字幕位置由仪表盘尺寸计算。小屏按钮自适应宽度，顶部信息和声音按钮分行；极窄屏/矮屏优先显示普通话字幕，保留完整语音。
- `scripts/check-hud-layout.cjs` 使用 Playwright 检查10种横竖屏尺寸下仪表盘、字幕、按钮、顶部信息的矩形重叠及裁切。需要安装 Playwright；可用 `NODE_PATH` 指向其 node_modules，用 `BROWSER_EXECUTABLE` 指定本机浏览器，再运行 `node scripts/check-hud-layout.cjs`。

[327 路离线城市场景、数据许可与复现说明](CITY327.md)
