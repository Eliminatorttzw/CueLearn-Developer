/** SE-03 原句回听精确媒体定位、旧记录安全降级与真实播放确认护栏。 */
import type {
  LocalMediaEntry,
  ReplayTarget,
  SubtitleCue,
  WordContextRecord,
} from '../types/models';

export type ReplayResolution =
  | { ok: true; media: LocalMediaEntry; target: ReplayTarget }
  | {
      ok: false;
      reason: 'no_context' | 'media_not_found' | 'file_missing';
      title: string;
      message: string;
    };

/**
 * 严格按 media_key 精确查找目标视频并校验本机文件存在性，
 * 绝不回退至 mediaList[0]，防止缺片时误播无关视频。
 */
export function resolveReplayMedia(params: {
  context?: WordContextRecord;
  word: string;
  mediaList: LocalMediaEntry[];
  fileExists: (uri?: string) => boolean;
  returnToReview?: boolean;
}): ReplayResolution {
  const { context, word, mediaList, fileExists, returnToReview } = params;
  if (!context) {
    return {
      ok: false,
      reason: 'no_context',
      title: '暂无原句出处',
      message: '该词尚未绑定视频原句，可直接查看词义并继续文字复习。',
    };
  }

  const exactMedia = mediaList.find((m) => m.mediaKey === context.media_key);
  if (!exactMedia) {
    return {
      ok: false,
      reason: 'media_not_found',
      title: '本机缺少原句对应视频',
      message:
        '未在本机找到该原句所属视频（为避免误播，不会播放其他视频）。请前往「学习」页重新关联原视频，缺片时仍可继续文字复习。',
    };
  }

  if (!fileExists(exactMedia.videoUri)) {
    return {
      ok: false,
      reason: 'file_missing',
      title: '原视频文件已移动或清理',
      message:
        '原句关联的本机视频文件已失效，请前往「学习」页重新导入对应视频；当前仍可继续完成文字复习。',
    };
  }

  return {
    ok: true,
    media: exactMedia,
    target: {
      mediaKey: exactMedia.mediaKey,
      startSeconds: Math.max(0, context.start_seconds || 0),
      endSeconds: Math.max(0, context.end_seconds || 0),
      sentence: context.sentence,
      word,
      returnToReview,
    },
  };
}

/**
 * 当历史收藏记录的 endSeconds 因旧解析缺陷异常（<= startSeconds）时，
 * 优先从当前视频匹配字幕中安全重取真实结束秒数；无法确认则保守降级为 +3 秒，不改写云端历史。
 */
export function resolveEffectiveReplayEndSeconds(
  target: ReplayTarget,
  cues: SubtitleCue[]
): number {
  if (Number.isFinite(target.endSeconds) && target.endSeconds > target.startSeconds) {
    return target.endSeconds;
  }

  const normalizedSentence = target.sentence.trim().toLowerCase();
  if (normalizedSentence && cues.length > 0) {
    const bySentence = cues.find(
      (c) =>
        c.endSeconds > c.startSeconds &&
        c.english.trim().toLowerCase() === normalizedSentence &&
        Math.abs(c.startSeconds - target.startSeconds) <= 1.5
    );
    if (bySentence) return bySentence.endSeconds;
  }

  const byStart = cues.find(
    (c) =>
      c.endSeconds > c.startSeconds &&
      Math.abs(c.startSeconds - target.startSeconds) <= 0.5
  );
  if (byStart) return byStart.endSeconds;

  return target.startSeconds + 3;
}

/**
 * 评估是否满足“真实回听成功”条件：
 * 必须正在播放、无播放器错误、尚未确认过、且播放进度真实进入目标原句区间。
 */
export function evaluateReplayConfirmation(params: {
  target: ReplayTarget | null;
  currentTime: number;
  isPlaying: boolean;
  alreadyConfirmed: boolean;
  hasPlayerError: boolean;
  effectiveEndSeconds: number;
}): { shouldConfirm: boolean; durationMs: number } {
  const { target, currentTime, isPlaying, alreadyConfirmed, hasPlayerError, effectiveEndSeconds } =
    params;
  if (!target || !isPlaying || hasPlayerError || alreadyConfirmed) {
    return { shouldConfirm: false, durationMs: 0 };
  }
  if (
    !Number.isFinite(currentTime) ||
    !Number.isFinite(target.startSeconds) ||
    target.startSeconds < 0 ||
    !Number.isFinite(effectiveEndSeconds)
  ) {
    return { shouldConfirm: false, durationMs: 0 };
  }

  const windowStart = Math.max(0, target.startSeconds - 0.5);
  const windowEnd = Math.max(target.startSeconds + 0.5, effectiveEndSeconds) + 0.5;
  if (currentTime < windowStart || currentTime > windowEnd) {
    return { shouldConfirm: false, durationMs: 0 };
  }

  const spanMs = Math.round((effectiveEndSeconds - target.startSeconds) * 1000);
  return {
    shouldConfirm: true,
    durationMs: Math.max(2000, spanMs),
  };
}

/** 按实际播放时间查找当前应高亮的字幕索引。 */
export function findActiveCueIndex(cues: SubtitleCue[], currentTime: number): number {
  if (!Number.isFinite(currentTime) || cues.length === 0) return -1;
  return cues.findIndex(
    (c) => currentTime >= c.startSeconds - 0.15 && currentTime <= c.endSeconds + 0.3
  );
}
