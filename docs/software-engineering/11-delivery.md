# 11 · CueLearn Android v3.1.0 安装、部署、使用与交付说明

> **对应评分项**：软件功能完整性及运行效果（20 分）
> **版本标识**：`v3.1.0`（`android.versionCode = 4`，包名保持 `com.cuelearn.mobile`）

---

## 1. 交付产物状态总览

| 交付类别 | 内容说明 | 当前状态 | 获取 / 复现方式 |
|---|---|---|---|
| 公开源码与完整过程材料 | 本仓库 `Eliminatorttzw/CueLearn-Developer`（含 Spec、架构、原型、CI、PR 审查与测试报告） | ✅ 已交付并经 CI 核验 | 直接访问仓库首页与 [00-index.md](00-index.md) |
| 本地与 CI 统一自动化验证 | `scripts/se/verify.py` + `.github/workflows/se-ci.yml`（4 组套件全绿） | ✅ 已交付并跑通 | 见下方第 2 节复现命令 |
| 本地后端一键运行环境 | PocketBase `v0.40.4`（含增量迁移）+ FastAPI Python 3.13 + Orange3 `review_model.pkcls` | ✅ 已通过真实临时库测试 | 见下方第 3 节部署命令 |
| 可离线预览交互原型 | 换字幕保护、缺片回听提示、局部同步失败 3 组原型 | ✅ 已交付 | 浏览器打开 `docs/software-engineering/prototypes/*.html` |
| Android v3.1.0 独立 APK | 候选版本 `3.1.0 (versionCode=4)`，包名 `com.cuelearn.mobile`（`74.56 MB`，SHA-256 已核验） | ✅ 已通过 EAS 云构建并发布 Release（待真机截图归档） | [GitHub Release v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0) · [EAS Build 9a5e33a3](https://expo.dev/accounts/eliminatorttzw/projects/cuelearn-mobile/builds/9a5e33a3-d8f9-4c7b-a145-d621ff34fd2c) |

---

## 2. 一键复现全部自动化测试（推荐评阅教师优先体验）

### 2.1 移动端类型检查与 SE-01~SE-04 全套生产逻辑单测（无需后端与手机）
```bash
git clone https://github.com/Eliminatorttzw/CueLearn-Developer.git
cd CueLearn-Developer

# 1. 安装移动端锁定依赖（Node 24）
cd frontend/mobile && npm ci && cd ../..

# 2. 运行移动端全套验证（tsc + 5 个测试文件 + 脱敏检查）
python scripts/se/verify.py --suite mobile
```

### 2.2 运行后端、临时 PocketBase 契约与 Orange3 模型防泄漏测试
```bash
# 安装后端与 ML 依赖（Python 3.13 + uv）
cd services/inference && uv sync --extra ml --group dev && cd ../..

# 指定 PocketBase v0.40.4 绝对路径运行全量四组验证
export PB_BINARY=/absolute/path/to/pocketbase
python scripts/se/verify.py --suite all
```

---

## 3. 本地部署 PocketBase + FastAPI 后端服务

如需本地完整运行移动端并连接本地后端（不依赖远程云节点）：

```bash
# 终端 1：启动 PocketBase v0.40.4 并自动应用 v2 + v3 增量迁移
pocketbase serve --http=127.0.0.1:8090 --dir=./.local/se-v31/pb_data --migrationsDir=./pb_migrations

# 终端 2：导入 56 道示范复习题库
cd services/inference
uv run python ../../scripts/seed_course_data.py --pb-url http://127.0.0.1:8090

# 终端 3：启动 FastAPI 自适应学习环与 19 维 Orange3 推理服务
uv run uvicorn src.main:app --host 0.0.0.0 --port 8000
```

服务启动后访问 `http://127.0.0.1:8000/ai/health`，返回 `{"status":"ok","pb_connected":true,"model_loaded":true,...}` 即代表部署成功。

---

## 4. Android v3.1.0 候选 APK 构建、安装与使用说明

### 4.1 实际构建记录与校验信息（EAS 云构建已完成）
- **构建平台**：Expo EAS Build（`preview` profile，`android.buildType = apk`）
- **Build ID**：[`9a5e33a3-d8f9-4c7b-a145-d621ff34fd2c`](https://expo.dev/accounts/eliminatorttzw/projects/cuelearn-mobile/builds/9a5e33a3-d8f9-4c7b-a145-d621ff34fd2c)
- **源码提交**：`19697626111c5f9dc37295728ca608c2ef2b49bd`
- **包名与版本**：`com.cuelearn.mobile` · `3.1.0`（`versionCode = 4`，沿用既有签名密钥，支持覆盖安装）
- **产物大小**：`78,185,866` bytes（`74.56 MB`），已核验包含 `AndroidManifest.xml` 与 `META-INF/` 签名目录
- **SHA-256**：`9745c45f45f0041e52dbd1626d193b7edb72308721a502ebda7974463ec4522d`
- **公开下载页**：[https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0](https://github.com/Eliminatorttzw/CueLearn-Developer/releases/tag/v3.1.0)（含 `CueLearn-v3.1.0-android.apk`、`SHA256SUMS.txt` 及 3 份测试字幕夹具）

如需从源码重新构建：
```bash
cd frontend/mobile
npx eas-cli build --platform android --profile preview
```

### 4.2 核心使用路径与离线可体验功能
1. **视频与字幕导入（SE-01 / SE-02）**：进入「学习」页导入本地 MP4（可复用上游 v3.0.0 Release 附带的 `cuelearn_demo_context.mp4`）与本仓库 `docs/software-engineering/fixtures/sample-valid.srt` 或 `sample-mixed.vtt`，验证正常解析、部分坏行确认弹窗以及选坏字幕保留原字幕保护。
2. **点词收藏与原句回听（SE-03）**：在播放器中点击字幕词条收藏原句；在「词本」或「复习」页点击「听原句」精确回到原视频秒点；移除原视频后验证绝不误播其他视频且可继续文字复习。
3. **弱网容错与切号隔离（SE-04）**：断网下拉刷新验证局部失败保留上次成功词表并出现重试横幅；退出并切换账号验证无跨账号数据残留。

---

## 5. 升级兼容与回滚方案

- **向前兼容**：保留包名 `com.cuelearn.mobile`、`storage.ts` 按账号隔离的本地索引格式、PocketBase v2/v3 增量迁移及全部 `/ai/review/*` 旧版端点。
- **服务端一键降级**：若需关闭 v3 增强环，可配置 `ENABLE_V3_RING=0` / `ENABLE_V3_POLICY=0`，客户端自动降级回退至 v2 基础复习流程。
- **代码回滚**：每个需求均为独立 Merge Commit（PR `#7`–`#12`），如发布后发现缺陷，保留既有 Release 并通过修复 PR 或 `git revert -m 1 <merge_sha>` 安全回退，绝不重写远端主线历史。
