# 智慧巡检管理系统（Web 原型）

面向智慧物联巡检场景的高保真 Web 原型，覆盖工作台、视频广场、告警中心、呼叫中心、设备管理、定位看护、智慧巡检、云广播、能耗管理、人流统计、系统管理与数据大屏等模块，用于产品方案演示与交互评审。

## 技术栈

| 分类 | 技术 |
| --- | --- |
| 框架 | Vue 3（`<script setup>` 组合式 API） |
| 语言 | TypeScript |
| 构建工具 | Vite |
| 路由 | Vue Router 4（Hash 模式） |
| 状态管理 | Pinia |
| UI 组件库 | Ant Design Vue（`antdv-next`）+ `@antdv-next/icons`，中文语言包 |
| 图表 | ECharts |
| 时间处理 | Day.js |
| 部署 | GitHub Pages（GitHub Actions 自动构建发布） |

## 功能模块

| 模块 | 主要页面 |
| --- | --- |
| 工作台 | 工作台、待办事项 |
| 视频广场 | 视频广场、实时视频、点位地图 |
| 告警中心 | 告警中心、短信通知配置 |
| 呼叫中心 | 呼叫工作台、呼叫记录 |
| 设备管理 | 设备管理、设备维护、智能服务商城、服务开通记录、设备装维记录 |
| 定位看护 | 定位监控、电子围栏、拍照上报记录 |
| 智慧巡检 | 基础问题库、巡检模板、巡检计划配置、巡检任务清单、在线巡检、视频点检、视频点检记录、AI 巡检任务、AI 分析结果 |
| 云广播 | 实时广播、定时广播、事件广播、广播记录、媒体资源库 |
| 能耗管理 | 能耗概览、异常告警、用电计划、远程管控 |
| 人流统计 | 统计概览、实时统计、统计明细 |
| 系统管理 | 组织架构、企业成员、角色管理、系统日志、企业中心、品牌设置 |
| 数据大屏 | 智能数据大屏（独立全屏页面） |
| 使用帮助 | 应用介绍、使用手册（`public/app-intro`、`public/manual`） |

## 目录结构

```
web-prototype/
├── public/                 # 静态资源（Logo、应用介绍、使用手册等）
├── src/
│   ├── assets/             # 图片等资源
│   ├── components/         # 公共组件（公告、来电浮层、地图画布、GPS 筛选栏等）
│   ├── layouts/            # 后台整体布局（顶部栏 + 二级导航 + 侧边栏）
│   ├── router/             # 路由配置（Hash 模式）
│   ├── stores/             # Pinia 状态（品牌、企业、呼叫中心、能耗、GPS、短信、人流等）
│   ├── types/              # 类型定义
│   ├── views/              # 各业务模块页面
│   ├── App.vue
│   └── main.ts
├── .github/workflows/      # GitHub Actions 自动部署
├── index.html
└── vite.config.ts
```

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 类型检查并构建生产产物
npm run build

# 本地预览构建产物
npm run preview
```

## 部署

项目使用 `base: './'` 与 Hash 路由，可部署在任意子路径下。

每次向 `main` 分支 push 后，GitHub Actions 会自动执行 `npm ci` → `npm run build` → 发布到 GitHub Pages（工作流见 `.github/workflows/deploy.yml`），也支持在 Actions 页面手动触发。

- 在线预览：https://iraxu.github.io/inspection_system_web/
