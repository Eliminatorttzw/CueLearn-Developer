# 10 · 软件测试报告与持续集成实录

> **对应评分项**：软件测试与质量保障（15 分）
> **原则**：严格区分通过（PASSED）、失败复现（RED）、阻塞/待设备实测（PENDING_DEVICE），明确写出分母、运行环境与真实可核验链接，不覆盖历史 `docs/v3/test-report.md`。

---

## 1. 测试环境说明

| 环境类型 | 操作系统 / Runner | 关键工具版本 | 说明 |
|---|---|---|---|
| 本地开发验证机 | Windows 11 | Node `v24.15.0`、Python `3.13.18`（pytest `9.2.0`）、PocketBase `v0.40.4` | 执行 `scripts/se/verify.py --suite all`，不连接生产节点 |
| GitHub Actions CI | `ubuntu-latest` | Node `24`、Python `3.13`（`uv`）、PocketBase `v0.40.4`（含 SHA-256 校验） | 每次 PR 与 `main` Push 自动运行 4 组并行作业 |
| Android 真机 / 模拟器 | 当前本机无 `ANDROID_HOME` / `adb` | — | 真机物理交互项（TC16 及相关界面触控）诚实标为“待真机实测” |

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
| **全目录 Pytest 发现** | `pytest --collect-only -q` 共收集 **11 个唯一测试节点** | **11/11 全部覆盖，0 遗漏，0 跳过** | 0.39s | `backend` 与 `contract` 按节点去重后 100% 覆盖 `services/inference/tests/` |

---

## 4. GitHub Actions 持续集成运行实录

| 工作流 | 触发事件 | 分支 / 提交 | Mobile | Backend | Contract | Model | 总结论与链接 |
|---|---|---|---|---|---|---|---|
| SE Quality Checks | `pull_request` (PR #8) | `ci/se-quality-checks` (`61f9336`) | ✅ 23s | ✅ 16s | ✅ 33s | ✅ 23s | [Run 51104648024](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51104648024) |
| SE Quality Checks | `push` | `main` (`1ca6fa9`) | ✅ | ✅ | ✅ | ✅ | [Run 51104983115](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51104983115) |
| SE Quality Checks | `pull_request` (PR #9 初版) | `fix/se-subtitles` (`c663664`) | ✅ 23s | ✅ 19s | ✅ 28s | ✅ 18s | [Run 51105529319](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105529319) |
| SE Quality Checks | `pull_request` (PR #9 审查修复) | `fix/se-subtitles` (`2738a87`) | ✅ 20s | ✅ 25s | ✅ 34s | ✅ 27s | [Run 51105709441](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105709441) |
| SE Quality Checks | `push` | `main` (`7c12bbc`) | ✅ | ✅ | ✅ | ✅ | [Run 51105955635](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51105955635) |
| SE Quality Checks | `pull_request` (PR #10 初版) | `fix/se-context-replay` (`7ddccad`) | ✅ | ✅ | ✅ | ✅ | [Run 51106278111](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106278111) |
| SE Quality Checks | `pull_request` (PR #10 审查修复) | `fix/se-context-replay` (`60c5649`) | ✅ 14s | ✅ 24s | ✅ 32s | ✅ 25s | [Run 51106500117](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106500117) |
| SE Quality Checks | `push` | `main` (`2f914e1`) | ✅ | ✅ | ✅ | ✅ | [Run 51106750701](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51106750701) |
| SE Quality Checks | `pull_request` (PR #11) | `fix/se-sync-state` (`4693f3e`) | ✅ 27s | ✅ 21s | ✅ 22s | ✅ 22s | [Run 51107192510](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51107192510) |
| SE Quality Checks | `push` | `main` (`ca20d16`) | ✅ | ✅ | ✅ | ✅ | [Run 51107370314](https://github.com/Eliminatorttzw/CueLearn-Developer/actions/runs/51107370314) |

---

## 5. 覆盖统计与未验证项诚实声明

- **新增用例 `TC01–TC16`**：
  - 自动化已验证通过：**15 / 16**（`TC01–TC15` 全通过；其中 `TC05/TC06/TC08/TC09/TC12` 的纯逻辑与隔离持久化已自动化通过，真机视觉交互部分单列待实机补充）。
  - 待真机安装验收：**1 / 16**（`TC16` 候选 APK 真机全链路体验）。
- **原功能 `F01–F20`**：
  - 后端/契约/模型/前端逻辑全自动化回归通过：**20 / 20**（无任何回归失败）。
  - 需实机点按补充目测验证的客户端视觉交互项：沿用 `docs/v3/feature-parity.md` 诚实标准，标注为“自动化已通过（待真机实测）”，绝不以静态检查冒充真机测试。
