/** 本地安全凭据、持久化媒体库、按账号隔离的快照缓存与待同步队列（兼容 v1/v2 旧本地数据）。 */
import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

import type { ThemePreference } from '../theme/tokens';
import type { AuthSession, LocalMediaEntry, SummaryResponseV3 } from '../types/models';
import { parseSubtitleWithStats } from '../utils/subtitleParser';
import {
  prepareSafeSubtitleReplace,
  type SubtitleReplacePreparation,
  type SubtitleStorageAdapter,
} from './subtitleReplace';

const KEY_SESSION = 'cuelearn_auth_session_v1';
const KEY_BASE_URL = 'cuelearn_api_base_url_v1';
const KEY_THEME_PREF = 'cuelearn_theme_pref_v3';
const KEY_REDUCED_MOTION = 'cuelearn_reduced_motion_v3';

export const DEFAULT_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://8.153.177.51:18080';

function ensureMediaDir(): Directory {
  const dir = new Directory(Paths.document, 'cuelearn-media');
  dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function getSafeUserId(userId: string): string {
  return userId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'anon';
}

function getLibraryIndexFile(userId: string): File {
  return new File(ensureMediaDir(), `library_${getSafeUserId(userId)}.json`);
}

function getSummaryCacheFile(userId: string): File {
  return new File(ensureMediaDir(), `summary_cache_${getSafeUserId(userId)}.json`);
}

function getPendingQueueFile(userId: string): File {
  return new File(ensureMediaDir(), `pending_events_${getSafeUserId(userId)}.json`);
}

export async function loadSession(): Promise<AuthSession | null> {
  const raw = await SecureStore.getItemAsync(KEY_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export async function saveSession(session: AuthSession): Promise<void> {
  await SecureStore.setItemAsync(KEY_SESSION, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_SESSION);
}

export async function loadApiBaseUrl(): Promise<string> {
  const saved = await SecureStore.getItemAsync(KEY_BASE_URL);
  return saved && saved.trim() ? saved.trim().replace(/\/+$/, '') : DEFAULT_API_BASE_URL;
}

export async function saveApiBaseUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '');
  await SecureStore.setItemAsync(KEY_BASE_URL, cleaned);
  return cleaned;
}

export async function loadThemePreference(): Promise<ThemePreference> {
  const val = await SecureStore.getItemAsync(KEY_THEME_PREF);
  return val === 'dark' || val === 'light' || val === 'system' ? val : 'system';
}

export async function saveThemePreference(pref: ThemePreference): Promise<void> {
  await SecureStore.setItemAsync(KEY_THEME_PREF, pref);
}

export async function loadReducedMotionPref(): Promise<boolean> {
  return (await SecureStore.getItemAsync(KEY_REDUCED_MOTION)) === '1';
}

export async function saveReducedMotionPref(val: boolean): Promise<void> {
  await SecureStore.setItemAsync(KEY_REDUCED_MOTION, val ? '1' : '0');
}

/** 读取当前账号在手机本地已导入的视频资料列表（兼容 v1/v2 升级保留）。 */
export async function loadLocalMediaList(userId: string): Promise<LocalMediaEntry[]> {
  const indexFile = getLibraryIndexFile(userId);
  if (!indexFile.exists) return [];
  try {
    const raw = await indexFile.text();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalMediaEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveLocalMediaList(userId: string, list: LocalMediaEntry[]): Promise<void> {
  const indexFile = getLibraryIndexFile(userId);
  indexFile.write(JSON.stringify(list, null, 2));
}

/** 按账号缓存最近一次成功获取的今日汇总（断网时显示离线提示，切号严格隔离）。 */
export async function saveCachedSummary(userId: string, summary: SummaryResponseV3): Promise<void> {
  try {
    const f = getSummaryCacheFile(userId);
    f.write(JSON.stringify(summary));
  } catch {
    // 忽略缓存写入异常
  }
}

export async function loadCachedSummary(userId: string): Promise<SummaryResponseV3 | null> {
  try {
    const f = getSummaryCacheFile(userId);
    if (!f.exists) return null;
    return JSON.parse(await f.text()) as SummaryResponseV3;
  } catch {
    return null;
  }
}

/** 退出登录时清理当前账号的待同步队列（绝不串号重放，同时保留用户本地已导入视频）。 */
export async function clearUserVolatileCache(userId: string): Promise<void> {
  try {
    const qf = getPendingQueueFile(userId);
    if (qf.exists) qf.delete();
  } catch {
    // 忽略清理异常
  }
}

export async function persistPickedVideo(
  userId: string,
  sourceUri: string,
  originalName: string,
  fileSize?: number
): Promise<LocalMediaEntry> {
  const mediaDir = ensureMediaDir();
  const safeName = originalName.replace(/[^\w.\-\u4e00-\u9fa5]/g, '_');
  const mediaKey = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${originalName}:${fileSize ?? 0}`
  );
  const shortKey = mediaKey.slice(0, 12);
  const destFile = new File(mediaDir, `vid_${shortKey}_${safeName}`);
  if (destFile.exists) {
    destFile.delete();
  }
  const srcFile = new File(sourceUri);
  await srcFile.copy(destFile);

  const existing = await loadLocalMediaList(userId);
  const title = originalName.replace(/\.[^.]+$/, '');
  const prev = existing.find((item) => item.mediaKey === mediaKey);
  const entry: LocalMediaEntry = {
    mediaKey,
    title,
    videoUri: destFile.uri,
    subtitleUri: prev?.subtitleUri,
    subtitleHash: prev?.subtitleHash ?? '',
    lastPositionSeconds: prev?.lastPositionSeconds ?? 0,
    durationSeconds: prev?.durationSeconds ?? 0,
    importedAt: new Date().toISOString(),
  };
  const updated = [entry, ...existing.filter((item) => item.mediaKey !== mediaKey)];
  await saveLocalMediaList(userId, updated);
  return entry;
}

/** 构建面向 Expo 文件系统的原子换字幕存储适配器（SE-02，先写唯一新文件，绝不提前删除旧字幕）。 */
export function createExpoSubtitleStorageAdapter(): SubtitleStorageAdapter {
  return {
    parseSubtitle: parseSubtitleWithStats,
    readCandidateText: async (sourceUri: string) => {
      const srcFile = new File(sourceUri);
      if (!srcFile.exists) {
        throw new Error('所选字幕文件不可访问');
      }
      return await srcFile.text();
    },
    computeHash: async (content: string) => {
      return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, content);
    },
    writeStagedSubtitle: async ({ mediaKey, originalName, content, subtitleHash }) => {
      const mediaDir = ensureMediaDir();
      const safeName = originalName.replace(/[^\w.\-\u4e00-\u9fa5]/g, '_');
      const uniqueTag = `${Date.now().toString(36)}_${subtitleHash.slice(0, 8)}`;
      const destFile = new File(mediaDir, `sub_${mediaKey.slice(0, 12)}_${uniqueTag}_${safeName}`);
      destFile.write(content);
      return destFile.uri;
    },
    deleteFileSafe: async (uri: string) => {
      try {
        const f = new File(uri);
        if (f.exists) f.delete();
      } catch {
        // 清理临时文件失败不覆盖主错误
      }
    },
    loadMediaList: loadLocalMediaList,
    saveMediaList: saveLocalMediaList,
  };
}

/** 供学习页与播放器共用的安全换字幕预检入口（SE-02）。 */
export async function prepareSubtitleReplaceForMedia(
  userId: string,
  mediaKey: string,
  sourceUri: string | null,
  originalName: string | null
): Promise<SubtitleReplacePreparation> {
  return prepareSafeSubtitleReplace({
    userId,
    mediaKey,
    sourceUri,
    originalName,
    adapter: createExpoSubtitleStorageAdapter(),
  });
}

export async function persistSubtitleForMedia(
  userId: string,
  mediaKey: string,
  sourceUri: string,
  originalName: string
): Promise<{ subtitleUri: string; subtitleText: string; subtitleHash: string }> {
  const prep = await prepareSubtitleReplaceForMedia(userId, mediaKey, sourceUri, originalName);
  if (prep.status !== 'ready') {
    throw new Error(prep.status === 'invalid' ? prep.message : '已取消选择字幕');
  }
  const committed = await prep.commit();
  return {
    subtitleUri: committed.subtitleUri,
    subtitleText: committed.subtitleText,
    subtitleHash: committed.subtitleHash,
  };
}

export async function readLocalSubtitleText(subtitleUri?: string): Promise<string> {
  if (!subtitleUri) return '';
  const f = new File(subtitleUri);
  if (!f.exists) return '';
  return await f.text();
}

export async function updateMediaProgress(
  userId: string,
  mediaKey: string,
  lastPositionSeconds: number,
  durationSeconds: number
): Promise<void> {
  const list = await loadLocalMediaList(userId);
  const next = list.map((item) =>
    item.mediaKey === mediaKey
      ? {
          ...item,
          lastPositionSeconds,
          durationSeconds: durationSeconds > 0 ? durationSeconds : item.durationSeconds,
        }
      : item
  );
  await saveLocalMediaList(userId, next);
}

/** 检查本机视频文件是否仍存在（用于媒体失效提醒与一键重新关联）。 */
export function isLocalFileAvailable(uri?: string): boolean {
  if (!uri) return false;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}
