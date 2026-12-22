# 脱敏证据 01 · SE-01 字幕解析缺陷 Red → Green 完整实测摘录

## 1. P0 基线只读复现（修复前，`5aa6b6c`）
- **运行命令**：使用 Node `v24.15.0` 直接调用 `frontend/mobile/src/utils/subtitleParser.ts` 中的 `parseSubtitleText`。
- **实测输出**：
  ```text
  SRT {"index":1,"startSeconds":1,"endSeconds":0,"english":"Hello","chinese":"你好"}
  VTT {"index":1,"startSeconds":1,"endSeconds":0,"english":"Hello","chinese":"你好"}
  probe exit = 1
  ```
- **根因定位**：`lines[arrowIdx].split('-->')[1]` 含有前导空白，原代码直接调用 `.split(/\s+/)[0]` 取得空字符串 `""`，被 `Number("") || 0` 转为 `0`。

## 2. Red 阶段失败回归测试（Commit `7c147ae`）
- **运行命令**：`node frontend/mobile/tests/subtitleParser.test.mjs`
- **实测输出**：
  ```text
  AssertionError [ERR_ASSERTION]: TC01 结束秒数应为 3.5
  0 !== 3.5
  RED EXIT = 1
  ```

## 3. Green 阶段修复后复测（Commit `37a9da4` & PR #9 审查修复 `2738a87`）
- **运行命令**：同上探针 + `node frontend/mobile/tests/subtitleParser.test.mjs`
- **实测输出**：
  ```text
  SRT {"index":1,"startSeconds":1,"endSeconds":3.5,"english":"Hello","chinese":"你好"}
  VTT {"index":1,"startSeconds":1,"endSeconds":3.5,"english":"Hello","chinese":"你好"}
  GREEN PROBE EXIT = 0
  SUBTITLE_PARSER_TESTS_PASSED | TC01-TC04 + VTT metadata verified
  ```
