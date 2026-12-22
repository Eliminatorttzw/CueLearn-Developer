# 脱敏证据 02 · v3.1.0 本地全量四组自动化验证实测摘要

- **执行分支**：`release/se-v3.1`（版本号 `3.1.0` / `versionCode = 4`）
- **执行命令**：`python scripts/se/verify.py --suite all`
- **运行环境**：Windows 11 / Node `v24.15.0` / Python `3.13.18`（pytest `9.2.0`） / PocketBase `v0.40.4`
- **总体结论**：**`PASSED`（退出码 `0`）**

## 各套件明细

| 套件 | 执行项 | 结果 | 耗时 |
|---|---|---|---|
| `mobile` | `mobile_tsc`（`tsc --noEmit`） | PASSED (`exit=0`) | 1.451s |
| `mobile` | `mobile_test_ringMath.test`（对比度 + 3.1.0/4 版本与包名断言） | PASSED (`exit=0`) | 0.057s |
| `mobile` | `mobile_test_subtitleParser.test`（TC01–TC04 + VTT STYLE/REGION） | PASSED (`exit=0`) | 0.072s |
| `mobile` | `mobile_test_subtitleReplace.test`（TC05–TC07 隔离与故障注入） | PASSED (`exit=0`) | 0.087s |
| `mobile` | `mobile_test_replayResolver.test`（TC08–TC10 + NaN 边界） | PASSED (`exit=0`) | 0.068s |
| `mobile` | `mobile_test_syncState.test`（TC11–TC14 四态与切号隔离） | PASSED (`exit=0`) | 0.076s |
| `mobile` | `mobile_static_sanitization`（公开文档零本机绝对路径扫描） | PASSED (`exit=0`) | 0.002s |
| `backend` | `pytest tests/test_v3_adaptive_ring.py -k "T04 or T05 or T08 or T13"` | PASSED (`4/4`) | 1.007s |
| `contract` | `pytest tests/test_inference_api.py tests/test_v3_adaptive_ring.py` | PASSED (`8/8`) | 15.251s |
| `model` | `pytest tests/test_v3_learning_integrity.py` | PASSED (`3/3`) | 2.209s |

## 全目录 Pytest 发现确认（`pytest --collect-only -q`）
共收集 **11 个唯一测试节点**，按节点 ID 去重后 100% 全部纳入 `verify.py --suite all`，0 遗漏、0 跳过、0 失败。
