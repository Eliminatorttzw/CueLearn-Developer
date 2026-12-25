# 09 · 测试用例集与旧功能回归矩阵

> **对应评分项**：软件测试与质量保障（15 分）
> **状态口径**：本表综合本地自动化、GitHub Actions 四组 CI 与 2026-12-25 Android 真机实测（`v3.1.0 / versionCode=4` 正式签名 APK，8 张实拍截图归档于 `evidence/screenshots/`）的真实结果。

---

## 1. 本轮新增验收用例集（TC01–TC16）

| 用例 | 关联需求 | 前置条件与输入 | 预期结果 | 验证方式 | 实测结论 | 证据 / 关联记录 |
|---|---|---|---|---|---|---|
| TC01 | SE-01 | P0 标准 SRT（`00:00:01,000 --> 00:00:03,500`） | `startSeconds=1, endSeconds=3.5`；真机 00:03 高亮第 1 句 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | [Red→Green](evidence/subtitle-red-green.md) · [图 02](evidence/screenshots/02_se01_subtitle_highlight.jpg) |
| TC02 | SE-01 | VTT 带设置、多空白/制表符及 `STYLE/REGION` 块 | 精确提取时间，设置与元数据不误算 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | `subtitleParser.test.mjs` · [图 04](evidence/screenshots/04_se02_mixed_applied.jpg) |
| TC03 | SE-01 | 合法 0 秒起点、UTF-8 BOM、CRLF、双语多行 | `00:00` 合法零秒保留，双语完整 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | `subtitleParser.test.mjs` · [图 04](evidence/screenshots/04_se02_mixed_applied.jpg) |
| TC04 | SE-01 | 缺时间、非法数字、倒序、零时长、混合夹具 | 无效区间拦截，准确提示有效 2 句/跳过 2 句 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | `fixtures/sample-mixed.vtt` · [图 03](evidence/screenshots/03_se02_mixed_confirm.jpg) |
| TC05 | SE-02 | 两入口取消、选空文件、选坏字幕 | 零写入，弹出「未替换字幕」并保留原字幕 | 服务单测 + CI + **真机实拍** | **PASSED（真机已验）** | `subtitleReplace.test.mjs` · [图 05](evidence/screenshots/05_se02_invalid_blocked.jpg) |
| TC06 | SE-02 | 部分坏行确认替换后展示新字幕并持久化 | 弹窗二次确认，确认后正确渲染有效字幕 | 服务单测 + CI + **真机实拍** | **PASSED（真机已验）** | [图 03](evidence/screenshots/03_se02_mixed_confirm.jpg) · [图 04](evidence/screenshots/04_se02_mixed_applied.jpg) |
| TC07 | SE-02 | 故障注入：暂存写入失败或索引提交失败 | 旧字幕与索引无损，孤立临时文件已清理 | 故障注入单测 + CI | **PASSED（自动化）** | `subtitleReplace.test.mjs` |
| TC08 | SE-03 | 从词本/复习页点击「听原句」进入原视频 | 精确跳至原视频 `00:29`，顶栏显示回听原句与目标词 | 逻辑单测 + CI + **真机实拍** | **PASSED（真机已验）** | `replayResolver.test.mjs` · [图 06](evidence/screenshots/06_se03_exact_replay.jpg) |
| TC09 | SE-03 | 仅有无关视频 B，或原视频 A 本地文件失效 | 绝不误播 B，提示重关联且不阻塞文字复习 | 逻辑单测 + CI | **PASSED（自动化）** | `replayResolver.test.mjs`（真机缺片项待可选补充） |
| TC10 | SE-03 | 暂停/快速返回、播放器报错、异常 `NaN`、重复回调 | 未真实播放不计成功，同一回听不重复计数 | 逻辑单测 + CI | **PASSED（自动化）** | `replayResolver.test.mjs` · Commit `60c5649` |
| TC11 | SE-04 | 断网/超时刷新后保持旧列表，正常空数组才清空 | 飞行模式下保留原有 8 词与彩虹环并出现重试横幅 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | [图 07](evidence/screenshots/07_se04_today_offline_retry.jpg) · [图 08](evidence/screenshots/08_se04_vocab_offline_preserve.jpg) |
| TC12 | SE-04 | 离线提示、401 失效区分与恢复网络只读重试 | 清晰列出失败范围并提供「重试」入口 | 单测 + CI + **真机实拍** | **PASSED（真机已验）** | `syncState.test.mjs` · [图 07](evidence/screenshots/07_se04_today_offline_retry.jpg) |
| TC13 | SE-04 | 账号 A 慢请求未返回时切换至账号 B 或退出登录 | A 的晚到响应直接丢弃，零串号污染 | 并发归属单测 + CI | **PASSED（自动化）** | `syncState.test.mjs` |
| TC14 | SE-04 | 同账号连点刷新旧响应晚到、`summary_version` 倒退 | 旧响应拦截、版本不倒退、v3 降级保持 | 自动化回归单测 + CI | **PASSED（自动化）** | `syncState.test.mjs` + `ringMath.test.mjs` |
| TC15 | SE-05 | 运行 `verify.py --suite all` 与 GitHub Actions CI | 4 组全绿（11 唯一 Pytest + 7 mobile 步） | 本地 + GitHub Actions | **PASSED** | [10-test-report.md](10-test-report.md) |
| TC16 | SE-06 | 安装 EAS 构建的 `v3.1.0` APK 走通核心路径 | 安装成功、启动正常、字幕/回听/离线容错均实拍通过 | EAS APK + **真机实拍** | **PASSED（真机已验）** | [Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0) · [图 01–08](evidence/screenshots/) |

---

## 2. 原功能 F01–F20 本轮独立回归矩阵

| 功能 ID | 功能名称 | 本轮回归状态 | 核验依据（v3.1.0 独立复测） |
|---|---|---|---|
| F01 | 账号注册 | **自动化通过** | `contract` 临时 PocketBase 注册全绿 + `tsc` 0 错 |
| F02 | 账号登录 | **已验证（自动化 + 真机）** | `contract` 鉴权全绿 + 真机登录态正常（[图 01](evidence/screenshots/01_v310_today_home.jpg)） |
| F03 | 会话恢复 | **已验证（自动化 + 真机）** | SE-04 容错与缓存恢复单测 + 真机离线快照展示（[图 07](evidence/screenshots/07_se04_today_offline_retry.jpg)） |
| F04 | 退出与切号 | **自动化通过** | SE-04 并发串写拦截（TC13）+ 后端双账号隔离全绿 |
| F05 | 节点配置 | **已验证（自动化 + 真机）** | SE-04 切节点归属拦截 + 真机正常连通服务拉取 8/8 词评估 |
| F06 | 本地视频导入 | **已验证（自动化 + 真机）** | SE-02 单测 + 真机导入并播放 `cuelearn_demo_context`（[图 02](evidence/screenshots/02_se01_subtitle_highlight.jpg)） |
| F07 | 字幕关联 | **已验证（自动化 + 真机）** | **SE-01 修复 + SE-02 保护真机实拍全通过（图 02–05）** |
| F08 | 进度续播 | **自动化通过** | SE-02 换字幕保留 `lastPositionSeconds`（TC06 断言通过） |
| F09 | 逐句定位回听 | **已验证（自动化 + 真机）** | **SE-01 逐句高亮 + SE-03 精确回听 `00:29` 真机实拍（图 02, 图 06）** |
| F10 | 点词查义 | **已验证（自动化 + 真机）** | 播放器展示高亮词条与「放大词表」入口（[图 02](evidence/screenshots/02_se01_subtitle_highlight.jpg)） |
| F11 | 收藏词与原句 | **已验证（自动化 + 真机）** | 词本完整展示 8 词及原句时间戳（[图 08](evidence/screenshots/08_se04_vocab_offline_preserve.jpg)） |
| F12 | 词本浏览与管理 | **已验证（自动化 + 真机）** | **SE-04 断网保旧词表 + 搜索/筛选/删词入口真机实拍（图 08）** |
| F13 | 词本原句回听 | **已验证（自动化 + 真机）** | **SE-03 精确匹配跳转至 `ambiguous` 原句（图 06）** |
| F14 | 无提示首答 | **已验证（自动化）** | `backend` + `model` 防泄题与特征冻结全绿 |
| F15 | 服务端判分与幂等 | **已验证（自动化）** | `contract` 幂等与 409 冲突用例全绿 |
| F16 | 7 级教学分流 | **已验证（自动化）** | `backend` T04 全 7 分支 + `contract` 完整闭环全绿 |
| F17 | 后续巩固与三档自评 | **已验证（自动化 + 真机数据）** | TC10 单测 + `backend` T08 全绿 + 词本自评状态展示（图 08） |
| F18 | 个人审计统计 | **已验证（自动化 + 真机）** | 彩虹环与评估覆盖 `8/8` 真机实拍（图 01）+ `contract` 全绿 |
| F19 | v2 旧客户端 API 兼容 | **已验证（自动化）** | `contract` `test_inference_api.py` 3/3 + `T13` (`ENABLE_V3_RING=0`) 全绿 |
| F20 | 旧数据升级兼容 | **已验证（自动化 + 真机）** | 沿用 `com.cuelearn.mobile` 覆盖安装，旧词本与视频完整保留（图 01, 图 08） |
