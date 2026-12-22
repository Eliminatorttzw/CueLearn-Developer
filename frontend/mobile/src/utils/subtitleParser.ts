/** UTF-8 SRT 与 WebVTT 双语字幕解析、诊断统计及时间码格式化工具（SE-01）。 */
import type { SubtitleCue } from '../types/models';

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

const TIMECODE_HMS = /^(\d{1,3}):([0-5]\d):([0-5]\d)(?:[.,](\d{1,3}))?$/;
const TIMECODE_MS = /^(\d{1,3}):([0-5]\d)(?:[.,](\d{1,3}))?$/;

/** 严格解析 HH:MM:SS,mmm 或 MM:SS.mmm 时间码为秒数；非法返回 null，合法 0 秒返回 0。 */
export function parseTimecodeStrict(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned || cleaned.startsWith('-')) return null;

  let m = TIMECODE_HMS.exec(cleaned);
  if (m) {
    const h = Number(m[1]);
    const min = Number(m[2]);
    const sec = Number(m[3]);
    const frac = m[4] ? Number(m[4].padEnd(3, '0')) / 1000 : 0;
    const total = h * 3600 + min * 60 + sec + frac;
    return Number.isFinite(total) && total >= 0 ? total : null;
  }

  m = TIMECODE_MS.exec(cleaned);
  if (m) {
    const min = Number(m[1]);
    const sec = Number(m[2]);
    const frac = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
    const total = min * 60 + sec + frac;
    return Number.isFinite(total) && total >= 0 ? total : null;
  }

  return null;
}

function isMetadataBlock(firstLine: string): boolean {
  const upper = firstLine.trim().toUpperCase();
  return (
    upper.startsWith('WEBVTT') ||
    upper === 'NOTE' ||
    upper.startsWith('NOTE ') ||
    upper.startsWith('NOTE\t') ||
    upper === 'STYLE' ||
    upper.startsWith('STYLE ') ||
    upper === 'REGION' ||
    upper.startsWith('REGION ')
  );
}

/** 解析 SRT 或 WebVTT 文本并返回结构化双语字幕与跳过诊断统计。 */
export function parseSubtitleWithStats(content: string): SubtitleParseResult {
  if (!content || !content.trim()) {
    return {
      cues: [],
      stats: { totalBlocks: 0, validCount: 0, skippedCount: 0, reasons: ['字幕内容为空'] },
    };
  }

  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  const reasons: string[] = [];
  let totalBlocks = 0;
  let skippedCount = 0;

  for (const rawBlock of blocks) {
    const lines = rawBlock
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (isMetadataBlock(lines[0])) continue;

    totalBlocks += 1;
    const arrowIdx = lines.findIndex((line) => line.includes('-->'));
    if (arrowIdx === -1) {
      skippedCount += 1;
      reasons.push(`第 ${totalBlocks} 块缺少时间轴箭头`);
      continue;
    }

    const timeParts = lines[arrowIdx].split('-->');
    if (timeParts.length !== 2) {
      skippedCount += 1;
      reasons.push(`第 ${totalBlocks} 块时间轴格式异常`);
      continue;
    }

    const startRaw = timeParts[0].trim();
    const endSegment = timeParts[1].trim();
    const endRaw = endSegment ? endSegment.split(/\s+/)[0] : '';

    const startSeconds = parseTimecodeStrict(startRaw);
    const endSeconds = parseTimecodeStrict(endRaw);
    if (startSeconds === null || endSeconds === null) {
      skippedCount += 1;
      reasons.push(`第 ${totalBlocks} 块时间码非法`);
      continue;
    }
    if (endSeconds <= startSeconds) {
      skippedCount += 1;
      reasons.push(`第 ${totalBlocks} 块结束时间不大于开始时间`);
      continue;
    }

    const textLines = lines.slice(arrowIdx + 1);
    if (textLines.length === 0) {
      skippedCount += 1;
      reasons.push(`第 ${totalBlocks} 块缺少字幕正文`);
      continue;
    }

    const english = textLines[0];
    const chinese = textLines.length > 1 ? textLines.slice(1).join(' ') : '';
    cues.push({
      index: cues.length + 1,
      startSeconds,
      endSeconds,
      english,
      chinese,
    });
  }

  return {
    cues,
    stats: {
      totalBlocks,
      validCount: cues.length,
      skippedCount,
      reasons,
    },
  };
}

/** 解析 SRT 或 VTT 文本为结构化逐句双语字幕列表（保持既有导出签名兼容）。 */
export function parseSubtitleText(content: string): SubtitleCue[] {
  return parseSubtitleWithStats(content).cues;
}

/** 将秒数格式化为 MM:SS，供播放进度与字幕时间码展示。 */
export function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
