# 流光 · 短视频应用

React 19 + TypeScript + Vite 前端，NestJS 11 + Prisma 6 + MySQL 8 后端。支持游客浏览、邮箱/手机号/微信登录、7 天 PRO 试用、云端互动数据与观看进度同步；未配置外部服务时可使用开发验证码。

## 一键 Docker 启动

要求 Docker Engine / Docker Desktop 与 Docker Compose v2。

```bash
cp .env.example .env
# 首次部署至少修改 JWT_ACCESS_SECRET、JWT_REFRESH_SECRET 和数据库密码
npm run docker:up
```

打开 <http://localhost:8080>。

- Web：Nginx 提供生产静态文件，并同源代理 `/v1` 到 API。
- API：<http://127.0.0.1:3000/v1/health>。
- MySQL：仅映射到本机 `127.0.0.1:3306`。
- 启动顺序：MySQL 健康检查通过 → API 执行 `prisma migrate deploy` → API 健康检查通过 → Web 接收流量。
- MySQL 数据卷固定为 `liuguang_liuguang_mysql_data`，`docker compose down`、重建容器和升级镜像都不会删除数据。

```bash
npm run docker:logs     # 查看全部日志
npm run docker:down     # 停止并保留数据卷
docker compose down -v  # 危险：同时删除 MySQL 数据卷
```

可选体验账号（仅隔离演示环境）：

```bash
npm run docker:seed
# demo@liuguang.local / liuguang123
```

`docker:seed` 会显式允许写入演示账号；容器常规启动不会自动 seed。也可在 `.env` 设置 `RUN_DB_SEED=true` 与 `ALLOW_DEMO_SEED=true`，启动时执行幂等 seed。

如修改了 `.env` 中已有 MySQL 的密码，还需在 MySQL 内同步修改账号密码；仅修改环境变量不会更新已初始化的数据卷。

## 本机开发

```bash
npm install
npm run setup           # 从 .env.example 创建根目录及 apps/api/.env（已存在则保留）
npm run db:up           # 启动 MySQL，数据持久化到命名卷
npm run db:migrate      # 首次或有新迁移时执行；需要影子库权限
npm run db:seed         # 可选：写入体验账号
npm run dev             # 同时启动 Web 5173 与 API 3000
```

打开 <http://127.0.0.1:5173>。Vite 将 `/v1` 代理到 `http://127.0.0.1:3000`，也可通过 `VITE_API_PROXY` 修改代理目标。

```bash
npm run build           # shared + API + Web 生产构建
npm run typecheck
npm run db:deploy       # 仅应用已有迁移，不创建影子库
npm run db:studio
```

Prisma 影子库授权脚本位于 `docker/mysql/init/01-dev-shadow-db.sql`，只会在空数据卷首次初始化时执行。已有数据卷若执行 `db:migrate` 报 `P3014/P1010`，可手动执行一次：

```bash
docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD"' \
  < docker/mysql/init/01-dev-shadow-db.sql
```

该授权仅用于本地开发。正式环境建议使用最小权限账号，并只执行 `prisma migrate deploy`。

## 环境变量

根目录 `.env` 供 Docker Compose 使用；`apps/api/.env` 供本机 NestJS 开发使用，两者均已被 Git 忽略。模板见 `.env.example` 和 `apps/api/.env.example`。

关键配置：

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | 本机开发连接，默认 `127.0.0.1:3306` |
| `DOCKER_DATABASE_URL` | 可选，覆盖容器连接；默认通过 `mysql:3306` 连接 Compose 数据库 |
| `WEB_PORT` / `WEB_BIND_HOST` | Docker Web 端口与监听地址，默认 `8080`、`0.0.0.0` |
| `WEB_ORIGIN` | 允许的浏览器来源，多个地址用逗号分隔 |
| `API_PUBLIC_URL` | 微信网页授权回调使用的公开入口；默认 `http://localhost:8080` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | 必须替换为足够长的随机密钥 |
| `AUTH_DEV_CODE` | 非生产环境且未配置短信/邮件服务时返回的开发验证码，默认 `123456` |
| `AUTH_ENABLE_DEV_LOGIN` | 非生产环境微信开发登录开关；Docker 生产模式默认关闭 |
| `SMTP_*` / `ALIYUN_SMS_*` | 真实邮件、短信服务商配置 |
| `WECHAT_WEB_APP_ID/SECRET` | 微信开放平台网站应用扫码登录 |
| `WECHAT_MINI_APP_ID/SECRET` | 微信小程序登录 |

生产环境不会返回开发验证码，也不能使用微信开发登录。接入真实微信时，需在微信后台配置授权回调域，并将 `API_PUBLIC_URL`、`WEB_ORIGIN` 改为实际 HTTPS 域名；refresh token 不会出现在微信回调 URL 中。

## 数据与同步

- 游客点赞、收藏、关注、历史、资料等保存在浏览器 localStorage。
- 首次游客登录会将当前媒体库和游客资料合并到云端；退出后恢复游客备份。
- 直接切换账户会加载新账户数据，不把上一个账户的互动记录合并进去。
- 已登录状态优先以云端媒体库为准，编辑后防抖自动保存；网络失败时保留本机界面并可重试。
- 观看进度以秒保存，再次打开同一视频时从上次位置续播；片尾附近不强制恢复。
- 评论和通知已读目前仍只保存在当前浏览器。
- 会员开通、续费和支付尚未接入，套餐接口保持 `purchasable: false`，不会模拟支付成功。

## 测试脚本

API 冒烟测试会注册多个临时测试用户并写入开发数据库，请勿对生产环境执行：

```bash
node scripts/api-smoke.mjs
# 可选：API_BASE=http://127.0.0.1:8080/v1
```

`scripts/browser-smoke.mjs` 通过本机 Edge CDP（`127.0.0.1:9222`）验证游客合并、注册、资料、会员、续播、账户隔离和移动布局。可用 `WEB_BASE=http://127.0.0.1:8080/` 切换到 Docker 生产页面。

## 目录

```text
apps/web/                 React 前端、Nginx 静态站点
apps/api/                 NestJS、Prisma schema、迁移与 seed
packages/shared/          前后端共享类型和会员权益
docker/nginx/             Web 反向代理配置
docker/api/               迁移与启动入口
docker/mysql/init/        仅首次初始化执行的开发授权
Dockerfile.api/.web       多阶段生产镜像
docker-compose.yml        MySQL + API + Web 完整编排
```

## 素材

视频与封面来自 Mixkit 免费授权素材，仅用于界面演示，并非 Seedance 生成。各视频的原始素材页面可在播放弹窗的“素材来源”中查看。
