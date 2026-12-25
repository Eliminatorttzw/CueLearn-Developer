# 12 · 项目实践总结与个人贡献报告

> **对应评分项**：AI 应用效果及个人反思（10 分）
> **正式 Word 交付版**：[CueLearn-Developer-项目实践总结与个人贡献报告.docx](CueLearn-Developer-项目实践总结与个人贡献报告.docx)

---

## 一、成果边界与个人贡献说明

本项目基于上游历史项目 `CueLearn-Android`（`v3.0.0`，基线提交 `5aa6b6c`）独立建仓开展 `v3.1.0` 可靠性迭代，严格区分上游历史资产、本门课程个人迭代增量与 AI 辅助贡献：

| 归属类别 | 范围与基线 | 具体内容 |
|---|---|---|
| **上游历史基线** | `CueLearn-Android @ 5aa6b6c`（`v3.0.0`） | 原有光谱书签 UI 框架、四段彩虹环渲染、56 题审核题库、PocketBase v2/v3 迁移、Orange3 19 维基线模型 `review_model.pkcls` 与基础功能 `F01–F20`。 |
| **本课程个人迭代增量** | `CueLearn-Developer`（PR `#7`–`#12` → `v3.1.0`） | ① 建立独立课程仓库与双远端隔离机制；② 设计 7 阶段 AI 辅助工作流与工具链衔接体系；③ 落实规格先行与 3 组离线交互原型；④ 构建本地与 GitHub Actions 同源的四组 CI 门禁；⑤ 修复字幕解析、安全换字幕、原句回听误播与同步容错/切号隔离四项可靠性缺陷；⑥ 执行 GitHub PR 行级代码审查、修复复测、EAS 构建发布与真机实测闭环。 |
| **AI 辅助执行部分** | 受 `Spec`、`AGENTS.md` 与 `verify.py` 约束 | 辅助起草结构化规格与过程文档、编写 Red/Green 生产逻辑单测与最小修复代码、执行静态差异排查、自动化运行测试并整理脱敏证据。 |
| **开发者本人决策与把关** | 全流程关键节点 | 确定迭代选题与不污染原仓的独立建仓规范、审定需求范围与排除项、审核代码边界（WebVTT `STYLE/REGION` 元数据、ESM 解耦、React 并发状态分类）、完成真机安装验证截图与个人总结定稿。 |

---

## 二、本次实践的客观工程收获（事实回顾）

1. **规格与测试先行的杠杆效应**：在 P0 阶段直接用 Node 24 探针锁定了旧版字幕解析 `endSeconds = 0` 的真实缺陷，随后先提交失败单测（Commit `7c147ae`，实测 `0 !== 3.5`）再修复，使 AI 的代码改动被严格锚定在真实缺陷边界内，避免了盲目重写与回归破坏。
2. **用统一门禁消除“本地能跑、云端报错”**：通过 `scripts/se/verify.py` 让本地与 GitHub Actions 跑同一套四组检查入口（`mobile / backend / contract / model`），并在遇到 Node 24 原生 ESM 裸导入报错时坚持采用依赖注入解耦而非放宽类型检查标准，实现了全流程连续多次 CI 100% 绿灯的可复现交付。
3. **行级代码审查有效兜底 AI 首版盲区**：在 AI 首版代码通过既有测试后，独立代码审查仍先后发现了 WebVTT `STYLE/REGION` 元数据块误统计（PR `#9`）、异常 `NaN` 起始时间边界与播放器目标切换重置（PR `#10`）以及 React 19 `setState` 批处理回调副作用（PR `#11`）三个隐蔽问题，充分印证了“AI 写码 + 自动化门禁 + 行级人工审查”缺一不可。
4. **云端构建发布与真机端到端验收闭环**：通过 Expo EAS 云构建生成正式签名 APK（`v3.1.0 / versionCode=4`，`74.56 MB`，SHA-256 核验通过）并发布至 GitHub Release，同时在 Android 真机上完整实测并留存 8 张关键截图，端到端验证了字幕高亮修复、部分坏行二次确认、全坏字幕拦截回滚、原句精确回听与飞行模式局部断网保旧数据等核心场景。

---

## 三、关键过程材料索引

- 公开仓库首页：[https://github.com/Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)
- 教师评分阅读指南：[00-teacher-review-guide.md](00-teacher-review-guide.md)
- 100 分评分导航：[00-index.md](00-index.md)
- AI 协作交互实录：[07-ai-interactions.md](07-ai-interactions.md)
- PR 与行级代码审查记录：[08-git-and-review.md](08-git-and-review.md)
- 自动化测试、真机实拍与 CI 报告：[10-test-report.md](10-test-report.md)
- 安装部署、Release `v3.1.0` 与交付手册：[11-delivery.md](11-delivery.md)
- 正式 Word 总结报告：[CueLearn-Developer-项目实践总结与个人贡献报告.docx](CueLearn-Developer-项目实践总结与个人贡献报告.docx)

---

## 四、对未来 AI 支持下的软件开发及软件工程发展的基本判断

在未来软件开发和软件工程发展的过程中，代码生成和文件写作将不再成为开发瓶颈，而智能体自主闭环开发的黑箱性，会使得人的判断力和工程素养在软件开发全生命周期中变得越来越重要。
