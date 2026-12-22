/** SE-03 原句回听精确匹配、旧记录安全降级与防误记计数单测（覆盖 TC08–TC10）。 */
import assert from 'node:assert/strict';

import {
  evaluateReplayConfirmation,
  findActiveCueIndex,
  resolveEffectiveReplayEndSeconds,
  resolveReplayMedia,
} from '../src/utils/replayResolver.ts';

const mediaA = {
  mediaKey: 'media_A_key',
  title: 'Video A',
  videoUri: 'file:///cuelearn/vid_A.mp4',
  subtitleHash: 'hashA',
  lastPositionSeconds: 0,
  durationSeconds: 120,
  importedAt: '2026-12-22T00:00:00.000Z',
};

const mediaB = {
  mediaKey: 'media_B_key',
  title: 'Video B',
  videoUri: 'file:///cuelearn/vid_B.mp4',
  subtitleHash: 'hashB',
  lastPositionSeconds: 0,
  durationSeconds: 90,
  importedAt: '2026-12-22T00:00:00.000Z',
};

const ctxA = {
  id: 'ctx1',
  owner: 'u1',
  word_item: 'w1',
  media_key: 'media_A_key',
  media_title: 'Video A',
  subtitle_hash: 'hashA',
  sentence_index: 2,
  start_seconds: 10,
  end_seconds: 13.5,
  sentence: 'A pragmatic approach saves time.',
};

// TC08: 精确匹配原视频、旧 endSeconds=0 重取字幕与字幕高亮
{
  const res = resolveReplayMedia({
    context: ctxA,
    word: 'pragmatic',
    mediaList: [mediaB, mediaA],
    fileExists: (uri) => uri === mediaA.videoUri,
    returnToReview: true,
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.media.mediaKey, 'media_A_key', '必须精确命中视频 A，不能受列表顺序影响');
    assert.equal(res.target.startSeconds, 10);
    assert.equal(res.target.endSeconds, 13.5);
  }

  const cues = [
    { index: 1, startSeconds: 1, endSeconds: 4, english: 'Intro line', chinese: '开场' },
    {
      index: 2,
      startSeconds: 10,
      endSeconds: 14.2,
      english: 'A pragmatic approach saves time.',
      chinese: '务实的方法节省时间。',
    },
  ];
  const legacyTarget = {
    mediaKey: 'media_A_key',
    startSeconds: 10,
    endSeconds: 0,
    sentence: 'A pragmatic approach saves time.',
    word: 'pragmatic',
  };
  assert.equal(
    resolveEffectiveReplayEndSeconds(legacyTarget, cues),
    14.2,
    '旧收藏 endSeconds=0 应优先从本地匹配字幕重取真实结束时间'
  );
  assert.equal(
    resolveEffectiveReplayEndSeconds(legacyTarget, []),
    13,
    '无法确认本地字幕时应保守降级为 startSeconds + 3'
  );
  assert.equal(findActiveCueIndex(cues, 11.2), 1, '播放进度 11.2s 应高亮第 2 句字幕');
}

// TC09: 仅有无关视频 B 或原视频 A 本地文件已失效时绝不误播
{
  const onlyB = resolveReplayMedia({
    context: ctxA,
    word: 'pragmatic',
    mediaList: [mediaB],
    fileExists: () => true,
  });
  assert.equal(onlyB.ok, false);
  if (!onlyB.ok) {
    assert.equal(onlyB.reason, 'media_not_found');
  }

  const missingFile = resolveReplayMedia({
    context: ctxA,
    word: 'pragmatic',
    mediaList: [mediaA, mediaB],
    fileExists: (uri) => uri !== mediaA.videoUri,
  });
  assert.equal(missingFile.ok, false);
  if (!missingFile.ok) {
    assert.equal(missingFile.reason, 'file_missing');
  }

  const noCtx = resolveReplayMedia({
    context: undefined,
    word: 'pragmatic',
    mediaList: [mediaA],
    fileExists: () => true,
  });
  assert.equal(noCtx.ok, false);
  if (!noCtx.ok) {
    assert.equal(noCtx.reason, 'no_context');
  }
}

// TC10: 未播放、播放器报错、偏离区间与重复 timeUpdate 均不得误记成功
{
  const target = {
    mediaKey: 'media_A_key',
    startSeconds: 10,
    endSeconds: 13.5,
    sentence: 'A pragmatic approach saves time.',
    word: 'pragmatic',
  };

  assert.equal(
    evaluateReplayConfirmation({
      target,
      currentTime: 10.2,
      isPlaying: false,
      alreadyConfirmed: false,
      hasPlayerError: false,
      effectiveEndSeconds: 13.5,
    }).shouldConfirm,
    false,
    '未真实播放（暂停/快速返回）不得计入成功回听'
  );

  assert.equal(
    evaluateReplayConfirmation({
      target,
      currentTime: 10.2,
      isPlaying: true,
      alreadyConfirmed: false,
      hasPlayerError: true,
      effectiveEndSeconds: 13.5,
    }).shouldConfirm,
    false,
    '播放器异常时不得计入成功回听'
  );

  assert.equal(
    evaluateReplayConfirmation({
      target,
      currentTime: 25,
      isPlaying: true,
      alreadyConfirmed: false,
      hasPlayerError: false,
      effectiveEndSeconds: 13.5,
    }).shouldConfirm,
    false,
    '偏离目标原句区间不得计入成功回听'
  );

  const okFirst = evaluateReplayConfirmation({
    target,
    currentTime: 10.4,
    isPlaying: true,
    alreadyConfirmed: false,
    hasPlayerError: false,
    effectiveEndSeconds: 13.5,
  });
  assert.equal(okFirst.shouldConfirm, true);
  assert.equal(okFirst.durationMs, 3500);

  assert.equal(
    evaluateReplayConfirmation({
      target,
      currentTime: 10.8,
      isPlaying: true,
      alreadyConfirmed: true,
      hasPlayerError: false,
      effectiveEndSeconds: 13.5,
    }).shouldConfirm,
    false,
    '同一回听的重复 timeUpdate 回调不得重复计数'
  );
  assert.equal(
    evaluateReplayConfirmation({
      target: { ...target, startSeconds: Number.NaN },
      currentTime: 10.4,
      isPlaying: true,
      alreadyConfirmed: false,
      hasPlayerError: false,
      effectiveEndSeconds: 13.5,
    }).shouldConfirm,
    false,
    '异常 NaN 起始时间不得误触确认'
  );
}

console.log('REPLAY_RESOLVER_TESTS_PASSED | TC08-TC10 + NaN guard verified');
