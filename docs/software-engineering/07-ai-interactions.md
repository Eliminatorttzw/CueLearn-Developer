# 07 · AI 辅助开发关键提示词与真实交互记录

> **对应评分项**：AI 应用效果及个人反思（10 分）
> **记录原则**：本文件仅收录真实发生且可追溯至具体提交/测试日志的关键协作片段；不采集隐藏推理，不虚构未执行的对话或结果。

---

## AI-01 · 方案合规性评审与双远端独立建仓规范修订
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent（Gemini）
- **关联需求**：SE-05、SE-06（Issue `#5`, `#6`）
- **任务背景**：核对原 v3.1 执行方案是否符合《软件工程课程个人大作业》100 分标准，并吸收追加规范（所有产物归集于个人作业目录 + GitHub 另开公开仓库 `CueLearn-Developer`）。
- **关键提示词摘要**：“对照课程个人大作业标准评审执行方案，给出修改建议；追加规范：产物都放在个人作业文件夹下，并在 GitHub 另开新仓库 `CueLearn-Developer`，定下来产物交付初步方案。”
- **可见输出摘录**：识别出 4 处硬冲突（原方案硬编码校验 `origin` 指向旧仓库、未定义新仓基线初始化、方案文件滞留在公开目录含本机路径风险、外部路径写入边界不清），提出双远端方案（`upstream` 禁推 + `origin` 指向 `CueLearn-Developer`）与 4 阶段交付里程碑。
- **采纳/修改依据**：全部采纳；新仓定名为 `CueLearn-Developer`，修订版任务书移出公开仓库目录防止隐私泄露。
- **对应提交与结果**：本地建立双远端、新建公开库 `Eliminatorttzw/CueLearn-Developer` 并推送基线 `5aa6b6c`，登记 Issues `#1`–`#6`。

---

## AI-02 · 规格先行、架构设计与 3 组离线交互原型
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent（Gemini）
- **关联需求**：SE-01–SE-06（PR `#7`）
- **任务背景**：在不改动业务代码的前提下，基于 P0 实测复现日志（SRT/VTT 结束时间均返回 `0`，退出码 `1`）编写需求规格说明书、系统架构设计、异常状态机与 3 组可离线预览原型。
- **关键提示词摘要**：“先不改业务代码，严格区分已复现缺陷、静态风险与范围排除项，完成工作流、工具链衔接图、SE-01 至 SE-06 规格、系统设计与 3 组低保真 HTML 原型，并在提交前执行脱敏与格式校验。”
- **可见输出摘录**：生成 `01`–`06`、`09-test-cases.md`、`traceability.md`、`STATUS.md` 与 3 组 HTML 原型。首次提交时 `git diff --cached --check` 拦截了 Markdown 句末硬换行导致的 trailing whitespace，立即自动清理后通过门禁。
- **采纳/修改依据**：采纳结构化分层与离线 HTML 原型；强制遵守 `git diff --check` 零告警规范，确保规格提交（`4731136`）与设计提交（`3ec324e`）严格早于任何业务代码。
- **对应提交与 PR**：`4731136`、`3ec324e` → [PR #7](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/7)（已合并 `aa5d110`）。

---

## AI-03 · 统一本地脚本与 GitHub Actions 四组 CI 流水线建设
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent（Gemini）
- **关联需求**：SE-05（Issue `#5` / PR `#8`）
- **任务背景**：构建与本地完全同源的四组自动化检查（`mobile`、`backend`、`contract`、`model`），在 Ubuntu Runner 中自动获取并校验 PocketBase v0.40.4 完整性。
- **关键提示词摘要**：“编写 `scripts/se/verify.py` 统一封装四组测试与公开文档脱敏静态检查，并编写 `.github/workflows/se-ci.yml` 与 Issue/PR 模板；本地全量跑通后推 PR 在 GitHub Actions 实测。”
- **可见输出摘录**：本地运行 `verify.py --suite all` 全部通过（去重 11 个 Pytest 用例 + mobile 3 步检查）；推送 PR `#8` 后，云端 Actions Run `51104648024` 一次性 4/4 全绿（耗时 56s）并上传 4 份报告产物。
- **对应提交与 PR**：`61f9336` → [PR #8](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/8)（已合并 `1ca6fa9`，自动关闭 `#5`）。

---

## AI-04 · SE-01/SE-02 Red→Green 回归与 Node 24 ESM 依赖解耦排障
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent（Gemini）
- **关联需求**：SE-01、SE-02（Issue `#1`, `#2` / PR `#9`）
- **任务背景**：先提交直接调用生产函数 `parseSubtitleText` 的失败测试，再修复解析器并实现两入口统一原子换字幕与故障注入单测。
- **实际失败与排障过程**：
  1. Red 阶段运行 `subtitleParser.test.mjs`，实测断言失败：`TC01 结束秒数应为 3.5 — 0 !== 3.5`（退出码 `1`），先提交复现测试 `7c147ae`。
  2. 实现 `subtitleReplace.ts` 初版后，运行 `subtitleReplace.test.mjs` 触发真实报错：`ERR_MODULE_NOT_FOUND: Cannot find module '.../subtitleParser'`——原因是 Expo `moduleResolution: bundler` 习惯省略 `.ts` 后缀，而 Node 24 原生 ESM 对无后缀跨文件运行时导入报错。
  3. **人工/工程决策**：拒绝为了跑测试去魔改 `tsconfig.json` 或复制生产函数，而是将 `parseSubtitle` 通过 `SubtitleStorageAdapter` 依赖注入（`subtitleReplace.ts` 仅保留 `import type`），既保持 100% 兼容 Metro/TS 严格检查，又让 Node 24 原生单测零配置直跑！
- **验证与提交**：`7c147ae`（Red 测试）→ `37a9da4`（SE-01 修复）→ `c663664`（SE-02 原子替换与故障注入测试），`verify.py --suite mobile` 与 P0 探针复测均返回 `0`。

---

## AI-05 · PR #9 行级代码审查发现 WebVTT `STYLE`/`REGION` 误统计缺陷
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent 辅助差异排查 + GitHub PR 行级审查记录
- **关联需求**：SE-01、SE-02（PR `#9`）
- **任务背景**：对 PR `#9` 差异做独立边界审查，核查 WebVTT 规范兼容性。
- **审查发现**：`subtitleParser.ts` 的 `isMetadataBlock` 仅过滤了 `WEBVTT` 与 `NOTE`，遗漏了 W3C WebVTT 合法元数据块 `STYLE` 与 `REGION`，会导致含样式块的合法 VTT 误增 `skippedCount` 并误弹“部分异常块”确认框。
- **闭环动作**：在 GitHub PR `#9` 第 43 行留下真实行级 Review Comment（[#discussion_r5020142840](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9#discussion_r5020142840)）→ 提交最小修复与回归断言 `2738a87` → 线程回复（[#discussion_r5020148946](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/9#discussion_r5020148946)）→ 触发最新 CI Run `51105709441` 四组全绿后合并（`7c12bbc`）。

---

## AI-06 · PR #10 原句回听精确匹配与二次审查加固
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent + GitHub PR 行级审查
- **关联需求**：SE-03（Issue `#3` / PR `#10`）
- **任务背景**：彻底清除 `App.tsx`、`VocabScreen.tsx`、`ReviewScreen.tsx` 中的 `?? mediaList[0]`，集中实现 `replayResolver.ts` 与播放状态确认护栏。
- **审查发现与修复**：首版提交 `7ddccad` 后行级审查发现 `evaluateReplayConfirmation` 未校验 `target.startSeconds` 与 `effectiveEndSeconds` 的有限性与非负性，且 `PlayerScreen` 未在 `replayTarget` 变更时重置 `replayConfirmedRef`。在 PR `#10` 留行级评论（[#discussion_r5020187411](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10#discussion_r5020187411)）→ 提交加固与 `NaN` 边界单测 `60c5649` → 回复线程（[#discussion_r5020197088](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/10#discussion_r5020197088)）→ 最新 CI Run `51106500117` 全绿后合并（`2f914e1`）。

---

## AI-07 · SE-04 同步状态机中 React 并发 `setState` 批处理副作用纠偏
- **日期与时区**：2026-12-22（Asia/Shanghai）
- **工具与模型**：Antigravity Agent（Gemini）
- **关联需求**：SE-04（Issue `#4` / PR `#11`）
- **任务背景**：重构 `App.tsx` 的 `syncAllData` 消除 `catch(() => [])`，实现四态区分与切号并发隔离。
- **纠偏过程**：初稿曾在 `setVocabList((prev) => { vocabStatus = merged.status; return merged.data; })` 中通过 updater 回调副作用同步回写局部变量 `vocabStatus`。提交前自审识别出 React 19 批处理下 updater 回调未必同步执行，会导致下方 `summarizeSyncFeedback` 读到陈旧默认值。立即重构抽离纯函数 `classifyFetchOutcomeStatus(outcome)` 在状态更新外同步判定状态，消除潜在竞态。
- **验证与提交**：`4693f3e` → [PR #11](https://github.com/Eliminatorttzw/CueLearn-Developer/pull/11)（CI Run `51107192510` 4/4 全绿，已合并 `ca20d16`）。
