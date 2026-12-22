# 全链路需求追踪矩阵（traceability.md）

> **仓库**：[Eliminatorttzw/CueLearn-Developer](https://github.com/Eliminatorttzw/CueLearn-Developer)（基线 `5aa6b6c` / `v3.0.0`）
> **规则**：随每个分支、PR、CI 与验证完成实时更新真实编号与链接；未发生的环节如实标记“待执行”。

| 需求 ID | 原功能映射 | 核心验收条件 | 关联用例 | GitHub Issue | 实现分支 / PR | 审查与 CI | 设备 / 运行证据 | 当前状态 |
|---|---|---|---|---|---|---|---|---|
| **SE-01** | F07、F09 | SRT/VTT 起止时间正确、合法 0 秒保留、非法/倒序拦截 | TC01–TC04 | [#1](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/1) | `fix/se-subtitles`（待执行） | 待执行 | P0 已复现失败 | 进行中（规格已定） |
| **SE-02** | F06–F08 | 两入口统一校验、坏文件/取消/写入失败保留旧字幕 | TC05–TC07 | [#2](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/2) | `fix/se-subtitles`（待执行） | 待执行 | 待验证 | 进行中（规格已定） |
| **SE-03** | F09、F11、F13、F17 | 精确匹配 `media_key`、缺片不误播、未真实播放不计成功 | TC08–TC10 | [#3](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/3) | `fix/se-context-replay`（待执行） | 待执行 | 待验证 | 进行中（规格已定） |
| **SE-04** | F03–F05、F12、F18 | 同步四态区分、局部失败保旧数据、切号零串写 | TC11–TC14 | [#4](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/4) | `fix/se-sync-state`（待执行） | 待执行 | 待验证 | 进行中（规格已定） |
| **SE-05** | 全部模块 | 本地 `verify.py` 与 GitHub Actions 四组检查同源且全绿 | TC15 | [#5](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/5) | `ci/se-quality-checks`（待执行） | 待执行 | 待验证 | 进行中（规格已定） |
| **SE-06** | F01–F20 | 升级 `3.1.0 (4)`、全套脱敏课程文档、部署说明与交付验收 | TC16 + F01–F20 | [#6](https://github.com/Eliminatorttzw/CueLearn-Developer/issues/6) | `release/se-v3.1`（待执行） | 待执行 | 待验证 | 进行中（规格已定） |
