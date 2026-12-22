# 04 · 系统架构、模块职责与异常交互设计

> **对应评分项**：软件功能完整性及运行效果（20 分）、工作流设计的完整性与合理性（15 分）
> **配套低保真原型**：[01 换字幕保护原型](prototypes/01-subtitle-replace-guard.html) · [02 缺片回听提示原型](prototypes/02-replay-missing-media.html) · [03 局部同步失败与重试原型](prototypes/03-sync-partial-failure.html)

---

## 1. 系统四层总体架构

```mermaid
flowchart TB
  subgraph Mobile["移动端层 (React Native / Expo SDK 58)"]
    UI["页面层\nToday / Learn / Player / Vocab / Review / Profile"]
    SVC_SUB["字幕解析与安全替换服务\nsubtitleParser.ts + subtitleReplace.ts (SE-01/02)"]
    SVC_REPLAY["原句回听定位与计数护栏\nreplayResolver.ts (SE-03)"]
    SVC_SYNC["同步状态机与会话隔离层\nsyncState.ts + api.ts (SE-04)"]
    STORE["本地存储与缓存\nstorage.ts (expo-file-system + SecureStore)"]
  end

  subgraph Data["数据存储层 (PocketBase v0.40.4)"]
    PB_V2["基础业务表\nusers / vocabulary_items / word_contexts /\nstudy_behaviors / review_rounds / course_questions"]
    PB_V3["v3 自适应学习环表\ndaily_plans_v3 / daily_plan_items_v3 /\nrecheck_anchors_v3 / prediction_snapshots_v3"]
  end

  subgraph API["推理与业务编排 API 层 (FastAPI Python 3.13)"]
    API_V2["v2 兼容端点\n/ai/health, /ai/review/*"]
    API_V3["v3 彩虹环与 7 级策略端点\n/ai/v3/me/summary, /ai/v3/review/*, /ai/v3/events/batch"]
    FEAT["19 维零泄漏特征提取器"]
  end

  subgraph ML["模型与质量保障层"]
    MODEL["Orange3 3.41.0 基线模型\nreview_model.pkcls + golden_predictions.json"]
    CI["自动化验收体系\nscripts/se/verify.py + GitHub Actions CI (SE-05)"]
  end

  UI --> SVC_SUB & SVC_REPLAY & SVC_SYNC
  SVC_SUB --> STORE
  SVC_REPLAY --> STORE
  SVC_SYNC --> STORE
  SVC_SYNC -->|"HTTP JSON + Bearer Token"| API_V2 & API_V3
  SVC_SYNC -->|"PocketBase REST"| PB_V2
  API_V2 & API_V3 --> PB_V2 & PB_V3
  API_V2 & API_V3 --> FEAT --> MODEL
  CI -.->|"mobile / backend / contract / model 四组门禁"| Mobile & API & Data & ML
```

---

## 2. 本轮新增/改造核心模块接口设计

### 2.1 SE-01 字幕解析器接口（`frontend/mobile/src/utils/subtitleParser.ts`）

保持原有 `parseSubtitleText(content: string): SubtitleCue[]` 导出签名 100% 向后兼容，同时新增带诊断信息的结构化接口：

```ts
export interface SubtitleParseStats {
  totalBlocks: number;
  validCount: number;
  skippedCount: number;
  reasons: string[];
}

export interface SubtitleParseResult {
  cues: SubtitleCue[];
  stats: SubtitleParseStats;
}

export function parseSubtitleWithStats(content: string): SubtitleParseResult;
export function parseSubtitleText(content: string): SubtitleCue[];
```

**关键规则**：
- 严格正则提取 `HH:MM:SS[.,]mmm` 或 `MM:SS[.,]mmm`，不接受无数字、负号、超过 59 的分秒或非有限数。
- 对 `-->` 右侧先 `.trim()` 再按空白截取首段，剥离 WebVTT settings（`align:start`、`line:90%` 等）。
- `startSeconds >= 0` 且 `endSeconds > startSeconds` 才接收；合法 `0` 秒起点保留；倒序与零时长一律计入 `skippedCount`。

### 2.2 SE-02 统一安全换字幕服务（`frontend/mobile/src/services/subtitleReplace.ts`）

抽取纯逻辑与依赖注入适配器（便于 Node 侧直接执行故障注入单测，无需原生文件系统）：

```ts
export type SubtitleReplaceOutcome =
  | { status: 'cancelled' }
  | { status: 'invalid'; message: string; stats: SubtitleParseStats }
  | { status: 'needs_confirmation'; validCount: number; skippedCount: number; commit: () => Promise<SubtitleCommitResult> }
  | { status: 'committed'; result: SubtitleCommitResult };
```

**原子写入与回滚顺序**：
1. 读取候选文件内容（不触碰现有字幕文件）→ 调用 `parseSubtitleWithStats`。
2. `validCount === 0` → 返回 `invalid`，零写入。
3. 写入**全新唯一临时/版本文件名**（例如 `sub_<shortKey>_<timestamp>_<hash8>_<safeName>`）→ 计算 SHA-256 哈希。
4. 更新当前用户 `library_<userId>.json` 中对应 `mediaKey` 的 `subtitleUri` 与 `subtitleHash`。
5. 若第 3 步或第 4 步抛出任何异常：清理新建临时文件（若有），确保旧 `subtitleUri`、旧文件与旧索引 100% 原样保留。
6. 仅在第 4 步持久化成功后，通知调用方（`LearnScreen` 或 `PlayerScreen`）更新内存态；历史旧文件若不再被任何账号/条目引用则延后安全清理（绝不提前删旧文件）。

### 2.3 SE-03 精确原句回听定位与防误记护栏（`frontend/mobile/src/utils/replayResolver.ts`）

```ts
export type ReplayResolution =
  | { ok: true; media: LocalMediaEntry; target: ReplayTarget }
  | { ok: false; reason: 'no_context' | 'media_not_found' | 'file_missing'; message: string };

export function resolveReplayTarget(
  context: WordContextRecord | undefined,
  word: string,
  mediaList: LocalMediaEntry[],
  fileExists: (uri?: string) => boolean,
  returnToReview?: boolean
): ReplayResolution;

export function resolveEffectiveReplayEndSeconds(
  target: ReplayTarget,
  cues: SubtitleCue[]
): number;

export function evaluateReplayConfirmation(params: {
  target: ReplayTarget | null;
  currentTime: number;
  isPlaying: boolean;
  alreadyConfirmed: boolean;
  hasPlayerError: boolean;
}): { shouldConfirm: boolean; durationMs: number };
```

**关键防护**：
- 移除 `App.tsx`、`VocabScreen.tsx`、`ReviewScreen.tsx` 中全部 `?? mediaList[0]` 危险回退。
- 严格校验 `m.mediaKey === context.media_key && fileExists(m.videoUri)`。
- 仅当 `isPlaying && !hasPlayerError && !alreadyConfirmed` 且 `currentTime` 真正进入目标原句有效窗口（`[startSeconds - 0.5, effectiveEnd + 0.5]`）时才确认一次成功回听；单次会话最多确认一次。

### 2.4 SE-04 同步状态机与跨账号串写隔离（`frontend/mobile/src/utils/syncState.ts`）

```ts
export type ResourceSyncStatus = 'idle' | 'loaded' | 'empty' | 'partial_error' | 'auth_expired';

export interface SyncSessionToken {
  requestId: number;
  userId: string;
  baseUrl: string;
}

export interface ResourceMergeResult<T> {
  data: T[];
  status: ResourceSyncStatus;
  errorMessage: string | null;
}

export function isSyncResponseOwned(
  active: { userId: string; baseUrl: string; latestRequestId: number } | null,
  incoming: SyncSessionToken
): boolean;

export function mergeResourceListResult<T>(
  prevData: T[],
  outcome: { ok: true; items: T[] } | { ok: false; status?: number; message: string }
): ResourceMergeResult<T>;
```

**状态转移规则**：
- 响应归属校验失败（账号已退出、已切号、服务地址改变或已被更新请求替代）→ 直接丢弃，零状态修改。
- 单资源请求返回 HTTP `401`/`403` → 标记 `auth_expired`，提示会话失效重新登录。
- 单资源网络超时/5xx → 保持 `prevData` 不变，标记 `partial_error` 并记录具体失败项名称（如“词表”“原句”“复习记录”），在「今日」与「词本」页展示非阻塞重试横幅。
- 单资源返回 `200 OK` 且 `items.length === 0` → 正常清空为 `[]` 并标记 `empty`。

---

## 3. 低保真交互原型说明

三组关键异常与恢复流程的离线低保真原型位于 `docs/software-engineering/prototypes/`，可直接在任意浏览器离线打开预览：

1. [01-subtitle-replace-guard.html](prototypes/01-subtitle-replace-guard.html)：对比展示换字幕成功、部分坏行确认弹窗、全坏/空文件拦截并保留旧字幕三种状态与文案。
2. [02-replay-missing-media.html](prototypes/02-replay-missing-media.html)：展示缺片/文件失效时的精确提示（不播放其他视频 B）、一键跳转重关联入口以及保留文字复习路径。
3. [03-sync-partial-failure.html](prototypes/03-sync-partial-failure.html)：展示词表局部超时保留旧缓存横幅、无缓存离线空态、一键只读重试及切号隔离状态。
