# Tiny Station · 小小站长

面向地铁公交迷与识字期儿童的城市轨道与公交探索应用：支持 **深圳、广州、北京、上海、香港、成都** 6 座城市的真实配色地铁线与特色公交线，结合 2.5D 进站屏蔽门动画、车厢动态 LED 线路图、双语/粤语报站、换乘体验与有声站名认字图鉴。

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
