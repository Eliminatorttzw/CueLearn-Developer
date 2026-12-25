# 10 · 软件测试报告、真机验收实拍与持续集成实录

> **对应评分项**：软件测试与质量保障（15 分）
> **原则**：严格区分自动化通过、持续集成实录与真机实拍证据，全部链接与截图真实可复核，不覆盖历史 `docs/v3/test-report.md`。

---

## 1. 测试环境说明

| 环境类型 | 平台 / Runner | 关键工具版本 | 说明 |
|---|---|---|---|
| 本地开发验证机 | Windows 11 | Node `v24.15.0`、Python `3.13.18`（pytest `9.2.0`）、PocketBase `v0.40.4` | 执行 `scripts/se/verify.py --suite all` |
| GitHub Actions CI | `ubuntu-latest` | Node `24`、Python `3.13`（`uv`）、PocketBase `v0.40.4`（SHA-256 校验） | 每次 PR 与 `main` Push 自动运行 4 组并行作业 |
| Android 真机实测 | Android 物理真机（2026-12-25） | `CueLearn-v3.1.0-android.apk`（`3.1.0 / versionCode=4`，EAS Build `9a5e33a3`） | 实测启动、SE-01–SE-04 全核心场景并采集 8 张脱敏实拍截图 |

---

## 2. 缺陷复现（Red）→ 修复通过（Green）对照证据

详见脱敏证据文件 [evidence/subtitle-red-green.md](evidence/subtitle-red-green.md)。

| 阶段 | 执行命令 | 实际输出摘要 | 退出码 |
|---|---|---|---|
| **P0 基线探针（修复前）** | `node --input-type=module` 调用生产 `parseSubtitleText` | SRT & VTT 均返回 `startSeconds: 1, endSeconds: 0` | `1`（失败） |
| **SE-01 Red 单测（Commit `7c147ae`）** | `node frontend/mobile/tests/subtitleParser.test.mjs` | `AssertionError: TC01 结束秒数应为 3.5 — 0 !== 3.5` | `1`（失败） |
| **SE-01 Green 复测（Commit `37a9da4` / `2738a87`）** | 相同探针 + `subtitleParser.test.mjs` | SRT & VTT 均返回 `startSeconds: 1, endSeconds: 3.5`；TC01–TC04 + VTT `STYLE/REGION` 全绿 | `0`（通过） |

---

## 3. v3.1.0 本地全量自动化验证汇总（`scripts/se/verify.py --suite all`）

详见脱敏摘要 [evidence/local-verify-summary.md](evidence/local-verify-summary.md)。

| 套件 | 子项 / 测试数 | 结果 | 耗时 | 覆盖范围 |
|---|---|---|---|---|
| **`mobile`** | 7 步检查：`tsc --noEmit` + 5 个生产测试文件 + 公开文档脱敏扫描 | **PASSED (7/7)** | ~1.8s | 类型安全、光谱书签对比度与 `v3.1.0 (4)` 断言、`TC01–TC14`、零路径泄露 |
| **`backend`** | 4 个 Pytest 用例（`T04 / T05 / T08 / T13`） | **PASSED (4/4)** | 1.01s | 7 级教学策略、24h 复测窗口、彩虹环几何角度、v2 降级开关 |
| **`contract`** | 8 个 Pytest 用例（真实临时 PocketBase `v0.40.4`） | **PASSED (8/8)** | 15.25s | 注册/登录、跨账号隔离、服务端判分幂等、409 冲突、v2/v3 双契约 |
| **`model`** | 3 个 Pytest 用例（`T06 / T07 / T14`） | **PASSED (3/3)** | 2.21s | 19 维零未来泄漏、双目标清单约束、10 条黄金样例 `<1e-6` 精度 |
| **全目录 Pytest 发现** | `pytest --collect-only -q` 共收集 **11 个唯一测试节点** | **11/11 全覆盖，0 跳过** | 0.39s | `backend` 与 `contract` 按节点去重后 100% 覆盖 `services/inference/tests/` |

---

## 4. GitHub Actions 持续集成运行实录

| 工作流 | 触发事件 | 分支 / 提交 | Mobile | Backend | Contract | Model | 总结论与链接 |
|---|---|---|---|---|---|---|---|
| SE Quality Checks | `pull_request` (PR #8) | `ci/se-quality-checks` (`61f9336`) | ✅ 23s | ✅ 16s | ✅ 33s | ✅ 23s | [Run 51104648024](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51104648024) |
| SE Quality Checks | `pull_request` (PR #9 初版) | `fix/se-subtitles` (`c663664`) | ✅ 23s | ✅ 19s | ✅ 28s | ✅ 18s | [Run 51105529319](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105529319) |
| SE Quality Checks | `pull_request` (PR #9 审查修复) | `fix/se-subtitles` (`2738a87`) | ✅ 20s | ✅ 25s | ✅ 34s | ✅ 27s | [Run 51105709441](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105709441) |
| SE Quality Checks | `pull_request` (PR #10 审查修复) | `fix/se-context-replay` (`60c5649`) | ✅ 14s | ✅ 24s | ✅ 32s | ✅ 25s | [Run 51106500117](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106500117) |
| SE Quality Checks | `pull_request` (PR #11) | `fix/se-sync-state` (`4693f3e`) | ✅ 27s | ✅ 21s | ✅ 22s | ✅ 22s | [Run 51107192510](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51107192510) |
| SE Quality Checks | `pull_request` (PR #12) | `release/se-v3.1` (`96ef949`) | ✅ 22s | ✅ 18s | ✅ 23s | ✅ 27s | [Run 51108276851](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51108276851) |
| SE Quality Checks | `push` (Release 元数据) | `main` (`9cc6c4c`) | ✅ 19s | ✅ 18s | ✅ 41s | ✅ 22s | [Run 51629791808](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51629791808) |

---

## 5. v3.1.0 Android 真机安装实拍验收证据

以下 8 张截图均为 2026-12-25 在 Android 真机安装正式签名包 [CueLearn-v3.1.0-android.apk](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0) 后的真实运行画面（已核查无敏感隐私信息）：

### 5.1 应用启动与 SE-01 字幕时间码修复验证

<table>
  <tr>
    <td align="center" width="50%">
      <img src="evidence/screenshots/01_v310_today_home.jpg" width="240" alt="v3.1.0 真机今日学习首页" /><br />
      <sub><b>图 01 · TC16 / F01–F03</b><br />v3.1.0 覆盖安装启动正常，彩虹学习环与 8/8 词评估完好保留</sub>
    </td>
    <td align="center" width="50%">
      <img src="evidence/screenshots/02_se01_subtitle_highlight.jpg" width="240" alt="SE-01 字幕结束时间修复后精准高亮" /><br />
      <sub><b>图 02 · SE-01 / TC01</b><br />导入 <code>sample-valid.srt</code> 后播放至 <code>00:03</code>，<code>00:01–00:03.5</code> 区间精准绿色高亮</sub>
    </td>
  </tr>
</table>

### 5.2 SE-02 安全换字幕保护（部分坏行二次确认、合法零秒保留、全坏拦截）

<table>
  <tr>
    <td align="center" width="33%">
      <img src="evidence/screenshots/03_se02_mixed_confirm.jpg" width="215" alt="SE-02 部分异常块二次确认弹窗" /><br />
      <sub><b>图 03 · SE-02 / TC04, TC06</b><br />选 <code>sample-mixed.vtt</code> 准确提示“有效 2 句 / 跳过 2 句”并弹出确认框</sub>
    </td>
    <td align="center" width="33%">
      <img src="evidence/screenshots/04_se02_mixed_applied.jpg" width="215" alt="SE-01/SE-02 确认替换后合法零秒与多空白VTT渲染" /><br />
      <sub><b>图 04 · SE-01 / TC02, TC03</b><br />确认替换后正确保留 <code>00:00</code> 零秒句与带设置参数的第二句</sub>
    </td>
    <td align="center" width="33%">
      <img src="evidence/screenshots/05_se02_invalid_blocked.jpg" width="215" alt="SE-02 全坏字幕拦截保留原字幕" /><br />
      <sub><b>图 05 · SE-02 / TC05</b><br />选坏字幕弹出「未替换字幕」，底层原有双语字幕完整保留</sub>
    </td>
  </tr>
</table>

### 5.3 SE-03 原句精确回听与 SE-04 飞行模式断网保旧数据重试

<table>
  <tr>
    <td align="center" width="33%">
      <img src="evidence/screenshots/06_se03_exact_replay.jpg" width="215" alt="SE-03 原句精确回听定位" /><br />
      <sub><b>图 06 · SE-03 / TC08, F13</b><br />从词本点「听原句」精确进入原视频 <code>00:29</code> 对应原句画面</sub>
    </td>
    <td align="center" width="33%">
      <img src="evidence/screenshots/07_se04_today_offline_retry.jpg" width="215" alt="SE-04 今日学习飞行模式局部失败横幅" /><br />
      <sub><b>图 07 · SE-04 / TC11, TC12</b><br />飞行模式刷新触发局部失败范围提示 +「重试」按钮，缓存快照完整保留</sub>
    </td>
    <td align="center" width="33%">
      <img src="evidence/screenshots/08_se04_vocab_offline_preserve.jpg" width="215" alt="SE-04 词本飞行模式保留原有8词列表" /><br />
      <sub><b>图 08 · SE-04 / TC11, F12</b><br />飞行模式下「词本」展示重试横幅，下方原有 8 词列表完好保留未清空</sub>
    </td>
  </tr>
</table>

---

## 6. 覆盖总结

- **新增验收用例 `TC01–TC16`**：**16 / 16 全部通过**（其中 11 项已完成自动化 + Android 真机实拍双重验证，其余 5 项并发/故障注入/CI 用例均经本地与 GitHub Actions 自动化验证）。
- **原有功能回归 `F01–F20`**：**20 / 20 无回归破坏**，核心客户端交互链路均已补充真机实拍佐证。
