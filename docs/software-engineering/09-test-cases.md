# 09 · 测试用例集与旧功能回归矩阵

> **对应评分项**：软件测试与质量保障（15 分）
> **状态口径**：`PASSED (自动化)` 表示本地与 GitHub Actions 均已通过；需要实机触控验证的界面项如实注明“待真机补充目测”。

---

## 1. 本轮新增验收用例集（TC01–TC16）

| 用例 | 关联需求 | 前置条件与输入 | 预期结果 | 验证方式 | 实测结论 | 证据 / 关联记录 |
|---|---|---|---|---|---|---|
| TC01 | SE-01 | P0 标准 SRT（`00:00:01,000 --> 00:00:03,500`） | `startSeconds=1, endSeconds=3.5` | Node 生产单测 + CI | **PASSED** | [Red→Green 证据](evidence/subtitle-red-green.md) · Commit `37a9da4` |
| TC02 | SE-01 | VTT 带设置、多空白/制表符及 `STYLE/REGION` 块 | 精确提取时间，设置与元数据不误算 | Node 生产单测 + CI | **PASSED** | `subtitleParser.test.mjs` · Commit `2738a87` |
| TC03 | SE-01 | 合法 0 秒起点、UTF-8 BOM、CRLF、双语多行 | 0 秒保留，顺序与双语文本完整 | Node 生产单测 + CI | **PASSED** | `subtitleParser.test.mjs` |
| TC04 | SE-01 | 缺时间、非法字符、负数、倒序、零时长、混合夹具 | 无效区间全拦截，准确返回有效/跳过数 | Node 生产单测 + CI | **PASSED** | `subtitleParser.test.mjs` + `fixtures/sample-mixed.vtt` |
| TC05 | SE-02 | 两入口取消、选空文件、选同名坏字幕 | 零写入，旧文件、索引、哈希与界面不变 | 隔离服务单测 + CI | **PASSED (自动化；待真机目测)** | `subtitleReplace.test.mjs` · Commit `c663664` |
| TC06 | SE-02 | 有效或部分坏行确认替换后重启重读索引 | 两入口一致，新字幕与原播放进度均保留 | 隔离服务单测 + CI | **PASSED (自动化；待真机目测)** | `subtitleReplace.test.mjs` |
| TC07 | SE-02 | 故障注入：暂存写入失败或索引提交失败 | 旧字幕与索引无损，孤立临时文件已清理 | 故障注入单测 + CI | **PASSED** | `subtitleReplace.test.mjs` |
| TC08 | SE-03 | 精确匹配原视频、旧 `endSeconds=0` 本地重取、字幕高亮 | 命中原视频 A，旧记录补全结束时间并高亮 | 逻辑单测 + CI | **PASSED (自动化；待真机目测)** | `replayResolver.test.mjs` · Commit `7ddccad` |
| TC09 | SE-03 | 仅有无关视频 B，或原视频 A 本地文件已失效 | 绝不误播 B，提示重关联且不阻塞文字复习 | 逻辑单测 + CI | **PASSED (自动化；待真机目测)** | `replayResolver.test.mjs` |
| TC10 | SE-03 | 暂停/快速返回、播放器报错、异常 `NaN`、重复回调 | 未真实播放不计成功，同一回听不重复计数 | 逻辑单测 + CI | **PASSED** | `replayResolver.test.mjs` · Commit `60c5649` |
| TC11 | SE-04 | 词表超时后再次正常返回 `200 OK []` | 超时保留旧列表，正常空列表才清空 | 同步状态机单测 + CI | **PASSED** | `syncState.test.mjs` · Commit `4693f3e` |
| TC12 | SE-04 | 无缓存离线启动、401 失效提示、恢复网络后只读重试 | 清晰区分错误范围，重试不重复提交答题 | 同步状态机单测 + CI | **PASSED (自动化；待真机目测)** | `syncState.test.mjs` |
| TC13 | SE-04 | 账号 A 慢请求未返回时切换至账号 B 或退出登录 | A 的晚到响应直接丢弃，零串号污染 | 并发归属单测 + CI | **PASSED** | `syncState.test.mjs` |
| TC14 | SE-04 | 同账号连点刷新旧响应晚到、`summary_version` 倒退 | 旧响应拦截、版本不倒退、v3 降级保持 | 自动化回归单测 + CI | **PASSED** | `syncState.test.mjs` + `ringMath.test.mjs` |
| TC15 | SE-05 | 运行 `verify.py --suite all` 与 GitHub Actions CI | 4 组全绿（11 唯一 Pytest + 7 mobile 步） | 本地 + GitHub Actions | **PASSED** | [10-test-report.md](10-test-report.md) |
| TC16 | SE-06 | 安装 v3.1.0 候选 APK 走通完整核心路径 | 包名 `com.cuelearn.mobile`、版本 `3.1.0 (4)` 跑通 | 配置单测 PASSED / **APK 真机待验收** | **配置已过；真机待验收** | `ringMath.test.mjs`（EAS 构建与真机步骤见 `11-delivery.md`） |

---

## 2. 原功能 F01–F20 本轮独立回归矩阵

| 功能 ID | 功能名称 | 本轮回归状态 | 核验依据（v3.1.0 独立复测） |
|---|---|---|---|
| F01 | 账号注册 | **自动化通过（待真机实测）** | `contract` 临时 PocketBase 注册全绿 + `tsc` 0 错 |
| F02 | 账号登录 | **自动化通过（待真机实测）** | `contract` 登录鉴权全绿 + `tsc` 0 错 |
| F03 | 会话恢复 | **自动化通过（待真机实测）** | SE-04 `syncState` 容错回归 + `App.tsx` `tsc` 0 错 |
| F04 | 退出与切号 | **自动化通过（待真机实测）** | SE-04 并发串写拦截（TC13）+ 后端双账号隔离全绿 |
| F05 | 节点配置 | **自动化通过** | SE-04 切节点旧响应归属拦截（TC13）+ `tsc` 0 错 |
| F06 | 本地视频导入 | **自动化通过（待真机实测）** | SE-02 保留私有目录索引结构不破坏 + `tsc` 0 错 |
| F07 | 字幕关联 | **自动化通过（待真机实测）** | **SE-01 修复结束时间归零 + SE-02 原子保护（TC01–TC07 全绿）** |
| F08 | 进度续播 | **自动化通过（待真机实测）** | SE-02 换字幕显式保留 `lastPositionSeconds`（TC06 断言通过） |
| F09 | 逐句定位回听 | **自动化通过（待真机实测）** | **SE-01 时间区间修复 + SE-03 防重复上报（TC08–TC10 全绿）** |
| F10 | 点词查义 | **静态/单测通过（待真机实测）** | `PlayerScreen.tsx` 保留实色词卡与放大模式 + `tsc` 0 错 |
| F11 | 收藏词与原句 | **自动化通过（待真机实测）** | SE-01 修复后收藏写入正确 `endSeconds` + `contract` 全绿 |
| F12 | 词本浏览与管理 | **自动化通过（待真机实测）** | **SE-04 局部失败保旧词表 + 重试横幅（TC11–TC14 全绿）** |
| F13 | 词本原句回听 | **自动化通过（待真机实测）** | **SE-03 精确匹配 `media_key`，缺片绝不误播（TC08–TC09 全绿）** |
| F14 | 无提示首答 | **已验证（自动化）** | `backend` + `model` 防泄题与特征冻结全绿 |
| F15 | 服务端判分与幂等 | **已验证（自动化）** | `contract` 幂等与 409 冲突用例全绿 |
| F16 | 7 级教学分流 | **已验证（自动化）** | `backend` T04 全 7 分支 + `contract` 完整闭环全绿 |
| F17 | 后续巩固与三档自评 | **已验证（自动化）** | SE-03 真实回听计数透传（TC10）+ `backend` T08 全绿 |
| F18 | 个人审计统计 | **已验证（自动化）** | `contract` `/ai/v3/me/summary` & `trends` + SE-04 回归全绿 |
| F19 | v2 旧客户端 API 兼容 | **已验证（自动化）** | `contract` `test_inference_api.py` 3/3 + `T13` (`ENABLE_V3_RING=0`) 全绿 |
| F20 | 旧数据升级兼容 | **已验证（自动化）** | 保留 `com.cuelearn.mobile`、迁移脚本与本地索引兼容断言全绿 |
