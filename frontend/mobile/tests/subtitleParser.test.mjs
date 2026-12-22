/** SE-01 字幕解析回归测试（覆盖 TC01–TC04，直接调用生产函数 parseSubtitleText）。 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseSubtitleText, parseSubtitleWithStats } from '../src/utils/subtitleParser.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..', '..');

// TC01: 标准 SRT 毫秒逗号格式
{
  const srt = '1\n00:00:01,000 --> 00:00:03,500\nHello\n你好\n';
  const cues = parseSubtitleText(srt);
  assert.equal(cues.length, 1, 'TC01 应解析出 1 条字幕');
  assert.equal(cues[0].startSeconds, 1, 'TC01 起始秒数应为 1');
  assert.equal(cues[0].endSeconds, 3.5, 'TC01 结束秒数应为 3.5');
  assert.equal(cues[0].english, 'Hello');
  assert.equal(cues[0].chinese, '你好');
}

// TC02: WebVTT 带 cue settings 与箭头周围多余空白/制表符
{
  const vtt = 'WEBVTT\n\n00:01.000   -->   \t00:03.500 align:start position:0%\nHello VTT\n你好 VTT\n';
  const cues = parseSubtitleText(vtt);
  assert.equal(cues.length, 1, 'TC02 应解析出 1 条字幕');
  assert.equal(cues[0].startSeconds, 1, 'TC02 起始秒数应为 1');
  assert.equal(cues[0].endSeconds, 3.5, 'TC02 结束秒数应为 3.5');
  assert.equal(cues[0].english, 'Hello VTT');
  assert.equal(cues[0].chinese, '你好 VTT');
}

// TC03: 合法 0 秒起点 + UTF-8 BOM + CRLF + 多段双语
{
  const bomCrlf =
    '\uFEFF1\r\n00:00:00,000 --> 00:00:02,250\r\nStart at zero.\r\n从零秒开始。\r\n\r\n' +
    '2\r\n01:02:03.500 --> 01:02:06.000\r\nLong video cue.\r\n第一行中文\r\n第二行中文\r\n';
  const cues = parseSubtitleText(bomCrlf);
  assert.equal(cues.length, 2, 'TC03 应解析出 2 条字幕');
  assert.equal(cues[0].startSeconds, 0, 'TC03 合法 0 秒起点应保留');
  assert.equal(cues[0].endSeconds, 2.25);
  assert.equal(cues[1].startSeconds, 3723.5);
  assert.equal(cues[1].endSeconds, 3726);
  assert.equal(cues[1].chinese, '第一行中文 第二行中文');
}

// TC04: 非法数字、缺失结束时间、负数、倒序、零时长、NOTE 注释与好坏混合夹具
{
  const invalidOnly = [
    'WEBVTT',
    '',
    'NOTE 00:01.000 --> 00:02.000 这是注释不是字幕',
    '',
    '00:01.000 -->',
    'Missing end time',
    '',
    'xx:yy.000 --> 00:03.000',
    'NaN timecode',
    '',
    '-00:01.000 --> 00:02.000',
    'Negative start',
    '',
    '00:05.000 --> 00:03.000',
    'Reversed interval',
    '',
    '00:04.000 --> 00:04.000',
    'Zero duration interval',
  ].join('\n');
  assert.equal(parseSubtitleText(invalidOnly).length, 0, 'TC04 全部非法块与注释均不得生成可播放字幕');

  const mixedFixture = fs.readFileSync(
    path.join(repoRoot, 'docs/software-engineering/fixtures/sample-mixed.vtt'),
    'utf8'
  );
  const mixedCues = parseSubtitleText(mixedFixture);
  assert.equal(mixedCues.length, 2, 'TC04 好坏混合夹具应保留 2 条合法字幕并跳过 2 条异常块');
  assert.equal(mixedCues[0].startSeconds, 0);
  assert.equal(mixedCues[0].endSeconds, 2.5);
  assert.equal(mixedCues[1].startSeconds, 7);
  assert.equal(mixedCues[1].endSeconds, 10.25);
  // 审查回归：合法 WebVTT 的 STYLE 与 REGION 元数据块不得计入 skippedCount
  const vttWithStyle = [
    'WEBVTT',
    '',
    'STYLE',
    '::cue { color: #76E4CC; }',
    '',
    'REGION',
    'id:bottom width:80%',
    '',
    '00:01.000 --> 00:03.500 align:start',
    'Styled line',
    '带样式元数据字幕',
  ].join('\n');
  const styledRes = parseSubtitleWithStats(vttWithStyle);
  assert.equal(styledRes.cues.length, 1);
  assert.equal(styledRes.stats.skippedCount, 0, 'WebVTT STYLE/REGION 元数据块不应计入跳过异常数');
}

console.log('SUBTITLE_PARSER_TESTS_PASSED | TC01-TC04 + VTT metadata verified');
