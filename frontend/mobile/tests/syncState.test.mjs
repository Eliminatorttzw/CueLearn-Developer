/** SE-04 学习记录同步四态区分、局部失败容错与切号并发隔离单测（覆盖 TC11–TC14）。 */
import assert from 'node:assert/strict';

import { shouldAcceptSummaryUpdate } from '../src/utils/ringMath.ts';
import {
  isSyncResponseOwned,
  mergeResourceListResult,
  settleResourceFetch,
  summarizeSyncFeedback,
} from '../src/utils/syncState.ts';

// TC11: 词表请求超时保留上次成功列表，随后正常返回空列表时才清空
{
  const prevVocab = [
    { id: 'v1', owner: 'uA', word: 'pragmatic', meaning: '务实的' },
    { id: 'v2', owner: 'uA', word: 'ambiguous', meaning: '模棱两可的' },
  ];

  const timeoutOutcome = await settleResourceFetch(
    Promise.reject(Object.assign(new Error('网络请求超时'), { status: 0 }))
  );
  assert.equal(timeoutOutcome.ok, false);

  const afterTimeout = mergeResourceListResult(prevVocab, timeoutOutcome);
  assert.equal(afterTimeout.status, 'partial_error');
  assert.equal(afterTimeout.data.length, 2, '局部超时必须保留上次成功词表，不能清空');

  const emptySuccess = await settleResourceFetch(Promise.resolve([]));
  const afterEmpty = mergeResourceListResult(afterTimeout.data, emptySuccess);
  assert.equal(afterEmpty.status, 'empty');
  assert.equal(afterEmpty.data.length, 0, '服务端 200 OK 返回空数组时应当正常清空');
}

// TC12: 无缓存离线启动与 401 会话失效提示汇总
{
  const offlineBanner = summarizeSyncFeedback([
    { label: '词表', status: 'partial_error' },
    { label: '原句记录', status: 'loaded' },
    { label: '今日学习环', status: 'partial_error' },
  ]);
  assert.equal(offlineBanner.kind, 'partial_error');
  assert.deepEqual(offlineBanner.failedResources, ['词表', '今日学习环']);
  assert.match(offlineBanner.message, /词表、今日学习环/);

  const authOutcome = await settleResourceFetch(
    Promise.reject(Object.assign(new Error('Unauthorized'), { status: 401 }))
  );
  const authMerged = mergeResourceListResult([{ id: 'v1' }], authOutcome);
  assert.equal(authMerged.status, 'auth_expired');
  assert.equal(authMerged.data.length, 1);

  const authBanner = summarizeSyncFeedback([
    { label: '词表', status: 'auth_expired' },
    { label: '原句记录', status: 'partial_error' },
  ]);
  assert.equal(authBanner.kind, 'auth_expired', '会话失效提示应优先于一般局部错误');

  const recoveredBanner = summarizeSyncFeedback([
    { label: '词表', status: 'loaded' },
    { label: '原句记录', status: 'empty' },
    { label: '今日学习环', status: 'loaded' },
  ]);
  assert.equal(recoveredBanner.kind, 'none');
}

// TC13: 账号 A 慢请求未返回时切换至账号 B，或退出登录 / 切换服务节点，旧响应均被拦截
{
  const activeB = { userId: 'user_B', baseUrl: 'http://127.0.0.1:18080', latestRequestId: 2 };
  const lateA = { userId: 'user_A', baseUrl: 'http://127.0.0.1:18080', requestId: 1 };
  assert.equal(isSyncResponseOwned(activeB, lateA), false, '账号 A 的晚到响应绝不能写入账号 B');

  assert.equal(isSyncResponseOwned(null, lateA), false, '已退出登录后任何晚到响应都必须丢弃');

  const differentHost = { userId: 'user_B', baseUrl: 'http://old-host:18080', requestId: 2 };
  assert.equal(isSyncResponseOwned(activeB, differentHost), false, '切换后端地址后的旧节点响应必须丢弃');
}

// TC14: 同账号连续刷新旧请求晚到拦截 & 摘要版本单调性回归
{
  const activeLatest = { userId: 'user_A', baseUrl: 'http://127.0.0.1:18080', latestRequestId: 5 };
  assert.equal(
    isSyncResponseOwned(activeLatest, { userId: 'user_A', baseUrl: 'http://127.0.0.1:18080', requestId: 4 }),
    false,
    '同账号旧请求序号晚到不得覆盖较新的刷新状态'
  );
  assert.equal(
    isSyncResponseOwned(activeLatest, { userId: 'user_A', baseUrl: 'http://127.0.0.1:18080', requestId: 5 }),
    true
  );

  const newerSummary = { date: '2026-12-22', summary_version: 5 };
  const staleSummary = { date: '2026-12-22', summary_version: 3 };
  assert.equal(shouldAcceptSummaryUpdate(newerSummary, staleSummary), false, '同日旧版本摘要不得倒退覆盖');
  assert.equal(shouldAcceptSummaryUpdate(staleSummary, newerSummary), true);
}

console.log('SYNC_STATE_TESTS_PASSED | TC11-TC14 verified');
