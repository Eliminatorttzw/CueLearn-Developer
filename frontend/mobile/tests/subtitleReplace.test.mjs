/** SE-02 统一安全换字幕隔离测试与故障注入测试（覆盖 TC05–TC07，直接调用生产函数）。 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { prepareSafeSubtitleReplace } from '../src/services/subtitleReplace.ts';
import { parseSubtitleWithStats } from '../src/utils/subtitleParser.ts';

function createTempFsAdapter(baseDir, initialMediaList, opts = {}) {
  const indexPath = path.join(baseDir, 'library_u1.json');
  fs.writeFileSync(indexPath, JSON.stringify(initialMediaList, null, 2), 'utf8');
  const deletedUris = [];

  return {
    indexPath,
    deletedUris,
    adapter: {
      parseSubtitle: parseSubtitleWithStats,
      readCandidateText: async (uri) => fs.readFileSync(uri, 'utf8'),
      computeHash: async (content) => crypto.createHash('sha256').update(content).digest('hex'),
      writeStagedSubtitle: async ({ mediaKey, originalName, content, subtitleHash }) => {
        if (opts.failStageWrite) {
          throw new Error('模拟磁盘空间不足：暂存写入失败');
        }
        const safeName = originalName.replace(/[^\w.-]/g, '_');
        const dest = path.join(baseDir, `sub_${mediaKey.slice(0, 8)}_${subtitleHash.slice(0, 8)}_${safeName}`);
        fs.writeFileSync(dest, content, 'utf8');
        return dest;
      },
      deleteFileSafe: async (uri) => {
        deletedUris.push(uri);
        if (fs.existsSync(uri)) fs.unlinkSync(uri);
      },
      loadMediaList: async () => JSON.parse(fs.readFileSync(indexPath, 'utf8')),
      saveMediaList: async (_userId, list) => {
        if (opts.failIndexWrite) {
          throw new Error('模拟索引写入中断');
        }
        fs.writeFileSync(indexPath, JSON.stringify(list, null, 2), 'utf8');
      },
    },
  };
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cuelearn-se02-'));
try {
  const oldSubPath = path.join(tmpRoot, 'demo.srt');
  const oldContent = '1\n00:00:01,000 --> 00:00:03,500\nOld valid line\n旧有效字幕\n';
  fs.writeFileSync(oldSubPath, oldContent, 'utf8');
  const oldHash = crypto.createHash('sha256').update(oldContent).digest('hex');

  const initialEntry = {
    mediaKey: 'media_key_alpha_001',
    title: 'Demo Video',
    videoUri: path.join(tmpRoot, 'demo.mp4'),
    subtitleUri: oldSubPath,
    subtitleHash: oldHash,
    lastPositionSeconds: 12,
    durationSeconds: 60,
    importedAt: '2026-12-22T00:00:00.000Z',
  };

  // TC05: 取消、空文件、同名坏字幕均不触碰旧文件与索引
  {
    const env = createTempFsAdapter(tmpRoot, [initialEntry]);

    const cancelled = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: null,
      originalName: null,
      adapter: env.adapter,
    });
    assert.equal(cancelled.status, 'cancelled');

    const emptyCandidate = path.join(tmpRoot, 'empty.srt');
    fs.writeFileSync(emptyCandidate, '   \n', 'utf8');
    const emptyRes = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: emptyCandidate,
      originalName: 'demo.srt',
      adapter: env.adapter,
    });
    assert.equal(emptyRes.status, 'invalid');

    const badCandidate = path.join(tmpRoot, 'bad_same_name.srt');
    fs.writeFileSync(badCandidate, '1\n00:05.000 --> 00:02.000\nReversed bad cue\n', 'utf8');
    const badRes = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: badCandidate,
      originalName: 'demo.srt',
      adapter: env.adapter,
    });
    assert.equal(badRes.status, 'invalid');

    // 验证旧字幕文件、索引与哈希毫发无损
    assert.equal(fs.readFileSync(oldSubPath, 'utf8'), oldContent);
    const persisted = await env.adapter.loadMediaList('u1');
    assert.equal(persisted[0].subtitleUri, oldSubPath);
    assert.equal(persisted[0].subtitleHash, oldHash);
  }

  // TC06: 部分坏行需确认、确认后成功替换并可持久化重读（且保留进度字段）
  {
    const env = createTempFsAdapter(tmpRoot, [initialEntry]);
    const mixedCandidate = path.join(tmpRoot, 'mixed.vtt');
    const mixedContent =
      'WEBVTT\n\n00:00.000 --> 00:02.000\nValid cue\n有效句\n\n00:05.000 --> 00:03.000\nBad cue\n';
    fs.writeFileSync(mixedCandidate, mixedContent, 'utf8');

    const prep = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: mixedCandidate,
      originalName: 'mixed.vtt',
      adapter: env.adapter,
    });
    assert.equal(prep.status, 'ready');
    assert.equal(prep.needsConfirmation, true);
    assert.equal(prep.validCount, 1);
    assert.equal(prep.skippedCount, 1);

    // 模拟用户确认前，索引仍指向旧字幕
    const beforeCommit = await env.adapter.loadMediaList('u1');
    assert.equal(beforeCommit[0].subtitleUri, oldSubPath);

    const committed = await prep.commit();
    assert.equal(committed.cues.length, 1);
    assert.equal(committed.updatedEntry.lastPositionSeconds, 12, '换字幕不得覆盖播放进度');
    const afterCommit = await env.adapter.loadMediaList('u1');
    assert.equal(afterCommit[0].subtitleUri, committed.subtitleUri);
    assert.equal(fs.readFileSync(afterCommit[0].subtitleUri, 'utf8'), mixedContent);
  }

  // TC07: 故障注入 — 暂存失败 & 索引提交失败时旧字幕完整保留且孤立临时文件被清理
  {
    const goodCandidate = path.join(tmpRoot, 'good.srt');
    fs.writeFileSync(goodCandidate, '1\n00:00:02,000 --> 00:00:05,000\nFresh cue\n新字幕\n', 'utf8');

    const envStageFail = createTempFsAdapter(tmpRoot, [initialEntry], { failStageWrite: true });
    const prep1 = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: goodCandidate,
      originalName: 'demo.srt',
      adapter: envStageFail.adapter,
    });
    assert.equal(prep1.status, 'ready');
    await assert.rejects(() => prep1.commit(), /暂存写入失败/);
    assert.equal((await envStageFail.adapter.loadMediaList('u1'))[0].subtitleUri, oldSubPath);

    const envIndexFail = createTempFsAdapter(tmpRoot, [initialEntry], { failIndexWrite: true });
    const prep2 = await prepareSafeSubtitleReplace({
      userId: 'u1',
      mediaKey: initialEntry.mediaKey,
      sourceUri: goodCandidate,
      originalName: 'demo.srt',
      adapter: envIndexFail.adapter,
    });
    assert.equal(prep2.status, 'ready');
    await assert.rejects(() => prep2.commit(), /索引写入中断/);
    assert.equal(envIndexFail.deletedUris.length, 1, '索引写入失败时应清理新建的孤立临时文件');
    assert.equal(fs.existsSync(envIndexFail.deletedUris[0]), false, '孤立临时文件应已被物理删除');
    assert.equal((await envIndexFail.adapter.loadMediaList('u1'))[0].subtitleUri, oldSubPath);
    assert.equal(fs.readFileSync(oldSubPath, 'utf8'), oldContent);
  }

  console.log('SUBTITLE_REPLACE_TESTS_PASSED | TC05-TC07 verified');
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
