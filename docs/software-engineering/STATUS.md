# 项目迭代进度与断点台账（STATUS.md）

- **当前仓库（origin）**：`https://github.com/Eliminatorttzw/CueLearn-Developer`
- **只读上游（upstream）**：`https://github.com/Eliminatorttzw/CueLearn-Android`（`push = DISABLE`）
- **起点基线**：`5aa6b6ca195d784ee78cf24d7c9a42465b176dbf`（`v3.0.0`）
- **当前分支**：`docs/se-execution-plan`
- **最近更新时间**：2026-12-22（Asia/Shanghai）

## 阶段状态总览

| 阶段 | 分支 | 状态 | 关键成果与实测记录 |
|---|---|---|---|
| P0 基线与建仓 | `main` | ✅ 已完成 | 切换双远端；新建公开库 `CueLearn-Developer` 并推送基线 `main`；`npm ci` 完成；复现字幕解析结束时间归零缺陷（`probe exit = 1`）；登记真实 Issues `#1`–`#6` |
| P1 规格、设计与原型 | `docs/se-execution-plan` | 🔄 进行中 | 已编写 `01`–`06` 文档、`09-test-cases.md`、`traceability.md`、3 组离线原型与测试夹具，准备提交并发起 PR #1 |
| P2/P3 自动化与 CI | `ci/se-quality-checks` | ⏳ 待执行 | 下一步构建 `scripts/se/verify.py`、`.github/workflows/se-ci.yml` 与模板 |
| P4 字幕解析与替换 | `fix/se-subtitles` | ⏳ 待执行 | 关联 Issue `#1`、`#2` |
| P4 原句回听保护 | `fix/se-context-replay` | ⏳ 待执行 | 关联 Issue `#3` |
| P4 同步容错与隔离 | `fix/se-sync-state` | ⏳ 待执行 | 关联 Issue `#4` |
| P5/P6 交付与总结 | `release/se-v3.1` | ⏳ 待执行 | 关联 Issue `#6` |

## 已知环境条件与客观约束

- Node `v24.15.0`、`npm ci`（494 包）、Python `3.13.18`（含 `pytest 9.2.0`）、PocketBase `v0.40.4`、`gh 2.103.3` 均可用。
- 本机未安装 Android SDK / `adb`（`ANDROID_HOME` 为空），无物理真机直连；移动端逻辑与 TypeScript 编译通过本地与 CI 完整验证，Android 真机安装实测与 EAS 云构建（需签名/配额确认）将诚实列为待本人验收项。
