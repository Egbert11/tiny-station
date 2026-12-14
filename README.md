# Tiny Transit

面向 3~6 岁儿童的 Three.js 3D 双语城市公交与地铁启蒙小游戏，参考 `flip-boo` 的 PWA 与腾讯云自动部署架构构建。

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
