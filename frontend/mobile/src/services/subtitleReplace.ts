/** 统一安全换字幕校验与原子持久化编排（SE-02，供 LearnScreen 与 PlayerScreen 共用）。 */
import type { LocalMediaEntry, SubtitleCue } from '../types/models';
import type { SubtitleParseResult, SubtitleParseStats } from '../utils/subtitleParser';

export interface SubtitleStorageAdapter {
  parseSubtitle: (content: string) => SubtitleParseResult;
  readCandidateText: (sourceUri: string) => Promise<string>;
  computeHash: (content: string) => Promise<string>;
  writeStagedSubtitle: (params: {
    mediaKey: string;
    originalName: string;
    content: string;
    subtitleHash: string;
  }) => Promise<string>;
  deleteFileSafe: (uri: string) => Promise<void>;
  loadMediaList: (userId: string) => Promise<LocalMediaEntry[]>;
  saveMediaList: (userId: string, list: LocalMediaEntry[]) => Promise<void>;
}

export interface SubtitleCommitResult {
  subtitleUri: string;
  subtitleText: string;
  subtitleHash: string;
  cues: SubtitleCue[];
  stats: SubtitleParseStats;
  updatedEntry: LocalMediaEntry;
}

export type SubtitleReplacePreparation =
  | { status: 'cancelled' }
  | { status: 'invalid'; title: string; message: string; stats: SubtitleParseStats }
  | {
      status: 'ready';
      needsConfirmation: boolean;
      validCount: number;
      skippedCount: number;
      confirmTitle: string;
      confirmMessage: string;
      commit: () => Promise<SubtitleCommitResult>;
    };

/**
 * 预检候选字幕并准备原子替换事务：
 * 1. 先读候选文本并解析，零写入；
 * 2. 无有效字幕时直接返回 invalid，不触碰旧字幕与索引；
 * 3. commit() 先写唯一暂存新文件，再原子更新当前账号索引；任一步失败即清理新建临时文件并保留旧字幕。
 */
export async function prepareSafeSubtitleReplace(params: {
  userId: string;
  mediaKey: string;
  sourceUri: string | null;
  originalName: string | null;
  adapter: SubtitleStorageAdapter;
}): Promise<SubtitleReplacePreparation> {
  const { userId, mediaKey, sourceUri, originalName, adapter } = params;
  if (!sourceUri || !originalName) {
    return { status: 'cancelled' };
  }

  let candidateText = '';
  try {
    candidateText = await adapter.readCandidateText(sourceUri);
  } catch (err) {
    return {
      status: 'invalid',
      title: '读取字幕失败',
      message: `${err instanceof Error ? err.message : '无法读取所选字幕文件'}。原有字幕已保留。`,
      stats: { totalBlocks: 0, validCount: 0, skippedCount: 0, reasons: ['候选文件读取失败'] },
    };
  }

  const parsed = adapter.parseSubtitle(candidateText);
  if (parsed.cues.length === 0) {
    return {
      status: 'invalid',
      title: '未替换字幕',
      message: '所选文件为空或未解析出有效 SRT/VTT 字幕，原有字幕与本地索引已完整保留。',
      stats: parsed.stats,
    };
  }

  const needsConfirmation = parsed.stats.skippedCount > 0;
  const commit = async (): Promise<SubtitleCommitResult> => {
    const subtitleHash = await adapter.computeHash(candidateText);
    const list = await adapter.loadMediaList(userId);
    const target = list.find((item) => item.mediaKey === mediaKey);
    if (!target) {
      throw new Error('未找到对应的本地视频记录，原有字幕未修改');
    }

    let stagedUri: string | null = null;
    try {
      stagedUri = await adapter.writeStagedSubtitle({
        mediaKey,
        originalName,
        content: candidateText,
        subtitleHash,
      });

      const updatedEntry: LocalMediaEntry = {
        ...target,
        subtitleUri: stagedUri,
        subtitleHash,
      };
      const nextList = list.map((item) => (item.mediaKey === mediaKey ? updatedEntry : item));
      await adapter.saveMediaList(userId, nextList);

      return {
        subtitleUri: stagedUri,
        subtitleText: candidateText,
        subtitleHash,
        cues: parsed.cues,
        stats: parsed.stats,
        updatedEntry,
      };
    } catch (err) {
      if (stagedUri) {
        await adapter.deleteFileSafe(stagedUri).catch(() => {});
      }
      throw new Error(
        `保存新字幕失败（${err instanceof Error ? err.message : '写入异常'}），已自动保留原字幕，请重试。`
      );
    }
  };

  return {
    status: 'ready',
    needsConfirmation,
    validCount: parsed.stats.validCount,
    skippedCount: parsed.stats.skippedCount,
    confirmTitle: '检测到部分异常字幕块',
    confirmMessage: `该文件解析出 ${parsed.stats.validCount} 句有效字幕，已跳过 ${parsed.stats.skippedCount} 句异常块。确认后替换，取消将完整保留原字幕。`,
    commit,
  };
}
