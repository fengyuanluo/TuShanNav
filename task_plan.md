# Task Plan: TuShanNav 全栈改造与交付

## Goal
将现有 Go 单用户手脚架与 web 前端导航项目整合为完整可运行的 Web 应用，数据持久化到后端，构建/容器/CI 流程可用且覆盖测试指标。

## Phases
- [x] Phase 1: 计划与现状梳理
- [x] Phase 2: 研究与上下文收集
- [x] Phase 3: 设计与实现改造
- [x] Phase 4: 构建、测试与交付

## Key Questions
1. 现有 Go 手脚架的模块边界、数据层与 API 结构如何？
2. web 前端当前的数据模型、功能清单与 localStorage 使用范围是什么？
3. 需要持久化的业务实体与 API 设计如何与现有前端对齐？
4. 构建产物与静态资源发布流程目前如何，缺口在哪里？
5. Docker 与 GitHub Actions 当前状态、缺失环节与最佳落地方案是什么？

## Decisions Made
- 选择 `TuShanNav` 作为目标仓库：包含 Go 手脚架与 `web` 目录。

## Errors Encountered
- Docker 容器运行时端口不通：`--config` 指定路径不存在导致配置未加载并随机端口，已在 `conf.Load` 中兼容 not-exist 并写入默认配置。

## Status
**Completed** - 改造、构建、容器与测试完成
