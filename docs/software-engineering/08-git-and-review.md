# 08 · Git 分支管理、PR 与代码审查记录

> **对应评分项**：开发流程执行及过程性文件完整性（15 分）
> **交付仓库**：[Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)
> **起点基线**：`5aa6b6ca195d784ee78cf24d7c9a42465b176dbf`（上游 `CueLearn-Android v3.0.0`）

---

## 1. 分支与合并策略执行实况

- 全程遵守“双远端隔离”：`upstream`（原项目仓库）推送地址设为 `DISABLE`；仅向新建课程公开库 `origin`（`CueLearn-Developer`）推送与合并。
- 全程采用**功能分支 + Pull Request + Merge Commit（`--merge`）**，清晰保留每条需求的独立开发脉络、先测试后实现的提交顺序以及每次审查修复的增量 Commit。

---

## 2. Pull Request 与 Issue 全量台账

| PR | 分支 | 关联 Issue | 包含提交（按时间顺序） | 审查方式 | 最新 CI 运行链接 | 合并提交 | 状态 |
|---|---|---|---|---|---|---|---|
| [#7](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/7) | `docs/se-execution-plan` | Refs `#1`–`#6` | `4731136`（Spec & 工作流）→ `3ec324e`（设计 & 原型） | 脱敏与格式自审 | （PR #8 起接入 CI） | `aa5d110` | ✅ 已合并 |
| [#8](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/8) | `ci/se-quality-checks` | Closes `#5` | `61f9336`（`verify.py` + 模板 + Actions） | 自审评论 + 4 组 CI | [Run 51104648024](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51104648024) | `1ca6fa9` | ✅ 已合并 |
| [#9](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9) | `fix/se-subtitles` | Closes `#1`, `#2` | `7c147ae`（Red 测试）→ `37a9da4`（SE-01）→ `c663664`（SE-02）→ `2738a87`（审查修复） | **GitHub 行级 Review + 修复闭环** | [Run 51105709441](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105709441) | `7c12bbc` | ✅ 已合并 |
| [#10](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10) | `fix/se-context-replay` | Closes `#3` | `7ddccad`（SE-03 实现与单测）→ `60c5649`（审查加固） | **GitHub 行级 Review + 修复闭环** | [Run 51106500117](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106500117) | `2f914e1` | ✅ 已合并 |
| [#11](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/11) | `fix/se-sync-state` | Closes `#4` | `4693f3e`（SE-04 状态机、UI 横幅与单测） | 自审评论 + 4 组 CI | [Run 51107192510](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51107192510) | `ca20d16` | ✅ 已合并 |
| `#12` | `release/se-v3.1` | Closes `#6` | 升级 `3.1.0 (4)` + 补全课程文档与交付入口 | 终审自检 + 4 组 CI | 待本 PR 推送触发后自动核验 | 待合并 | 🔄 提交中 |

---

## 3. 代码审查意见与处理闭环明细

为避免“个人项目零审查一键自合”，本迭代在核心功能 PR 中执行了逐行代码审查，并区分 **AI 静态自检** 与 **GitHub PR 真实行级审阅**：

### 审查闭环 1 · PR `#9`（`frontend/mobile/src/utils/subtitleParser.ts:43`）
- **审查性质**：GitHub PR 代码行级审查（个人审阅结合 AI 边界排查；未伪造他人批准）
- **原始审查评论**：[#discussion_r5020142840](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9#discussion_r5020142840)
- **发现问题**：`isMetadataBlock` 仅排除了 `WEBVTT` 与 `NOTE`，未排除 W3C WebVTT 规范允许的 `STYLE` 与 `REGION` 块，导入带样式元数据块的合法 VTT 会被误计入 `skippedCount`，误触 SE-02 二次确认弹窗。
- **处理结论**：采纳并修复。
- **修复提交与回复**：提交 `2738a87` 扩展 `isMetadataBlock` 并在 `subtitleParser.test.mjs` 新增 `STYLE/REGION` `skippedCount === 0` 断言；线程回复 [#discussion_r5020148946](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9#discussion_r5020148946)。
- **复测验证**：本地 `verify.py --suite mobile` 通过，GitHub Actions [Run 51105709441](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105709441) 四组全部通过。

### 审查闭环 2 · PR `#10`（`frontend/mobile/src/utils/replayResolver.ts:115`）
- **审查性质**：GitHub PR 代码行级审查
- **原始审查评论**：[#discussion_r5020187411](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10#discussion_r5020187411)
- **发现问题**：① `evaluateReplayConfirmation` 仅校验了 `currentTime` 有限性，未校验 `target.startSeconds`（有限且 `>= 0`）与 `effectiveEndSeconds` 有限性；② `PlayerScreen.tsx` 未在 `replayTarget` 变更时重置 `replayConfirmedRef`。
- **处理结论**：全部采纳并修复。
- **修复提交与回复**：提交 `60c5649` 补齐有限性/非负校验、`NaN` 边界单测与 `useEffect` 重置护栏；线程回复 [#discussion_r5020197088](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10#discussion_r5020197088)。
- **复测验证**：本地 `verify.py --suite mobile` 通过，GitHub Actions [Run 51106500117](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106500117) 四组全部通过。

### 审查闭环 3 · PR `#11`（提交前并发状态分类自审）
- **审查记录**：[#issuecomment-7958430369](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/11#issuecomment-7958430369)
- **处理详情**：在 `syncAllData` 重构审查时发现 React 19 `setState` updater 回调不应承担同步回写外部 `status` 变量的副作用，抽离纯函数 `classifyFetchOutcomeStatus` 在 `setState` 外同步判定状态，经本地与 [Run 51107192510](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51107192510) 四组 CI 验证后合并。
