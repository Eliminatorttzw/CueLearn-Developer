# 00 · 现代软件工程个人大作业评阅导航（教师总入口）

- **课程任务**：AI 时代的软件开发工作流构建与实践
- **交付公开仓库**：[Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)
- **推荐先读**：[📘 教师评分阅读指南（3 分钟核验路径）](00-teacher-review-guide.md) · [📄 正式 Word 总结与个人贡献报告](CueLearn-Developer-项目实践总结与个人贡献报告.docx)
- **历史基线来源**：上游项目 [Eliminatorttzw/CueLearn-Android](https://github.com/Eliminatorttzw/CueLearn-Android) 的 `v3.0.0`（提交 `5aa6b6c`）。本仓库 `5aa6b6c` 之后的全部 Issue、功能分支、PR、行级代码审查、CI 流水线、EAS 构建发布与真机实拍验收均为本门课程个人大作业增量成果。

---

## 一、按课程 100 分评分标准一键定位交付材料

| 所属任务 | 评分项 | 分值 | 对应核心交付文档与公开仓库实证链接 |
|---|---|---:|---|
| 任务一 | 工作流设计的完整性与合理性 | 15 | [01-workflow.md](01-workflow.md)（7 阶段流程图、I/O/验收条件表、需求变更与失败回路） |
| 任务一 | 工具链集成及自动化程度 | 15 | [02-toolchain.md](02-toolchain.md)、[verify.py](../../scripts/se/verify.py)、[se-ci.yml](../../.github/workflows/se-ci.yml)、[GitHub Actions 实录](https://github.com/Eliminatorttzw/CueLearn-Developer/actions) |
| 任务一 | 软件工程规范与质量约束机制 | 10 | [05-coding-standards.md](05-coding-standards.md)、[06-ai-collaboration.md](06-ai-collaboration.md)、[PR 模板](../../.github/pull_request_template.md)、[Issue 模板](../../.github/ISSUE_TEMPLATE/) |
| 任务二 | 软件功能完整性及运行效果 | 20 | [03-requirements-spec.md](03-requirements-spec.md)、[04-system-design.md](04-system-design.md)、[3 组离线原型](prototypes/)、[Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)、[11-delivery.md](11-delivery.md) |
| 任务二 | 开发流程执行及过程性文件完整性 | 15 | [08-git-and-review.md](08-git-and-review.md)、[traceability.md](traceability.md)、[STATUS.md](STATUS.md)、[PR 列表](https://github.com/Eliminatorttzw/CueLearn-Developer/pulls?q=is%3Apr) |
| 任务二 | 软件测试与质量保障 | 15 | [09-test-cases.md](09-test-cases.md)、[10-test-report.md](10-test-report.md)（含 8 张真机实拍截图）、[测试夹具](fixtures/)、[实测证据](evidence/) |
| 任务二 | AI 应用效果及个人反思 | 10 | [07-ai-interactions.md](07-ai-interactions.md)、[12-personal-reflection.md](12-personal-reflection.md)、[正式 Word 总结报告](CueLearn-Developer-项目实践总结与个人贡献报告.docx) |
| **合计** | **全链路可核验材料** | **100** | 全部过程文件、真机实拍、CI 实录与签名 APK 均托管于本公开仓库 |

---

## 二、本轮核心迭代与验收闭环状态

1. **Q1 分支、PR 与行级代码审查闭环**：按 `docs/` → `ci/` → `fix/` → `release/` 拆分 6 个独立分支与 PR（`#7`–`#12`），PR `#9` 与 `#10` 完整保留 GitHub 代码行级 Review Comment → 修复提交 → CI 复测变绿闭环。
2. **Q2 本地与云端同源 CI 门禁**：`scripts/se/verify.py` 与 `.github/workflows/se-ci.yml` 连续全绿运行 `mobile / backend / contract / model` 四组矩阵检查。
3. **Q3 可追溯 AI 协作记录与个人总结定稿**：[07-ai-interactions.md](07-ai-interactions.md) 保留 7 条真实关键交互，[12-personal-reflection.md](12-personal-reflection.md) 与正式 Word 报告均已定稿并含本人亲笔基本判断。
4. **Q4 字幕至回听与同步缺陷修复及真机验收**：Expo EAS 云构建发布 [v3.1.0 签名 APK](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)（`74.56 MB`，SHA-256 已核验），Android 真机安装实测并归档 8 张实拍证据截图（[10-test-report.md](10-test-report.md#5-v310-android-真机安装实拍验收证据)）。
