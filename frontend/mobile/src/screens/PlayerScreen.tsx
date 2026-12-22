/** 播放器专注页（实色高对比分区、逐句双语高亮、放大词条无障碍模式、底部实色词义面板，无毛玻璃）。 */
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ActionButton, SurfaceCard } from '../components/AppScaffold';
import { lookupLocalWord, normalizeWord } from '../data/courseDictionary';
import { collectWordWithContext, recordStudyBehavior } from '../services/api';
import {
  prepareSubtitleReplaceForMedia,
  readLocalSubtitleText,
  updateMediaProgress,
} from '../services/storage';
import { RADIUS, SPACING, useAppTheme } from '../theme/tokens';
import type { AuthSession, LocalMediaEntry, ReplayTarget, SubtitleCue } from '../types/models';
import {
  evaluateReplayConfirmation,
  findActiveCueIndex,
  resolveEffectiveReplayEndSeconds,
} from '../utils/replayResolver';
import { formatSeconds, parseSubtitleText } from '../utils/subtitleParser';

interface Props {
  baseUrl: string;
  session: AuthSession;
  media: LocalMediaEntry;
  replayTarget?: ReplayTarget | null;
  onBack: (replaySucceeded?: boolean) => void;
  onWordCollected: () => void;
  onMediaUpdated: () => void;
}

export function PlayerScreen({
  baseUrl,
  session,
  media,
  replayTarget,
  onBack,
  onWordCollected,
  onMediaUpdated,
}: Props) {
  const { palette } = useAppTheme();
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [subtitleHash, setSubtitleHash] = useState(media.subtitleHash);
  const [currentTime, setCurrentTime] = useState(
    replayTarget ? replayTarget.startSeconds : media.lastPositionSeconds
  );
  const [largeTokenMode, setLargeTokenMode] = useState(false);

  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedMeaning, setSelectedMeaning] = useState('');
  const [selectedPhonetic, setSelectedPhonetic] = useState('');
  const [selectedCue, setSelectedCue] = useState<SubtitleCue | null>(null);
  const [savingWord, setSavingWord] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const wordOpenAtRef = useRef<number>(Date.now());
  const replayConfirmedRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const playerErrorRef = useRef<boolean>(false);
  const cuesRef = useRef<SubtitleCue[]>([]);
  const lastSeekLogRef = useRef<{ cueIndex: number; at: number }>({ cueIndex: -1, at: 0 });

  useEffect(() => {
    cuesRef.current = cues;
  }, [cues]);

  useEffect(() => {
    replayConfirmedRef.current = false;
  }, [replayTarget]);

  const player = useVideoPlayer(media.videoUri, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
    const initSec = replayTarget ? replayTarget.startSeconds : media.lastPositionSeconds;
    if (initSec > 0) p.currentTime = initSec;
    p.play();
  });

  useEffect(() => {
    let active = true;
    (async () => {
      const txt = await readLocalSubtitleText(media.subtitleUri);
      if (active && txt) setCues(parseSubtitleText(txt));
    })();
    return () => {
      active = false;
    };
  }, [media.subtitleUri]);

  useEffect(() => {
    const playSub = player.addListener('playingChange', (payload) => {
      isPlayingRef.current = Boolean(payload.isPlaying);
    });
    const statusSub = player.addListener('statusChange', (payload) => {
      playerErrorRef.current = payload.status === 'error';
      if (payload.status === 'error') {
        isPlayingRef.current = false;
      }
    });
    const timeSub = player.addListener('timeUpdate', (payload) => {
      const sec = payload.currentTime ?? 0;
      setCurrentTime(sec);
      if (!replayTarget) return;
      const effectiveEnd = resolveEffectiveReplayEndSeconds(replayTarget, cuesRef.current);
      const check = evaluateReplayConfirmation({
        target: replayTarget,
        currentTime: sec,
        isPlaying: isPlayingRef.current || Boolean(player.playing),
        alreadyConfirmed: replayConfirmedRef.current,
        hasPlayerError: playerErrorRef.current,
        effectiveEndSeconds: effectiveEnd,
      });
      if (check.shouldConfirm) {
        replayConfirmedRef.current = true;
        recordStudyBehavior(baseUrl, session, {
          word: replayTarget.word,
          eventType: 'context_replay',
          durationMs: check.durationMs,
        }).catch(() => {});
      }
    });
    return () => {
      playSub.remove();
      statusSub.remove();
      timeSub.remove();
    };
  }, [player, replayTarget, baseUrl, session]);

  const handleLeave = async () => {
    try {
      await updateMediaProgress(session.userId, media.mediaKey, currentTime, player.duration || 0);
      onMediaUpdated();
    } catch {
      // 忽略进度保存异常
    }
    onBack(replayConfirmedRef.current);
  };

  const handleImportSubtitle = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      const prep = await prepareSubtitleReplaceForMedia(
        session.userId,
        media.mediaKey,
        asset.uri,
        asset.name
      );
      if (prep.status === 'cancelled') return;
      if (prep.status === 'invalid') {
        Alert.alert(prep.title, prep.message);
        return;
      }

      const applyCommit = async () => {
        try {
          const committed = await prep.commit();
          setCues(committed.cues);
          setSubtitleHash(committed.subtitleHash);
          onMediaUpdated();
          const skipSuffix =
            committed.stats.skippedCount > 0 ? `（跳过 ${committed.stats.skippedCount} 句异常块）` : '';
          setToastMsg(`已导入 ${committed.cues.length} 句双语字幕${skipSuffix}`);
        } catch (err) {
          Alert.alert('导入字幕失败', err instanceof Error ? err.message : '保存失败，原有字幕已保留');
        }
      };

      if (prep.needsConfirmation) {
        Alert.alert(prep.confirmTitle, prep.confirmMessage, [
          { text: '取消（保留原字幕）', style: 'cancel' },
          { text: `确认替换 (${prep.validCount} 句)`, onPress: () => void applyCommit() },
        ]);
        return;
      }
      await applyCommit();
    } catch (err) {
      Alert.alert('导入字幕失败', err instanceof Error ? err.message : '请重试');
    }
  };

  const handleSeekCue = (cue: SubtitleCue) => {
    if (playerErrorRef.current) {
      Alert.alert('播放器暂不可用', '当前视频加载异常，请返回检查本机媒体文件。');
      return;
    }
    player.currentTime = cue.startSeconds;
    player.play();
    setCurrentTime(cue.startSeconds);

    const now = Date.now();
    if (lastSeekLogRef.current.cueIndex === cue.index && now - lastSeekLogRef.current.at < 1500) {
      return;
    }
    lastSeekLogRef.current = { cueIndex: cue.index, at: now };

    for (const tk of cue.english.split(/\s+/)) {
      const entry = lookupLocalWord(tk);
      if (entry) {
        recordStudyBehavior(baseUrl, session, {
          word: entry.word,
          eventType: 'context_replay',
          durationMs: Math.max(1500, Math.round((cue.endSeconds - cue.startSeconds) * 1000)),
        }).catch(() => {});
        break;
      }
    }
  };

  const handleTapWord = (rawToken: string, cue: SubtitleCue) => {
    const word = normalizeWord(rawToken);
    if (!word || word.length < 2) return;
    player.pause();
    const dict = lookupLocalWord(word);
    setSelectedWord(word);
    setSelectedPhonetic(dict?.phonetic ?? '');
    setSelectedMeaning(dict?.meaning ?? '');
    setSelectedCue(cue);
    setToastMsg(null);
    wordOpenAtRef.current = Date.now();

    recordStudyBehavior(baseUrl, session, {
      word,
      eventType: 'word_lookup',
      durationMs: 1500,
    }).catch(() => {});
  };

  const handleCollectWord = async () => {
    if (!selectedWord || !selectedCue) return;
    if (!selectedMeaning.trim()) {
      Alert.alert('请填写词义', '内置词典未收录该词，请手动填写中文释义后再收藏。');
      return;
    }
    setSavingWord(true);
    try {
      const dwellMs = Math.max(1000, Date.now() - wordOpenAtRef.current);
      await collectWordWithContext(baseUrl, session, {
        word: selectedWord,
        meaning: selectedMeaning,
        mediaKey: media.mediaKey,
        mediaTitle: media.title,
        subtitleHash: subtitleHash || 'local',
        sentenceIndex: selectedCue.index,
        startSeconds: selectedCue.startSeconds,
        endSeconds: selectedCue.endSeconds,
        sentence: selectedCue.english,
      });
      await recordStudyBehavior(baseUrl, session, {
        word: selectedWord,
        eventType: 'study_dwell',
        durationMs: dwellMs,
      }).catch(() => {});
      onWordCollected();
      setToastMsg(`已收藏 “${selectedWord}” (${formatSeconds(selectedCue.startSeconds)})`);
      setSelectedWord(null);
      player.play();
    } catch (err) {
      Alert.alert('收藏失败', err instanceof Error ? err.message : '请检查网络后重试');
    } finally {
      setSavingWord(false);
    }
  };

  const activeCueIndex = findActiveCueIndex(cues, currentTime);

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View style={[styles.topBar, { borderBottomColor: palette.border, backgroundColor: palette.surface }]}>
        <Pressable onPress={handleLeave} accessibilityRole="button" accessibilityLabel="返回" style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={palette.primary} />
          <Text style={[styles.backText, { color: palette.primary }]}>返回</Text>
        </Pressable>
        <Text style={[styles.topTitle, { color: palette.textPrimary }]} numberOfLines={1}>
          {replayTarget ? `回听原句 · ${replayTarget.word}` : media.title}
        </Text>
        <Pressable onPress={handleImportSubtitle} style={styles.topActionBtn}>
          <Text style={{ color: palette.primary, fontSize: 13.5, fontWeight: '700' }}>
            {cues.length > 0 ? '换字幕' : '导入字幕'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.videoWrap}>
        <VideoView player={player} style={styles.video} nativeControls contentFit="contain" />
      </View>

      {replayTarget ? (
        <View style={[styles.banner, { backgroundColor: palette.primarySoftBg, borderColor: palette.primaryBorder }]}>
          <Text style={{ color: palette.textPrimary, fontSize: 13, fontWeight: '600', flex: 1 }} numberOfLines={2}>
            已定位至 {formatSeconds(replayTarget.startSeconds)}：“{replayTarget.sentence}”
          </Text>
          <ActionButton title="返回练习" compact onPress={handleLeave} />
        </View>
      ) : null}

      {toastMsg ? (
        <View style={[styles.banner, { backgroundColor: palette.successBg, borderColor: palette.successBorder }]}>
          <Text style={{ color: palette.success, fontSize: 13, fontWeight: '700' }}>{toastMsg}</Text>
        </View>
      ) : null}

      <View style={styles.subBar}>
        <Text style={{ color: palette.textSecondary, fontSize: 13, fontWeight: '700' }}>
          逐句字幕 · 点句回听 · 点词查义
        </Text>
        <Pressable
          onPress={() => setLargeTokenMode((v) => !v)}
          accessibilityRole="button"
          style={[
            styles.modeChip,
            {
              backgroundColor: largeTokenMode ? palette.primarySoftBg : palette.surface,
              borderColor: largeTokenMode ? palette.primary : palette.border,
            },
          ]}
        >
          <Text style={{ color: largeTokenMode ? palette.primary : palette.textSecondary, fontSize: 12, fontWeight: '700' }}>
            {largeTokenMode ? '标准行' : '放大词表'}
          </Text>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.cueContent} showsVerticalScrollIndicator={false}>
        {cues.length === 0 ? (
          <SurfaceCard style={{ gap: 12 }}>
            <Text style={{ color: palette.textSecondary, fontSize: 14, lineHeight: 21 }}>
              当前视频尚未关联字幕。导入 .srt 或 .vtt 文件后即可逐句高亮并点词收藏。
            </Text>
            <ActionButton title="选择本地 SRT / VTT 字幕" variant="secondary" icon="document-text-outline" onPress={handleImportSubtitle} />
          </SurfaceCard>
        ) : (
          cues.map((cue, idx) => {
            const isActive = idx === activeCueIndex;
            const tokens = cue.english.split(/\s+/);
            return (
              <Pressable
                key={cue.index}
                onPress={() => handleSeekCue(cue)}
                style={[
                  styles.cueRow,
                  {
                    backgroundColor: isActive ? palette.surface : palette.bg,
                    borderColor: isActive ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.cueTime, { color: isActive ? palette.primary : palette.textMuted }]}>
                  {formatSeconds(cue.startSeconds)}
                </Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={styles.tokenWrap}>
                    {tokens.map((tk, tIdx) => {
                      const isTarget = lookupLocalWord(tk) !== null;
                      return (
                        <Pressable
                          key={`${cue.index}-${tIdx}`}
                          onPress={() => handleTapWord(tk, cue)}
                          style={[
                            largeTokenMode && styles.largeTokenChip,
                            isTarget && {
                              backgroundColor: palette.primarySoftBg,
                              borderColor: palette.primaryBorder,
                              borderWidth: 1,
                              borderRadius: 6,
                              paddingHorizontal: 6,
                              paddingVertical: 2,
                              marginRight: 4,
                              marginVertical: 2,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: largeTokenMode ? 18 : 15.5,
                              lineHeight: largeTokenMode ? 26 : 23,
                              color: isTarget ? palette.primary : palette.textPrimary,
                              fontWeight: isTarget || isActive ? '700' : '400',
                            }}
                          >
                            {tk}{' '}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {cue.chinese ? (
                    <Text style={{ color: palette.textSecondary, fontSize: 13.5, lineHeight: 19 }}>{cue.chinese}</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* 实色底部词义面板 */}
      {selectedWord && selectedCue ? (
        <View style={[styles.sheet, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
          <View style={styles.sheetTop}>
            <View>
              <Text style={[styles.sheetWord, { color: palette.textPrimary }]}>{selectedWord}</Text>
              {selectedPhonetic ? (
                <Text style={{ color: palette.textSecondary, fontSize: 13, marginTop: 2 }}>{selectedPhonetic}</Text>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                setSelectedWord(null);
                player.play();
              }}
              accessibilityLabel="关闭词卡"
              style={[styles.closeBtn, { backgroundColor: palette.surfaceElevated }]}
            >
              <Ionicons name="close" size={20} color={palette.textSecondary} />
            </Pressable>
          </View>

          <Text style={{ color: palette.textSecondary, fontSize: 13 }} numberOfLines={2}>
            原句（{formatSeconds(selectedCue.startSeconds)}）：{selectedCue.english}
          </Text>

          <TextInput
            style={[
              styles.meaningInput,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border, color: palette.textPrimary },
            ]}
            value={selectedMeaning}
            onChangeText={setSelectedMeaning}
            placeholder="输入或编辑中文释义"
            placeholderTextColor={palette.textMuted}
          />

          <ActionButton
            title="收藏这个词和原句"
            icon="bookmark-outline"
            onPress={handleCollectWord}
            loading={savingWord}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 54,
    borderBottomWidth: 1,
    gap: 8,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 2 },
  backText: { fontSize: 15, fontWeight: '700' },
  topTitle: { flex: 1, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  topActionBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  videoWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000000' },
  video: { width: '100%', height: '100%' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  subBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  cueContent: { paddingHorizontal: 16, paddingBottom: 28, gap: 10 },
  cueRow: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  cueTime: { width: 42, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 3 },
  tokenWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  largeTokenChip: { paddingVertical: 4, paddingHorizontal: 4 },
  sheet: {
    borderTopWidth: 1,
    paddingHorizontal: SPACING.page,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  sheetWord: { fontSize: 26, fontWeight: '800' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  meaningInput: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    minHeight: 46,
    fontSize: 15,
  },
});
