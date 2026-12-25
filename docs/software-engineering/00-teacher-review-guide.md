# 教师评分阅读指南（按课程 100 分评分标准逐项核验）

> **课程任务**：AI 时代的软件开发工作流构建与实践
> **交付公开仓库**：[https://github.com/Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)
> **历史基线与本轮增量说明**：本仓库基于原项目 [CueLearn-Android](https://github.com/Eliminatorttzw/CueLearn-Android) 的 `v3.0.0`（`5aa6b6c`）独立建仓，`5aa6b6c` 之后的全部 Issue（`#1`–`#6`）、功能分支、Pull Request（`#7`–`#12`）、代码行级审查、GitHub Actions 持续集成、真机实测与 `v3.1.0` Release 均为本门课程个人大作业增量工作。

---

## 一、推荐 3 分钟快速评阅路径

1. **看成果总览与真机实测**：直接浏览仓库首页 [README.md](../../README.md) 顶部入口与下方第 4 节真机实拍图。
2. **看流程与审查闭环**：打开 [PR 列表](https://github.com/Eliminatorttzw/CueLearn-Developer/pulls?q=is%3Apr)，重点点开 [PR #9](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9)（Red 失败测试 → 修复 → 行级审查修复闭环）与 [PR #10](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10)。
3. **看持续集成绿灯**：打开 [GitHub Actions](https://github.com/Eliminatorttzw/CueLearn-Developer/actions)，点开任意主线 Run 查看 `Mobile / Backend / Contract / Model` 4 组全绿日志与可下载报告。
4. **看安装包与总结**：下载 [Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)（含 `74.56 MB` 签名 APK、`SHA256SUMS.txt` 与字幕夹具），查阅 [项目实践总结（Markdown 版）](12-personal-reflection.md) 或 [正式 Word 版](CueLearn-Developer-项目实践总结与个人贡献报告.docx)。

---

## 二、按课程 100 分评分表逐项定位证据

### 1. 工作流设计的完整性与合理性（15 分）
- **核心文档**：[01-workflow.md](01-workflow.md)
- **核验要点**：
  - 含 10 步端到端 Mermaid 流程图（含本地门禁失败回路、CI/审查未通过回路、设备验收缺陷回流）；
  - 7 大开发阶段完整列明“输入 / 操作与工具 / 产出物 / 阶段准出条件”；
  - 第 4 节明确需求变更控制机制与业务失败/环境阻塞分流规则。

### 2. 工具链集成及自动化程度（15 分）
- **核心文档与脚本**：[02-toolchain.md](02-toolchain.md) · [scripts/se/verify.py](../../scripts/se/verify.py) · [.github/workflows/se-ci.yml](../../.github/workflows/se-ci.yml)
- **在线实证**：[GitHub Actions 运行记录](https://github.com/Eliminatorttzw/CueLearn-Developer/actions)
- **核验要点**：
  - `02-toolchain.md` 提供 Mermaid 工具链上下游衔接图、运行时/插件/配置文件清单；
  - 本地脚本 `verify.py` 与 GitHub Actions 共用 4 组门禁，自动校验 PocketBase `v0.40.4` 下载校验和并上传 `report-*` JUnit 产物。

### 3. 软件工程规范与质量约束机制（10 分）
- **核心文档与模板**：[05-coding-standards.md](05-coding-standards.md) · [06-ai-collaboration.md](06-ai-collaboration.md) · [frontend/mobile/AGENTS.md](../../frontend/mobile/AGENTS.md) · [PR 模板](../../.github/pull_request_template.md) · [Issue 模板](../../.github/ISSUE_TEMPLATE/)
- **核验要点**：明确编码禁区（禁止 `catch(() => [])` 吞错、禁止 `?? mediaList[0]` 误播）、Conventional Commits、PR 审查准入与公开文档脱敏静态扫描。

### 4. 软件功能完整性及运行效果（20 分）
- **规格与设计**：[03-requirements-spec.md](03-requirements-spec.md) · [04-system-design.md](04-system-design.md)
- **3 组可离线预览交互原型**（下载或克隆后浏览器直接打开）：
  - [01-subtitle-replace-guard.html](prototypes/01-subtitle-replace-guard.html)
  - [02-replay-missing-media.html](prototypes/02-replay-missing-media.html)
  - [03-sync-partial-failure.html](prototypes/03-sync-partial-failure.html)
- **可运行软件与交付说明**：
  - [GitHub Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)（`CueLearn-v3.1.0-android.apk`，`74.56 MB`，SHA-256：`9745c45f45f0041e52dbd1626d193b7edb72308721a502ebda7974463ec4522d`）
  - [11-delivery.md](11-delivery.md)（含 APK 安装、本地 PocketBase + FastAPI 一键部署、离线体验路径与回滚方案）
  - 8 张 Android 真机实测截图：[10-test-report.md#真机实拍验收证据](10-test-report.md#5-v310-android-真机安装实拍验收证据)

### 5. 开发流程执行及过程性文件完整性（15 分）
- **过程文档**：[08-git-and-review.md](08-git-and-review.md) · [traceability.md](traceability.md) · [STATUS.md](STATUS.md)
- **GitHub 真实协作轨迹**：
  - [全部 Issues（#1–#6 均已关闭）](https://github.com/Eliminatorttzw/CueLearn-Developer/issues?q=is%3Aissue)
  - [全部 PR（#7–#12 均已合并）](https://github.com/Eliminatorttzw/CueLearn-Developer/pulls?q=is%3Apr)
  - 真实代码行级审查修复闭环：
    - PR `#9` WebVTT `STYLE/REGION` 误统计审查：[行级评论 #r5020142840](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9#discussion_r5020142840) → 修复提交 `2738a87` → 复测通过
    - PR `#10` 时间码有限性校验审查：[行级评论 #r5020187411](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10#discussion_r5020187411) → 修复提交 `60c5649` → 复测通过

### 6. 软件测试与质量保障（15 分）
- **测试文档与证据**：[09-test-cases.md](09-test-cases.md) · [10-test-report.md](10-test-report.md) · [Red→Green 证据](evidence/subtitle-red-green.md) · [本地全量摘要](evidence/local-verify-summary.md) · [测试夹具](fixtures/)
- **新增生产测试代码**：`frontend/mobile/tests/`（`ringMath.test.mjs`、`subtitleParser.test.mjs`、`subtitleReplace.test.mjs`、`replayResolver.test.mjs`、`syncState.test.mjs`）
- **一键复测命令**（克隆仓库后）：
  ```bash
  cd frontend/mobile && npm ci && cd ../..
  python scripts/se/verify.py --suite mobile
  ```

### 7. AI 应用效果及个人反思（10 分）
- **AI 协作实录**：[07-ai-interactions.md](07-ai-interactions.md)（7 条可追溯至具体 Commit/PR 的真实交互，含排障与人工纠偏）
- **实践总结与个人贡献报告**：[12-personal-reflection.md](12-personal-reflection.md) · [正式 Word 报告](CueLearn-Developer-项目实践总结与个人贡献报告.docx)（文末最后一句为作者亲笔撰写的基本判断）
