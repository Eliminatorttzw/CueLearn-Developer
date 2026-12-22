/** SE-04 学习记录同步四态状态机、局部失败容错与跨账号并发回写隔离。 */

export type ResourceSyncStatus = 'idle' | 'loaded' | 'empty' | 'partial_error' | 'auth_expired';

export interface ActiveSyncScope {
  userId: string;
  baseUrl: string;
  latestRequestId: number;
}

export interface IncomingSyncToken {
  userId: string;
  baseUrl: string;
  requestId: number;
}

export type FetchListOutcome<T> =
  | { ok: true; items: T[] }
  | { ok: false; status: number; message: string };

export interface ResourceMergeResult<T> {
  data: T[];
  status: ResourceSyncStatus;
  errorMessage: string | null;
}

export interface SyncFeedbackBanner {
  kind: 'none' | 'partial_error' | 'auth_expired';
  failedResources: string[];
  message: string;
}

/** 校验异步同步响应是否仍归属于当前活跃账号、服务地址与最新请求序号。 */
export function isSyncResponseOwned(
  active: ActiveSyncScope | null,
  incoming: IncomingSyncToken
): boolean {
  if (!active) return false;
  if (active.userId !== incoming.userId) return false;
  if (active.baseUrl !== incoming.baseUrl) return false;
  if (incoming.requestId !== active.latestRequestId) return false;
  return true;
}

/** 将异步列表请求统一包装为显式成功/失败结果，杜绝 catch(() => []) 静默吞错。 */
export async function settleResourceFetch<T>(promise: Promise<T[]>): Promise<FetchListOutcome<T>> {
  try {
    const items = await promise;
    return { ok: true, items: Array.isArray(items) ? items : [] };
  } catch (err) {
    const status = typeof (err as { status?: unknown })?.status === 'number'
      ? Number((err as { status: number }).status)
      : 0;
    const message = err instanceof Error ? err.message : '网络请求失败';
    return { ok: false, status, message };
  }
}

/** 根据单次拉取结果直接判定同步状态（纯函数，不依赖 React setState 回调执行时机）。 */
export function classifyFetchOutcomeStatus<T>(outcome: FetchListOutcome<T>): ResourceSyncStatus {
  if (outcome.ok) {
    return outcome.items.length > 0 ? 'loaded' : 'empty';
  }
  if (outcome.status === 401 || outcome.status === 403) {
    return 'auth_expired';
  }
  return 'partial_error';
}

/**
 * 合并单资源拉取结果：
 * - 成功且有数据 -> loaded 并更新列表；
 * - 成功且为空数组 -> empty 并正确清空列表；
 * - 401/403 -> auth_expired 并保留上次成功数据；
 * - 网络超时/5xx -> partial_error 并保留上次成功数据。
 */
export function mergeResourceListResult<T>(
  prevData: T[],
  outcome: FetchListOutcome<T>
): ResourceMergeResult<T> {
  const status = classifyFetchOutcomeStatus(outcome);
  if (outcome.ok) {
    return {
      data: outcome.items,
      status,
      errorMessage: null,
    };
  }
  if (status === 'auth_expired') {
    return {
      data: prevData,
      status,
      errorMessage: '登录状态已失效，请重新登录。',
    };
  }
  return {
    data: prevData,
    status,
    errorMessage: outcome.message || '网络请求失败',
  };
}

/** 汇总多资源同步状态，生成面向用户的清晰横幅提示。 */
export function summarizeSyncFeedback(
  items: Array<{ label: string; status: ResourceSyncStatus }>
): SyncFeedbackBanner {
  const hasAuthExpired = items.some((it) => it.status === 'auth_expired');
  if (hasAuthExpired) {
    return {
      kind: 'auth_expired',
      failedResources: items.filter((it) => it.status === 'auth_expired').map((it) => it.label),
      message: '当前登录凭据已过期，请前往「我的」退出并重新登录；现有数据已暂时保留。',
    };
  }

  const failed = items.filter((it) => it.status === 'partial_error').map((it) => it.label);
  if (failed.length > 0) {
    return {
      kind: 'partial_error',
      failedResources: failed,
      message: `${failed.join('、')}同步失败，已保留上次成功结果，联网后可点击重试刷新。`,
    };
  }

  return { kind: 'none', failedResources: [], message: '' };
}
