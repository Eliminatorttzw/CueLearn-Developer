# 02 · 工具链集成、插件清单与自动化衔接说明

> **对应评分项**：工具链集成及自动化程度（15 分）
> **目标**：清晰说明开发、测试、版本管理、持续集成与交付各环节所选工具、插件、环境配置，以及它们如何通过标准化契约自动衔接。

---

## 1. 工具链上下游自动化衔接架构

```mermaid
flowchart LR
  SPEC["需求规格与模板\n03-requirements-spec.md\n.github/ 模板"] -->|"上下文输入与验收锚点"| AI["AI 辅助开发层\nAntigravity Agent\n+ AGENTS.md / 协作规范"]
  AI -->|"生成最小代码/单测/文档"| IDE["IDE 与本地插件层\nVS Code / TypeScript /\nPython / GitLens / Markdown"]
  IDE -->|"开发期即时校验"| VERIFY["本地统一门禁脚本\nscripts/se/verify.py\n(mobile/backend/contract/model)"]
  VERIFY -->|"输出 JSON/JUnit 报告\n退出码门控"| GIT["版本与协作 CLI\nGit + GitHub CLI (gh)\n功能分支 & PR 模板"]
  GIT -->|"git push / gh pr create\n自动触发事件"| CI["GitHub Actions CI\n.github/workflows/se-ci.yml\n4 组并行作业"]
  CI -->|"Checks 全绿 +\n行级 Review 闭环"| MERGE["合并主线与交付\nCueLearn-Developer main\nRelease + 文档索引"]
```

### 关键衔接机制说明
1. **文档 → AI 编码（规则驱动衔接）**：通过仓库内 `frontend/mobile/AGENTS.md` 与 `docs/software-engineering/05-coding-standards.md`、`06-ai-collaboration.md` 为 AI 提供强约束（如不手改原生 `android/` 目录、不破坏 v2 API 兼容、必须先写生产函数测试再修复），避免 AI 自由发挥破坏既有架构。
2. **编码 → 本地验证（统一入口衔接）**：所有测试套件收敛至 `scripts/se/verify.py`，开发者或 Agent 只需一条命令即可依次执行 TypeScript 编译检查、移动端逻辑单测、静态质量规则检查、后端单元测试、临时 PocketBase 契约集成测试与 Orange3 模型防泄漏检验，并统一生成结构化报告。
3. **本地 → GitHub 协作（模板与 CLI 衔接）**：通过 `.github/ISSUE_TEMPLATE/` 与 `.github/pull_request_template.md` 固化需求/缺陷/审查核对项；结合 `gh` CLI 从本地脚本化建单、推分支、提 PR、查 CI 状态与回写行级审查记录。
4. **PR → CI 门禁（事件自动触发）**：每次向 `main` 发起 PR 或推送代码，自动触发 `.github/workflows/se-ci.yml`，在全新 Linux Runner 中以冻结依赖（`npm ci`、`uv sync --frozen` 或精确锁版本）复现四组检查并上传 JUnit 测试报告产物。

---

## 2. 工具、插件与运行时环境清单

### 2.1 核心运行时与 CLI 工具（P0 实测核对）

| 类别 | 工具名称 | 实测/目标版本 | 作用 |
|---|---|---|---|
| 前端运行时 | Node.js / npm | `v24.15.0`（支持原生 TS 运行） | 执行 `tsc --noEmit`、移动端纯逻辑单测与 `npm ci` |
| 移动端框架 | React Native / Expo | Expo `~58.1.2` / RN `0.88.2` / TS `~6.0.3` | Android 客户端开发、类型检查与构建配置 |
| 后端运行时 | Python / uv | Python `3.13.18`、`uv` | 运行 FastAPI 推理引擎、Pytest 测试套件与模型校验 |
| 轻量数据库 | PocketBase | `v0.40.4` | 本地与 CI 临时隔离库，验证数据迁移、权限与账户隔离 |
| 机器学习套件 | Orange3 / scikit-learn / NumPy | `3.41.0` / `1.7.2` / `2.3.5` | 加载已验证基线模型 `review_model.pkcls` 与黄金样例校验 |
| 版本与协作 | Git / GitHub CLI (`gh`) | `gh 2.103.3` | 双远端管理、分支提交、Issue/PR/Actions 自动化操作 |
| 构建辅助 | JDK / Android SDK / EAS CLI | 本地 JDK `25.0.2`；本地无 `ANDROID_HOME`/`adb` | 如实记录本地构建阻塞项；云端构建采用 EAS（需显式授权） |

### 2.2 IDE、AI 工具与推荐插件清单

| 类别 | 工具 / 插件 | 职责与衔接方式 |
|---|---|---|
| AI 编排与编码 | Antigravity Agent（主执行环境） | 依据任务书、Spec 与 `AGENTS.md` 执行规划、编辑、测试运行、PR 与 CI 联动 |
| 编辑器与语言支持 | VS Code + TypeScript Language Features + Pylance / Python | 提供实时类型提示、跳转定义与 Pytest 测试发现 |
| 质量与格式 | ESLint / Prettier（在线补齐或 CI 扩展）+ 本地静态规则校验 | 约束代码风格、拦截危险模式（如静默 `catch(() => [])`、`?? mediaList[0]`） |
| Git 与可视化 | GitLens / Mermaid Preview / Markdown Preview | 审阅逐行变更、本地离线预览架构图与交互原型 |

---

## 3. 配置文件与双环境一致性设计

| 配置文件 | 所在路径 | 控制范围 |
|---|---|---|
| 移动端依赖锁定 | `frontend/mobile/package-lock.json` | 保证本地与 CI 均通过 `npm ci` 安装一致的 494 个包 |
| 移动端 TypeScript 配置 | `frontend/mobile/tsconfig.json` | 控制严格类型检查范围与编译选项 |
| 后端项目与测试配置 | `services/inference/pyproject.toml` | 定义 Python `>=3.13,<3.14`、FastAPI/ML 依赖与 Pytest 发现路径 |
| 统一测试入口 | `scripts/se/verify.py` | 封装 4 组测试与静态检查，统一退出码、耗时统计与报告输出 |
| 持续集成流水线 | `.github/workflows/se-ci.yml` | 在 PR 与主线 push 时自动运行 4 组检查，校验 PocketBase 二进制并上传测试报告 |
| AI 约束规则 | `frontend/mobile/AGENTS.md` | 约束 Expo SDK 版本核对、禁止手改原生目录等移动端规则 |

### 离线与在线质量检查兜底策略
- **本地离线环境**：利用已锁定的 `node_modules` 与只读借用的 Python 3.13 环境运行 `tsc --noEmit`、Node 原生单测、`pytest` 以及 `verify.py` 内置静态规范扫描（检测空白行尾错误 `git diff --check`、危险回退写法与脱敏路径违规）。
- **GitHub Actions 在线环境**：在干净的 Ubuntu Runner 上安装锁定依赖与官方发布的 PocketBase `v0.40.4`（含下载完整性核验），执行完全一致的 4 组测试门禁，消除任何“仅本机可跑”的隐蔽依赖。
