# 智报名 EnrollAI

> AI 驱动的智能报名表工作台：从「填表」到「智能收集与审核」的一体化表单产品。

## 产品定位

面向活动、课程、招聘等报名场景，提供可配置的报名表、智能字段校验、报名记录管理与数据导出。当前为 **MVP 基础版本**，先跑通「表单配置 → 填写提交 → 数据管理」主链路，后续接入 AI 能力。

## 核心能力

| 模块 | 当前状态 | 说明 |
| --- | --- | --- |
| 动态表单渲染 | 已实现 | 基于字段 Schema 渲染，支持文本、单选、下拉、多行文本 |
| 表单校验与去重 | 已实现 | 必填校验、手机号格式、手机号去重 |
| 报名记录管理 | 已实现 | 本地持久化、搜索、删除、CSV 导出 |
| AI 表单生成 | 规划中 | 自然语言描述报名场景，自动生成字段 Schema |
| AI 报名初审 | 规划中 | 自动打分、重复/异常报名识别、摘要归类 |
| 多端与协作 | 规划中 | 分享链接、权限控制、后台看板 |

详见 [产品路线图](docs/roadmap.md)。

## 技术栈

- **前端**：Vite 6 + React 19 + TypeScript 5
- **存储**：localStorage（MVP 阶段，后续替换为云端数据库）
- **CI**：GitHub Actions（typecheck + build）

## 快速开始

```bash
npm install
npm run dev
```

打开 http://localhost:5173

```bash
npm run typecheck   # 类型检查
npm run build       # 生产构建
npm run preview     # 预览构建产物
```

## 目录结构

```text
enroll-ai/
├── .github/              # Issue / PR 模板、CI 工作流
├── docs/                 # 产品文档
├── src/
│   ├── components/       # 表单渲染、报名列表
│   ├── data/             # 默认表单 Schema
│   ├── App.tsx
│   └── types.ts
├── .env.example
└── README.md
```

## 开发约定

- 分支：main 为稳定分支，功能开发从 main 切出 feature 分支并通过 PR 合入。
- 提交：使用语义化前缀 `feat:` / `fix:` / `docs:` / `chore:`。
- 所有 PR 需通过 CI（typecheck + build）。

## License

[MIT](LICENSE)
