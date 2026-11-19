# Notes: TuShanNav 全栈改造

## Sources

### Source 1: 本地代码
- URL: (本地仓库)
- Key points:
  - Go 后端为单用户脚手架（Gin/Viper/Gorm/SQLite/JWT/Swagger），仅包含用户登录/改密/改用户名
  - 前端为 Vite + React 导航站点，所有数据使用 localStorage 持久化
  - static 目录用于静态资源服务，但仅有占位 HTML

## Synthesized Findings

### 项目结构
- 根目录：Go 后端脚手架（cmd/internal/...），web 为前端项目
- 后端已具备配置、日志、SQLite 初始化、JWT、静态目录路由
- 已有用户模型与 JWT 认证中间件，但无核心业务实体

### 前端功能与数据模型
- 核心实体：Category（id/name/icon/isPrivate）、Bookmark（id/title/url/desc/icon/categoryId/isPrivate/createdAt）
- 功能：分类/书签增删改、私有可见控制、搜索、导入/导出、主题/语言/背景、AI 设置与聊天
- 登录：仅密码校验（localStorage），登录后可见私有内容与管理面板

### 后端能力与缺口
- 仅有用户登录/改密/改用户名接口与 userCache
- 缺少业务实体（Category/Bookmark）与 CRUD API
- 认证仅用于用户接口，业务接口未实现

### 构建/容器/CI
- 仅 scripts/build.sh，LDFLAGS 模块路径与 APP 名称仍是模板值
- Dockerfile 仅在 scripts/dockerfile 下，CI 引用路径错误
- static 目录未对接前端构建产物

### 实施记录（新增）
- 新增后端状态模型与 API（/api/v1/state），前端改为服务端持久化，localStorage 仅保留主题/语言/背景/AI 设置/登录信息
- 前端构建产物输出到 `static/`，后端静态服务直接复用
- Docker 改为多阶段构建；SQLite 驱动切换为 `glebarez/sqlite` 以支持 CGO=0
- 修复 `--config` 指定路径不存在时默认配置不生效导致端口随机的问题（config.go 捕获 not-exist 并写入默认配置）
- 端点与容器验证已完成（登录/状态读写/改名改密）
- 移除前端 `index.html` 中不存在的 `/index.css` 引用，消除构建告警
