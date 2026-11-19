# TuShanNav 交付说明

## 变更摘要
- 后端新增导航状态持久化（Category/Bookmark）与 `/api/v1/state` API，支持公私内容区分
- 前端改为全量使用后端持久化，localStorage 仅保留主题/语言/背景/AI 设置与登录信息
- 前端登录改为“用户名 + 密码”，管理面板改为调用后端改名/改密
- 构建流程优化：Vite 构建产物自动输出至 `static/`
- Docker 多阶段构建可用，SQLite 驱动替换为 `glebarez/sqlite` 以支持 CGO=0
- 修复 `--config` 路径不存在导致默认配置不生效的问题，容器端口稳定为 8080
- 新增 CI：前端构建 + Go 单测覆盖率门槛 70%

## 架构与方案
- 数据模型：Category/Bookmark 持久化到 SQLite；State 作为聚合读写
- API 设计：
  - `GET /api/v1/state`（可选 token，未登录仅返回公开数据）
  - `PUT /api/v1/state`（需登录，保存全量状态）
  - `POST /api/v1/user/login`、`POST /api/v1/user/change-username`、`POST /api/v1/user/change-password`、`GET /api/v1/user/me`
- 静态资源：后端静态中间件直接服务 `static/` 目录

## 使用与运维
- 默认用户：`admin / admin`
- 本地运行：
  - 前端：`cd web && npm install && npm run dev`
  - 后端：`go run . start`（或 `./tushannav start`）
- 构建发布：`npm run build`（产物落在 `static/`）
- Docker：`docker build -t tushannav:local .`

## 测试结果
- 前端构建：`npm run build` 成功（chunk 过大告警）
- 后端单测：`go test ./... -coverprofile=coverage.out`，总覆盖率 `74.9%`
- 容器验证：`docker build`/`docker run` 通过；端点登录、状态读写、改名改密验证通过
