import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const examsTsPath = path.join(projectRoot, 'src', 'data', 'exams.ts');
const exportDir = path.join(projectRoot, 'exports');

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findBrowserExecutable() {
  for (const candidate of EDGE_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('未找到可用的 Microsoft Edge 或 Chrome 浏览器可执行文件。');
}

function parsePaperArg(argv) {
  const idx = argv.indexOf('--paper');
  const raw = idx >= 0 && argv[idx + 1] ? argv[idx + 1].toUpperCase() : 'A';
  if (raw === 'ALL') return ['A', 'B'];
  if (raw === 'A' || raw === 'B') return [raw];
  throw new Error(`不支持的 --paper 参数: ${raw}（可选 A、B、all）`);
}

function loadExamPapers() {
  const source = fs.readFileSync(examsTsPath, 'utf8');
  const withoutTypeImports = source.replace(
    /^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm,
    '',
  );
  const stripped = stripTypeScriptTypes(withoutTypeImports, { mode: 'strip' });
  const executable = stripped
    .replace(/\bexport\s+const\s+examPapers\b/, 'const examPapers')
    .replace(/^\s*export\s+default\s+[\s\S]*?;\s*$/gm, '');
  const fn = new Function(`${executable}\nreturn examPapers;`);
  const papers = fn();

  if (!Array.isArray(papers) || papers.length === 0) {
    throw new Error('未能从 src/data/exams.ts 解析到 examPapers 数组。');
  }
  return papers;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripExamTag(stem) {
  return String(stem ?? '')
    .replace(/^【[^】]{1,20}】\s*/g, '')
    .trim();
}

function formatTextWithBreaks(text) {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

function formatFillStemHtml(stem) {
  const cleaned = stripExamTag(stem);
  // 将填空横线及其紧随的单位/标点绑在一起，避免句号或 % 孤立折行到行首
  const segments = cleaned.split(/(_{3,}(?:\s*[。，；：、%％]|（[^）]{1,6}）)?)/g);
  return segments
    .map((seg) => {
      if (/^_{3,}/.test(seg)) {
        const trailing = seg.replace(/^_{3,}/, '').trimStart();
        return `<span class="fill-nowrap"><span class="fill-blank" aria-label="填空横线">&nbsp;</span>${escapeHtml(trailing)}</span>`;
      }
      return escapeHtml(seg);
    })
    .join('');
}

function visualWidth(str) {
  let w = 0;
  for (const ch of String(str ?? '')) {
    w += ch.charCodeAt(0) > 127 ? 2 : 1;
  }
  return w;
}

function renderLines(count, heightMm = 7.6) {
  let html = '';
  for (let i = 0; i < count; i += 1) {
    html += `<div class="answer-line" style="height:${heightMm}mm"></div>`;
  }
  return `<div class="answer-lines">${html}</div>`;
}

function letterOf(idx) {
  return String.fromCharCode(65 + idx);
}

function formatFillAnswerParts(raw) {
  const parts = String(raw ?? '')
    .split(/[｜|]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return { primary: '', alts: [] };
  return { primary: parts[0], alts: parts.slice(1) };
}

function highlightKeywords(text, keywords) {
  const cleaned = String(text ?? '').replace(/\*\*([\s\S]+?)\*\*/g, '$1');
  let html = escapeHtml(cleaned).replace(/\n/g, '<br />');
  const sorted = [...(keywords ?? [])]
    .filter((k) => k && k.trim().length > 0)
    .sort((a, b) => b.length - a.length);
  for (const kw of sorted) {
    const escapedKw = escapeHtml(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escapedKw, 'g');
    html = html.replace(re, (m) => `<strong class="kw-hit">${m}</strong>`);
  }
  return html;
}

function groupQuestions(paper) {
  const byType = (type) => paper.questions.filter((q) => q.type === type);
  return {
    term: byType('term'),
    judge: byType('judge'),
    fill: byType('fill'),
    single: byType('single'),
    multi: byType('multi'),
    short: byType('short'),
    essay: byType('essay'),
  };
}

function validatePaper(paper) {
  const g = groupQuestions(paper);
  const total = paper.questions.reduce((s, q) => s + q.score, 0);
  if (total !== 100) {
    throw new Error(`${paper.id} 卷总分为 ${total}，不等于 100。`);
  }
  for (const q of g.fill) {
    if (!q.correctFill || q.correctFill.length !== 1) {
      throw new Error(`填空题 ${q.id} 空数量不是 1。`);
    }
  }
}

function buildPaperCss(footerLabel) {
  return `
  @page {
    size: A4 portrait;
    margin: 16mm 17mm 19mm 17mm;
    @bottom-center {
      content: "${footerLabel} · 第 " counter(page) " 页 / 共 " counter(pages) " 页";
      font-family: "SimSun", "NSimSun", "Songti SC", serif;
      font-size: 9pt;
      color: #444;
    }
  }

  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #111;
    font-family: "SimSun", "NSimSun", "Songti SC", "Cambria Math", "Segoe UI Symbol", serif;
    font-size: 10.5pt;
    line-height: 1.72;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .exam-header {
    text-align: center;
    margin-bottom: 10px;
  }

  .exam-header .school-line {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 12.5pt;
    font-weight: 700;
    letter-spacing: 1.5px;
    margin-bottom: 3px;
  }

  .exam-header .course-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 18pt;
    font-weight: 700;
    letter-spacing: 2px;
    margin: 2px 0 4px;
  }

  .exam-header .meta-line {
    font-size: 9.5pt;
    color: #222;
    margin: 2px 0;
  }

  .exam-header .notice-line {
    font-size: 9pt;
    color: #444;
    margin-top: 2px;
  }

  .student-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 10pt;
    margin: 10px 0 8px;
    padding: 0 2px;
    gap: 8px;
  }

  .student-field {
    white-space: nowrap;
  }

  .student-blank {
    display: inline-block;
    border-bottom: 1px solid #111;
    height: 1.15em;
    vertical-align: bottom;
  }

  .score-table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 14px;
    font-size: 9.5pt;
    text-align: center;
    table-layout: fixed;
  }

  .score-table th,
  .score-table td {
    border: 1px solid #222;
    padding: 4px 2px;
    height: 24px;
    font-weight: 400;
  }

  .score-table th {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    background: #f5f5f5;
    font-weight: 700;
    font-size: 9pt;
  }

  .score-table td.score-label {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    background: #fafafa;
  }

  .section {
    margin-top: 12px;
  }

  .section-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 11.5pt;
    font-weight: 700;
    margin: 12px 0 6px;
    padding: 3px 0;
    border-bottom: 1.2px solid #222;
    break-after: avoid;
    page-break-after: avoid;
  }

  .section-title .section-note {
    font-family: "SimSun", "NSimSun", serif;
    font-size: 9.5pt;
    font-weight: 400;
    color: #333;
    margin-left: 6px;
  }

  .sub-header {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 10pt;
    font-weight: 700;
    margin: 8px 0 4px;
    padding: 2px 6px;
    background: #f4f4f4;
    border-left: 3px solid #222;
    break-after: avoid;
    page-break-after: avoid;
  }

  .question-item {
    margin-bottom: 7px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .q-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
  }

  .q-stem {
    flex: 1;
    text-align: justify;
  }

  .q-num {
    font-weight: 700;
    margin-right: 4px;
  }

  .q-bracket {
    flex-shrink: 0;
    white-space: nowrap;
    font-weight: 400;
    letter-spacing: 0.5px;
    min-width: 56px;
    text-align: right;
  }

  .fill-nowrap {
    white-space: nowrap;
  }

  .fill-blank {
    display: inline-block;
    min-width: 28mm;
    border-bottom: 1px solid #111;
    margin: 0 3px;
    line-height: 1.1;
    text-align: center;
    vertical-align: baseline;
  }

  .options {
    margin: 3px 0 2px 22px;
    font-size: 10pt;
    line-height: 1.62;
  }

  .options.two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 16px;
    row-gap: 2px;
  }

  .options.one-col {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .option-item {
    padding-left: 18px;
    text-indent: -18px;
  }

  .term-item {
    margin-bottom: 8px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .term-title {
    font-size: 10.5pt;
    margin-bottom: 1px;
  }

  .short-item,
  .essay-item {
    margin-bottom: 10px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .answer-lines {
    margin: 3px 0 4px;
  }

  .answer-line {
    border-bottom: 0.85px dashed #777;
    width: 100%;
  }

  .essay-item .answer-line {
    border-bottom: 0.85px solid #888;
  }

  .paper-end {
    text-align: center;
    font-size: 9pt;
    color: #555;
    margin-top: 12px;
    letter-spacing: 2px;
  }

  /* 参考答案与解析专用样式 */
  .ans-header {
    text-align: center;
    border-bottom: 1.5px solid #222;
    padding-bottom: 8px;
    margin-bottom: 12px;
  }

  .ans-header .ans-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 16pt;
    font-weight: 700;
    letter-spacing: 1px;
    margin: 0 0 4px;
  }

  .ans-header .ans-sub {
    font-size: 9.5pt;
    color: #444;
  }

  .quick-table {
    width: 100%;
    border-collapse: collapse;
    margin: 5px 0 10px;
    font-size: 9.5pt;
    text-align: center;
    table-layout: fixed;
    break-inside: avoid;
  }

  .quick-table th,
  .quick-table td {
    border: 1px solid #444;
    padding: 4px 2px;
  }

  .quick-table th {
    background: #f2f2f2;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 9pt;
  }

  .quick-table td.ans-val {
    font-family: "Microsoft YaHei", "SimHei", "Segoe UI Symbol", sans-serif;
    font-weight: 700;
    color: #9e3d21;
  }

  .blank-badge {
    display: inline-block;
    font-family: "Microsoft YaHei", sans-serif;
    font-size: 7.8pt;
    font-weight: 700;
    color: #9e3d21;
    background: #fbeee9;
    border: 0.75px solid #d79c88;
    border-radius: 3px;
    padding: 0 4px;
    margin-left: 5px;
    line-height: 1.45;
    vertical-align: middle;
  }

  .ans-item {
    margin-bottom: 8px;
    padding: 5px 8px;
    border-left: 2.5px solid #d8d2c8;
    background: #fcfbf9;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .ans-item.is-blank {
    border-left-color: #c25f3f;
    background: #fefaf8;
  }

  .ans-stem {
    font-size: 10pt;
    margin-bottom: 2px;
  }

  .ans-body {
    font-size: 9.8pt;
    line-height: 1.66;
    text-align: justify;
  }

  .ans-main-val {
    font-weight: 700;
    color: #9e3d21;
  }

  .ans-meta {
    font-size: 9pt;
    color: #444;
    margin-top: 2px;
    line-height: 1.55;
  }

  .kw-list {
    margin-top: 3px;
    font-size: 9pt;
    color: #333;
  }

  .kw-chip {
    display: inline-block;
    font-family: "Microsoft YaHei", sans-serif;
    font-size: 8.2pt;
    font-weight: 700;
    color: #1f5c35;
    background: #e9f5ed;
    border: 0.7px solid #8ec2a0;
    border-radius: 2px;
    padding: 0 5px;
    margin: 1px 4px 1px 0;
    line-height: 1.45;
  }

  .kw-hit {
    color: #9e3d21;
    background: #f9ebe5;
    padding: 0 1px;
    border-radius: 2px;
  }
  `;
}

function renderOptions(options) {
  if (!Array.isArray(options) || options.length === 0) return '';
  const maxWidth = Math.max(...options.map((opt) => visualWidth(opt) + 4));
  const layoutClass = maxWidth <= 36 ? 'two-col' : 'one-col';
  const items = options
    .map(
      (opt, idx) =>
        `<div class="option-item">${letterOf(idx)}. ${escapeHtml(opt)}</div>`,
    )
    .join('');
  return `<div class="options ${layoutClass}">${items}</div>`;
}

function buildQuestionPaperHtml(paper) {
  const g = groupQuestions(paper);
  const footerLabel = `《基础土壤学》期末仿真试卷（${paper.id}卷）`;

  const termHtml = g.term
    .map(
      (q, i) => `
      <div class="term-item">
        <div class="term-title"><span class="q-num">${i + 1}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
        ${renderLines(3, 7.6)}
      </div>`,
    )
    .join('');

  const judgeHtml = g.judge
    .map(
      (q, i) => `
      <div class="question-item">
        <div class="q-row">
          <div class="q-stem"><span class="q-num">${i + 1}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
          <div class="q-bracket">（　　）</div>
        </div>
      </div>`,
    )
    .join('');

  const fillHtml = g.fill
    .map(
      (q, i) => `
      <div class="question-item">
        <div class="q-stem"><span class="q-num">${i + 1}.</span>${formatFillStemHtml(q.stem)}</div>
      </div>`,
    )
    .join('');

  const singleHtml = g.single
    .map(
      (q, i) => `
      <div class="question-item">
        <div class="q-row">
          <div class="q-stem"><span class="q-num">${i + 1}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
          <div class="q-bracket">（　　）</div>
        </div>
        ${renderOptions(q.options)}
      </div>`,
    )
    .join('');

  const multiHtml = g.multi
    .map(
      (q, i) => `
      <div class="question-item">
        <div class="q-row">
          <div class="q-stem"><span class="q-num">${i + 6}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
          <div class="q-bracket">（　　）</div>
        </div>
        ${renderOptions(q.options)}
      </div>`,
    )
    .join('');

  const shortHtml = g.short
    .map(
      (q, i) => `
      <div class="short-item">
        <div class="q-stem"><span class="q-num">${i + 1}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
        ${renderLines(6, 7.6)}
      </div>`,
    )
    .join('');

  const essayHtml = g.essay
    .map(
      (q, i) => `
      <div class="essay-item">
        <div class="q-stem"><span class="q-num">${i + 1}.</span>${escapeHtml(stripExamTag(q.stem))}</div>
        ${renderLines(14, 7.8)}
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>2026 基础土壤学期末仿真试卷（${paper.id}卷）试题版</title>
  <style>${buildPaperCss(footerLabel)}</style>
</head>
<body>
  <header class="exam-header">
    <div class="school-line">2026—2027 学年第一学期期末仿真考试试卷</div>
    <div class="course-title">《基础土壤学》（${paper.id} 卷）</div>
    <div class="meta-line">考试时间：2026年12月3日 下午15:20　　地点：待定　　考试方式：闭卷　　时长：${paper.durationMinutes} 分钟　　满分：${paper.totalScore} 分</div>
    <div class="notice-line">答题要求：请使用黑色或蓝色签字笔在试卷指定位置作答，字迹工整，卷面整洁。</div>
  </header>

  <div class="student-bar">
    <span class="student-field">学院：<span class="student-blank" style="width:32mm"></span></span>
    <span class="student-field">专业班级：<span class="student-blank" style="width:32mm"></span></span>
    <span class="student-field">姓名：<span class="student-blank" style="width:26mm"></span></span>
    <span class="student-field">学号：<span class="student-blank" style="width:30mm"></span></span>
  </div>

  <table class="score-table">
    <thead>
      <tr>
        <th style="width:12%">题号</th>
        <th>一、名解</th>
        <th>二、判断</th>
        <th>三、填空</th>
        <th>四、选择</th>
        <th>五、简答</th>
        <th>六、论述</th>
        <th>总分</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="score-label">满分</td>
        <td>15</td>
        <td>10</td>
        <td>20</td>
        <td>15</td>
        <td>25</td>
        <td>15</td>
        <td>100</td>
      </tr>
      <tr>
        <td class="score-label">得分</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
    </tbody>
  </table>

  <section class="section">
    <h2 class="section-title">一、名词解释<span class="section-note">（本大题共 5 小题，每小题 3 分，共 15 分）</span></h2>
    ${termHtml}
  </section>

  <section class="section">
    <h2 class="section-title">二、判断题<span class="section-note">（本大题共 10 小题，每小题 1 分，共 10 分；正确的打“√”，错误的打“×”）</span></h2>
    ${judgeHtml}
  </section>

  <section class="section">
    <h2 class="section-title">三、填空题<span class="section-note">（本大题共 10 空，每空 2 分，共 20 分）</span></h2>
    ${fillHtml}
  </section>

  <section class="section">
    <h2 class="section-title">四、选择题<span class="section-note">（本大题共 10 小题，共 15 分；第 1–5 题单选每题 1 分，第 6–10 题多选每题 2 分）</span></h2>
    <div class="sub-header">（一）单项选择题（第 1–5 题，每小题 1 分，共 5 分；每题只有一个正确答案）</div>
    ${singleHtml}
    <div class="sub-header">（二）多项选择题（第 6–10 题，每小题 2 分，共 10 分；错选、多选或漏选均不得分）</div>
    ${multiHtml}
  </section>

  <section class="section">
    <h2 class="section-title">五、简答题<span class="section-note">（本大题共 5 小题，每小题 5 分，共 25 分）</span></h2>
    ${shortHtml}
  </section>

  <section class="section">
    <h2 class="section-title">六、论述题<span class="section-note">（本大题共 1 小题，共 15 分）</span></h2>
    ${essayHtml}
  </section>

  <div class="paper-end">——— 试卷结束，请仔细检查 ———</div>
</body>
</html>`;
}

function blankBadge(q) {
  return q.isBlankPoint ? '<span class="blank-badge">★ 核心高频考点</span>' : '';
}

function renderKeywordChips(keywords) {
  if (!Array.isArray(keywords) || keywords.length === 0) return '';
  const chips = keywords.map((k) => `<span class="kw-chip">${escapeHtml(k)}</span>`).join('');
  return `<div class="kw-list"><strong>采分关键词：</strong>${chips}</div>`;
}

function buildAnswerKeyHtml(paper) {
  const g = groupQuestions(paper);
  const footerLabel = `《基础土壤学》期末仿真试卷（${paper.id}卷）参考答案与解析`;

  const judgeQuickHeaders = g.judge.map((_, i) => `<th>${i + 1}</th>`).join('');
  const judgeQuickVals = g.judge
    .map((q) => `<td class="ans-val">${q.correctJudge ? '√' : '×'}</td>`)
    .join('');

  const choiceList = [...g.single, ...g.multi];
  const choiceQuickHeaders = choiceList
    .map((_, i) => `<th>${i + 1}<br /><span style="font-weight:400;font-size:7.5pt">${i < 5 ? '单1分' : '多2分'}</span></th>`)
    .join('');
  const choiceQuickVals = choiceList
    .map((q) => {
      if (q.type === 'single') {
        return `<td class="ans-val">${letterOf(q.correctSingle)}</td>`;
      }
      const letters = (q.correctMulti ?? []).map(letterOf).join('');
      return `<td class="ans-val">${letters}</td>`;
    })
    .join('');

  const termAnsHtml = g.term
    .map(
      (q, i) => `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}. ${escapeHtml(stripExamTag(q.stem))}</strong>（${q.score} 分）${blankBadge(q)}</div>
        <div class="ans-body"><strong>参考答案：</strong>${highlightKeywords(q.referenceAnswer, q.rubricKeywords)}</div>
        ${renderKeywordChips(q.rubricKeywords)}
        <div class="ans-meta"><strong>考点出处与提示：</strong>${escapeHtml(q.explanation)}</div>
      </div>`,
    )
    .join('');

  const judgeDetailHtml = g.judge
    .map(
      (q, i) => `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}.</strong> <span class="ans-main-val">${q.correctJudge ? '√（正确）' : '×（错误）'}</span>${blankBadge(q)} — ${escapeHtml(stripExamTag(q.stem))}</div>
        <div class="ans-meta"><strong>解析：</strong>${escapeHtml(q.explanation)}</div>
      </div>`,
    )
    .join('');

  const fillDetailHtml = g.fill
    .map((q, i) => {
      const { primary, alts } = formatFillAnswerParts(q.correctFill?.[0] ?? '');
      const altText =
        alts.length > 0 ? `（可接受等价写法：${escapeHtml(alts.join(' / '))}）` : '';
      return `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}.</strong> <span class="ans-main-val">${escapeHtml(primary)}</span>${altText}${blankBadge(q)}</div>
        <div class="ans-meta"><strong>题目：</strong>${escapeHtml(stripExamTag(q.stem))}<br /><strong>解析：</strong>${escapeHtml(q.explanation)}</div>
      </div>`;
    })
    .join('');

  const choiceDetailHtml = choiceList
    .map((q, i) => {
      const isSingle = q.type === 'single';
      const ansText = isSingle
        ? `${letterOf(q.correctSingle)}`
        : (q.correctMulti ?? []).map(letterOf).join('');
      const typeTag = isSingle ? '单选 · 1分' : '多选 · 2分';
      return `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}.</strong> [${typeTag}] 答案：<span class="ans-main-val">${ansText}</span>${blankBadge(q)} — ${escapeHtml(stripExamTag(q.stem))}</div>
        <div class="ans-meta"><strong>解析：</strong>${escapeHtml(q.explanation)}</div>
      </div>`;
    })
    .join('');

  const shortAnsHtml = g.short
    .map(
      (q, i) => `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}. ${escapeHtml(stripExamTag(q.stem))}</strong>（${q.score} 分）${blankBadge(q)}</div>
        <div class="ans-body"><strong>参考答案：</strong><br />${highlightKeywords(q.referenceAnswer, q.rubricKeywords)}</div>
        ${renderKeywordChips(q.rubricKeywords)}
        <div class="ans-meta"><strong>评分提示：</strong>${escapeHtml(q.explanation)}</div>
      </div>`,
    )
    .join('');

  const essayAnsHtml = g.essay
    .map(
      (q, i) => `
      <div class="ans-item ${q.isBlankPoint ? 'is-blank' : ''}">
        <div class="ans-stem"><strong>${i + 1}. ${escapeHtml(stripExamTag(q.stem))}</strong>（${q.score} 分）${blankBadge(q)}</div>
        <div class="ans-body"><strong>参考答案：</strong><br />${highlightKeywords(q.referenceAnswer, q.rubricKeywords)}</div>
        ${renderKeywordChips(q.rubricKeywords)}
        <div class="ans-meta"><strong>评分提示：</strong>${escapeHtml(q.explanation)}</div>
      </div>`,
    )
    .join('');

  const blankCount = paper.questions.filter((q) => q.isBlankPoint).length;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>2026 基础土壤学期末仿真试卷（${paper.id}卷）参考答案与解析</title>
  <style>${buildPaperCss(footerLabel)}</style>
</head>
<body>
  <header class="ans-header">
    <h1 class="ans-title">《基础土壤学》（${paper.id} 卷）参考答案与解析</h1>
    <div class="ans-sub">2026年12月3日 下午15:20 · 满分 100 分 · 共 41 题（含 ${blankCount} 道标注 ★ 的核心高频考点题）</div>
  </header>

  <section class="section">
    <h2 class="section-title">客观题答案速查表</h2>
    <div style="font-size:9.2pt;margin:4px 0 2px;font-weight:700;">二、判断题（10 题，每题 1 分，共 10 分）</div>
    <table class="quick-table">
      <thead><tr>${judgeQuickHeaders}</tr></thead>
      <tbody><tr>${judgeQuickVals}</tr></tbody>
    </table>
    <div style="font-size:9.2pt;margin:6px 0 2px;font-weight:700;">四、选择题（1–5 题单选每题 1 分，6–10 题多选每题 2 分，共 15 分）</div>
    <table class="quick-table">
      <thead><tr>${choiceQuickHeaders}</tr></thead>
      <tbody><tr>${choiceQuickVals}</tr></tbody>
    </table>
  </section>

  <section class="section">
    <h2 class="section-title">一、名词解释<span class="section-note">（5 小题 × 3 分 = 15 分）</span></h2>
    ${termAnsHtml}
  </section>

  <section class="section">
    <h2 class="section-title">二、判断题解析<span class="section-note">（10 小题 × 1 分 = 10 分）</span></h2>
    ${judgeDetailHtml}
  </section>

  <section class="section">
    <h2 class="section-title">三、填空题答案与解析<span class="section-note">（10 空 × 2 分 = 20 分）</span></h2>
    ${fillDetailHtml}
  </section>

  <section class="section">
    <h2 class="section-title">四、选择题解析<span class="section-note">（1–5 单选 5 分 + 6–10 多选 10 分 = 15 分）</span></h2>
    ${choiceDetailHtml}
  </section>

  <section class="section">
    <h2 class="section-title">五、简答题参考答案<span class="section-note">（5 小题 × 5 分 = 25 分）</span></h2>
    ${shortAnsHtml}
  </section>

  <section class="section">
    <h2 class="section-title">六、论述题参考答案<span class="section-note">（1 小题 × 15 分 = 15 分）</span></h2>
    ${essayAnsHtml}
  </section>

  <div class="paper-end">——— 参考答案与解析结束 ———</div>
</body>
</html>`;
}

function renderPdf(browserExe, htmlPath, pdfPath) {
  const fileUrl = pathToFileURL(htmlPath).href;
  execFileSync(
    browserExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      fileUrl,
    ],
    { stdio: 'pipe' },
  );
  if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size === 0) {
    throw new Error(`PDF 生成失败或为空: ${pdfPath}`);
  }
}

function main() {
  const targetIds = parsePaperArg(process.argv.slice(2));
  const browserExe = findBrowserExecutable();
  const papers = loadExamPapers();
  fs.mkdirSync(exportDir, { recursive: true });

  console.log(`使用浏览器: ${browserExe}`);
  const outputs = [];

  for (const id of targetIds) {
    const paper = papers.find((p) => p.id === id);
    if (!paper) {
      throw new Error(`未找到 ${id} 卷数据。`);
    }
    validatePaper(paper);

    const jobs = [
      {
        htmlName: `_tmp_${id}_exam.html`,
        pdfName: `2026基础土壤学期末仿真试卷_${id}卷_试题版.pdf`,
        html: buildQuestionPaperHtml(paper),
      },
      {
        htmlName: `_tmp_${id}_answers.html`,
        pdfName: `2026基础土壤学期末仿真试卷_${id}卷_参考答案与解析.pdf`,
        html: buildAnswerKeyHtml(paper),
      },
    ];

    for (const job of jobs) {
      const htmlPath = path.join(exportDir, job.htmlName);
      const pdfPath = path.join(exportDir, job.pdfName);
      fs.writeFileSync(htmlPath, job.html, 'utf8');
      try {
        renderPdf(browserExe, htmlPath, pdfPath);
        const size = fs.statSync(pdfPath).size;
        outputs.push({ pdfPath, size });
        console.log(`已生成: ${pdfPath} (${(size / 1024).toFixed(1)} KB)`);
      } finally {
        if (fs.existsSync(htmlPath)) {
          fs.unlinkSync(htmlPath);
        }
      }
    }
  }

  console.log(`导出完成，共生成 ${outputs.length} 份 PDF。`);
}

main();
