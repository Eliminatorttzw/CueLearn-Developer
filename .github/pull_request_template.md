## 变更背景与目标
简述本 PR 解决的问题与核心改动。

## 关联需求 / Issue
Closes # / Refs #

## 变更清单
-

## 验证命令与真实结果
- [ ] `python scripts/se/verify.py --suite mobile`
- [ ] `python scripts/se/verify.py --suite backend`
- [ ] `python scripts/se/verify.py --suite contract`
- [ ] `python scripts/se/verify.py --suite model`

## 审查自查清单
- [ ] 仅修改当前需求相关文件，未破坏 v2 API / 旧数据兼容
- [ ] 无本机绝对路径、密钥、账号凭证或未脱敏数据泄露
- [ ] 异常路径、边界条件、账号隔离与防重复计数已核对
- [ ] 测试均直接调用生产函数，未放宽或跳过关键断言

## 风险、待验收项与回滚方案
- 风险与限制：
- 回滚方式：可通过 `git revert` 本合并提交无损回退。
