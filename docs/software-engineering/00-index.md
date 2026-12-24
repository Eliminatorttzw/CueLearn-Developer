# 00 · 现代软件工程个人大作业评阅导航（教师总入口）

- **课程任务**：AI 时代的软件开发工作流构建与实践
- **交付公开仓库**：[Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)
- **历史基线来源**：上游项目 [Eliminatorttzw/CueLearn-Android](https://github.com/Eliminatorttzw/CueLearn-Android) 的 `v3.0.0`（提交 `5aa6b6c`）。本仓库 `5aa6b6c` 之后的全部 Issue、功能分支、PR、行级代码审查、CI 流水线及 `v3.1.0` 文档/代码改动均为本门课程个人大作业增量成果。

---

## 一、按课程 100 分评分标准一键定位交付材料

| 所属任务 | 评分项 | 分值 | 对应核心交付文档与公开仓库实证链接 |
|---|---|---:|---|
| 任务一 | 工作流设计的完整性与合理性 | 15 | [01-workflow.md](01-workflow.md)（7 阶段流程图、I/O/验收条件表、需求变更与失败回路） |
| 任务一 | 工具链集成及自动化程度 | 15 | [02-toolchain.md](02-toolchain.md)、[verify.py](../../scripts/se/verify.py)、[se-ci.yml](../../.github/workflows/se-ci.yml)、[GitHub Actions 实录](https://github.com/Eliminatorttzw/CueLearn-Developer/actions) |
| 任务一 | 软件工程规范与质量约束机制 | 10 | [05-coding-standards.md](05-coding-standards.md)、[06-ai-collaboration.md](06-ai-collaboration.md)、[PR 模板](../../.github/pull_request_template.md)、[Issue 模板](../../.github/ISSUE_TEMPLATE/) |
| 任务二 | 软件功能完整性及运行效果 | 20 | [03-requirements-spec.md](03-requirements-spec.md)、[04-system-design.md](04-system-design.md)、[3 组离线原型](prototypes/)、[11-delivery.md](11-delivery.md) |
| 任务二 | 开发流程执行及过程性文件完整性 | 15 | [08-git-and-review.md](08-git-and-review.md)、[traceability.md](traceability.md)、[STATUS.md](STATUS.md)、[PR 列表](https://github.com/Eliminatorttzw/CueLearn-Developer/pulls?q=is%3Apr) |
| 任务二 | 软件测试与质量保障 | 15 | [09-test-cases.md](09-test-cases.md)、[10-test-report.md](10-test-report.md)、[测试夹具](fixtures/)、[脱敏实测证据](evidence/) |
| 任务二 | AI 应用效果及个人反思 | 10 | [07-ai-interactions.md](07-ai-interactions.md)、[12-personal-reflection.md](12-personal-reflection.md) |
| **合计** | **全链路可核验材料** | **100** | 全部过程文件与软件交付说明均托管于本公开仓库 |

---

## 二、本轮核心迭代成果速览（解决的四项工程问题）

1. **Q1 补齐分支、PR 与行级代码审查闭环**：按 `docs/` → `ci/` → `fix/` → `release/` 拆分 6 个独立分支与 PR（PR `#7`–`#12`），在 PR `#9` 与 PR `#10` 中完整保留 GitHub 代码行级 Review Comment → 修复提交 → CI 复测变绿的闭环记录。
2. **Q2 补齐本地与云端同源 CI 门禁**：新建 `scripts/se/verify.py` 与 `.github/workflows/se-ci.yml`，在 `CueLearn-Developer` 上连续跑通 `mobile / backend / contract / model` 四组矩阵检查，真实覆盖临时 PocketBase v0.40.4 集成与 Orange3 19 维防泄漏检验。
3. **Q3 补齐可追溯 AI 协作过程记录**：在 [07-ai-interactions.md](07-ai-interactions.md) 中保留 7 条真实关键交互（含 Red→Green 缺陷复现、ESM 依赖解耦排障、WebVTT 元数据审查补漏、React 并发状态分类纠偏），每条均绑定真实 Commit/PR。
4. **Q4 修复字幕至回听与同步链路实测缺陷**：修复 SRT/WebVTT 结束时间归零（SE-01）、统一两入口安全换字幕与失败回滚（SE-02）、清除全部 `?? mediaList[0]` 误播回退并增加真实播放确认护栏（SE-03）、消除 `catch(() => [])` 吞错并实现切号并发串写隔离（SE-04）。

---

## 三、待本人最终签收说明（诚实标注）

- **个人反思与末句未来判断**：[12-personal-reflection.md](12-personal-reflection.md) 已整理客观贡献分界与反思框架，末句“对未来 AI 支持下软件开发及软件工程发展的基本判断”待学生本人亲笔定稿并同步更新。
- **v3.1.0 Android APK 真机截图归档**：`v3.1.0` 签名 APK 已通过 Expo EAS 云构建完成并发布至 [GitHub Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)（SHA-256：`9745c45f45f0041e52dbd1626d193b7edb72308721a502ebda7974463ec4522d`），真机试装截图（`TC16`）待安装实测后补充入库。
