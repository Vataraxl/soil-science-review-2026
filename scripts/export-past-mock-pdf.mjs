import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const pastMocksPath = path.join(projectRoot, 'src', 'data', 'pastMocks.ts');
const exportDir = path.join(projectRoot, 'exports');

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

const TYPE_META = [
  { key: 'term', title: '一、名词解释', note: '先闭卷口述或简写定义，再核对采分关键词' },
  { key: 'fill', title: '二、填空题', note: '注意专业术语准确度与单位/符号规范' },
  { key: 'short', title: '三、简答题', note: '分条作答、先列核心观点再简述机制' },
  { key: 'essay', title: '四、论述题', note: '按“概念/机制 → 影响因素 → 生产管理措施”展开' },
];

const CHAPTER_LABELS = {
  ch1: '第1章',
  ch2: '第2章',
  ch3: '第3章',
  ch4: '第4章',
  ch5: '第5章',
  ch6: '第6章',
};

function findBrowserExecutable() {
  for (const candidate of EDGE_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('未找到可用的 Microsoft Edge 或 Chrome 浏览器可执行文件。');
}

function loadPastMocks() {
  const source = fs.readFileSync(pastMocksPath, 'utf8');
  const withoutImports = source.replace(
    /^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm,
    '',
  );
  const stripped = stripTypeScriptTypes(withoutImports, { mode: 'strip' });
  const executable = stripped
    .replace(/\bexport\s+const\s+pastMockPapers\b/, 'const pastMockPapers')
    .replace(/^\s*export\s+default\s+[\s\S]*?;\s*$/gm, '');
  const fn = new Function(`${executable}\nreturn pastMockPapers;`);
  const papers = fn();
  if (!Array.isArray(papers) || papers.length !== 2) {
    throw new Error('未能从 src/data/pastMocks.ts 解析到 2 套历年模拟卷。');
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

function renderRichText(text) {
  if (!text) return '';
  return escapeHtml(text)
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong class="kw-u">$1</strong>')
    .replace(/`([^`]+)`/g, '<span class="mono-inline">$1</span>')
    .replace(/\n/g, '<br />');
}

function renderFillStemHtml(stem) {
  return escapeHtml(stem).replace(/_{3,}/g, '<span class="fill-line">&nbsp;</span>');
}

function renderChk(lg = false) {
  return `<span class="chk${lg ? ' lg' : ''}" aria-hidden="true"></span>`;
}

function formatPrimaryFillAnswer(ansRaw) {
  const parts = String(ansRaw ?? '').split(/[｜|]/);
  return parts[0] || ansRaw;
}

function buildCss() {
  return `
  @page {
    size: A4 portrait;
    margin: 13mm 14mm 15mm 14mm;
    @bottom-center {
      content: "《基础土壤学》2026 历年模拟题精编（2合1 · 含规范答案） · 第 " counter(page) " 页 / 共 " counter(pages) " 页";
      font-family: "SimSun", "NSimSun", "Songti SC", serif;
      font-size: 7.8pt;
      color: #444;
    }
  }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "SimSun", "NSimSun", "Songti SC", "Cambria Math", "Segoe UI Symbol", serif;
    font-size: 9.2pt;
    line-height: 1.54;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .chk {
    display: inline-block;
    width: 7.4pt;
    height: 7.4pt;
    border: 0.85pt solid #000;
    margin-right: 4px;
    vertical-align: -0.9pt;
    background: #fff;
  }

  .chk.lg {
    width: 8.6pt;
    height: 8.6pt;
    border-width: 1pt;
    vertical-align: -1.1pt;
  }

  .kw-u {
    font-weight: 700;
    color: #000;
    text-decoration: underline;
    text-decoration-thickness: 0.8pt;
    text-underline-offset: 1.8px;
  }

  .mono-inline {
    font-family: "Cambria Math", "Segoe UI Symbol", monospace;
    font-weight: 700;
  }

  /* 卷首标题栏 */
  .cover-banner {
    border: 1.6pt solid #000;
    padding: 10px 14px 9px;
    margin-bottom: 10px;
    text-align: center;
  }

  .cover-kicker {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.1pt;
    letter-spacing: 1.8px;
    color: #222;
    margin-bottom: 3px;
  }

  .cover-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 16.5pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    margin: 0 0 4px;
  }

  .cover-sub {
    font-size: 8.5pt;
    color: #222;
    margin-bottom: 6px;
  }

  .cover-meta {
    border-top: 0.8pt solid #000;
    border-bottom: 0.8pt solid #000;
    padding: 4px 6px;
    font-size: 8.2pt;
    line-height: 1.48;
    margin-bottom: 6px;
  }

  .round-checks {
    display: flex;
    justify-content: center;
    gap: 20px;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.6pt;
    font-weight: 700;
  }

  .toc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px 10px;
    margin-bottom: 10px;
  }

  .toc-box {
    border: 0.75pt solid #444;
    padding: 5px 8px;
    font-size: 8.2pt;
    line-height: 1.42;
  }

  .toc-box strong {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.6pt;
  }

  /* 篇章与卷标题 */
  .part-banner {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 12pt;
    font-weight: 700;
    margin: 10px 0 4px;
    padding: 4px 9px;
    background: #f2f2f2;
    border-top: 1.4pt solid #000;
    border-bottom: 1pt solid #000;
    border-left: 4pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .part-banner.page-start {
    break-before: page;
    page-break-before: always;
    margin-top: 0;
  }

  .part-desc {
    font-size: 8.1pt;
    color: #333;
    margin: 0 0 8px 2px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .paper-heading {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 10.8pt;
    font-weight: 700;
    margin: 10px 0 4px;
    padding: 3px 8px;
    border-left: 3pt solid #000;
    border-bottom: 1pt solid #000;
    background: #f6f6f6;
    break-after: avoid;
    page-break-after: avoid;
  }

  .paper-heading.paper-break {
    break-before: page;
    page-break-before: always;
    margin-top: 0;
  }

  .paper-heading .sub {
    font-family: "SimSun", serif;
    font-size: 8pt;
    font-weight: 400;
    color: #333;
    margin-left: 6px;
  }

  .sec-heading {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.6pt;
    font-weight: 700;
    margin: 8px 0 4px;
    padding-bottom: 1.5px;
    border-bottom: 0.65pt solid #555;
    break-after: avoid;
    page-break-after: avoid;
  }

  .sec-heading .sec-note {
    font-family: "SimSun", serif;
    font-size: 7.8pt;
    font-weight: 400;
    color: #444;
    margin-left: 5px;
  }

  /* 试题版：名词解释双列带作答横线 */
  .term-grid-q {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px 12px;
    margin-bottom: 6px;
  }

  .term-q-item {
    font-size: 9pt;
    padding: 2px 0 1px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .term-q-name {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
  }

  .write-line {
    border-bottom: 0.55pt solid #888;
    height: 12pt;
    margin-top: 1px;
  }

  /* 试题版：填空题 */
  .fill-list-q {
    margin: 0 0 6px;
    padding: 0;
    list-style: none;
  }

  .fill-q-item {
    font-size: 9pt;
    margin-bottom: 3.5px;
    line-height: 1.62;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .fill-line {
    display: inline-block;
    min-width: 58px;
    border-bottom: 0.8pt solid #000;
    margin: 0 2px;
    line-height: 1;
  }

  /* 试题版：简答与论述 */
  .open-q-item {
    margin-bottom: 6px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .open-q-stem {
    font-size: 9.1pt;
    line-height: 1.5;
  }

  .answer-space-sm {
    height: 28pt;
    border-bottom: 0.5pt dashed #999;
    margin-top: 2px;
  }

  .answer-space-lg {
    height: 46pt;
    border-bottom: 0.5pt dashed #999;
    margin-top: 2px;
  }

  .ch-tag {
    font-family: "SimSun", serif;
    font-size: 7.4pt;
    color: #555;
    margin-left: 4px;
    font-weight: 400;
  }

  /* 答案版：名词解释双列卡片 */
  .term-grid-a {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px 9px;
    margin-bottom: 6px;
  }

  .term-a-card {
    border: 0.6pt solid #666;
    border-left: 2pt solid #000;
    padding: 4px 7px;
    font-size: 8.4pt;
    line-height: 1.46;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .term-a-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 8.7pt;
    margin-bottom: 1.5px;
  }

  /* 答案版：填空题速查双列 */
  .fill-grid-a {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3px 10px;
    margin-bottom: 6px;
    border: 0.65pt solid #444;
    padding: 5px 8px;
    background: #fafafa;
  }

  .fill-a-item {
    font-size: 8.3pt;
    line-height: 1.44;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* 答案版：简答与论述 */
  .open-a-card {
    border-bottom: 0.5pt dotted #888;
    padding: 4px 0 5px;
    margin-bottom: 3px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .open-a-stem {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.9pt;
    font-weight: 700;
    margin-bottom: 2px;
  }

  .open-a-body {
    font-size: 8.6pt;
    line-height: 1.5;
    text-align: justify;
  }

  .open-a-tip {
    font-size: 7.7pt;
    color: #333;
    margin-top: 2px;
  }

  .kw-strip {
    margin-top: 2px;
    font-size: 7.5pt;
    color: #333;
  }

  .kw-chip {
    display: inline-block;
    border: 0.45pt solid #555;
    padding: 0 3px;
    margin: 0 3px 1px 0;
    font-size: 7.2pt;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
  }

  .doc-end {
    text-align: center;
    font-size: 8.1pt;
    color: #333;
    border-top: 0.9pt solid #000;
    margin-top: 10px;
    padding-top: 4px;
    letter-spacing: 1px;
  }
  `;
}

function groupByType(questions) {
  const map = { term: [], fill: [], short: [], essay: [] };
  for (const q of questions) {
    map[q.type].push(q);
  }
  return map;
}

function renderQuestionPaper(paper, index) {
  const byType = groupByType(paper.questions);
  const headingClass = index > 0 ? 'paper-heading paper-break' : 'paper-heading';

  const sectionsHtml = TYPE_META.map((meta) => {
    const list = byType[meta.key];
    if (!list.length) return '';

    if (meta.key === 'term') {
      const cards = list
        .map(
          (q, i) => `
          <div class="term-q-item">
            <div class="term-q-name">${renderChk()}${i + 1}. ${escapeHtml(q.stem)}<span class="ch-tag">${CHAPTER_LABELS[q.chapterId] ?? ''}</span></div>
            <div class="write-line"></div>
            <div class="write-line"></div>
          </div>`,
        )
        .join('');
      return `
        <h3 class="sec-heading">${meta.title}（${list.length} 题）<span class="sec-note">${meta.note}</span></h3>
        <div class="term-grid-q">${cards}</div>
      `;
    }

    if (meta.key === 'fill') {
      const items = list
        .map(
          (q, i) => `<li class="fill-q-item">${renderChk()}${i + 1}. ${renderFillStemHtml(q.stem)}<span class="ch-tag">${CHAPTER_LABELS[q.chapterId] ?? ''}</span></li>`,
        )
        .join('');
      return `
        <h3 class="sec-heading">${meta.title}（${list.length} 题）<span class="sec-note">${meta.note}</span></h3>
        <ul class="fill-list-q">${items}</ul>
      `;
    }

    const items = list
      .map(
        (q, i) => `
        <div class="open-q-item">
          <div class="open-q-stem">${renderChk()}<strong>${i + 1}.</strong> ${escapeHtml(q.stem)}<span class="ch-tag">${CHAPTER_LABELS[q.chapterId] ?? ''}</span></div>
          <div class="${meta.key === 'essay' ? 'answer-space-lg' : 'answer-space-sm'}"></div>
        </div>`,
      )
      .join('');
    return `
      <h3 class="sec-heading">${meta.title}（${list.length} 题）<span class="sec-note">${meta.note}</span></h3>
      ${items}
    `;
  }).join('');

  return `
    <section>
      <div class="${headingClass}">${escapeHtml(paper.title)}<span class="sub">${escapeHtml(paper.subtitle)}</span></div>
      ${sectionsHtml}
    </section>
  `;
}

function renderAnswerPaper(paper, index) {
  const byType = groupByType(paper.questions);
  const headingClass = index > 0 ? 'paper-heading paper-break' : 'paper-heading';

  const sectionsHtml = TYPE_META.map((meta) => {
    const list = byType[meta.key];
    if (!list.length) return '';

    if (meta.key === 'term') {
      const cards = list
        .map(
          (q, i) => `
          <div class="term-a-card">
            <div class="term-a-title">${renderChk()}${i + 1}. ${escapeHtml(q.stem)}<span class="ch-tag">${CHAPTER_LABELS[q.chapterId] ?? ''}</span></div>
            <div>${renderRichText(q.referenceAnswer)}</div>
          </div>`,
        )
        .join('');
      return `
        <h3 class="sec-heading">${meta.title}参考答案（${list.length} 题）</h3>
        <div class="term-grid-a">${cards}</div>
      `;
    }

    if (meta.key === 'fill') {
      const items = list
        .map((q, i) => {
          const ansList = (q.fillAnswers ?? [])
            .map((a) => `<strong class="kw-u">${escapeHtml(formatPrimaryFillAnswer(a))}</strong>`)
            .join('；');
          return `<div class="fill-a-item"><strong>${i + 1}.</strong> ${ansList}${q.fillUnordered ? ' <span class="ch-tag">(可互换)</span>' : ''}</div>`;
        })
        .join('');
      return `
        <h3 class="sec-heading">${meta.title}参考答案（${list.length} 题）</h3>
        <div class="fill-grid-a">${items}</div>
      `;
    }

    const items = list
      .map((q, i) => {
        const kwHtml = (q.keywords ?? [])
          .map((kw) => `<span class="kw-chip">${escapeHtml(kw)}</span>`)
          .join('');
        return `
          <div class="open-a-card">
            <div class="open-a-stem">${renderChk()}${i + 1}. ${escapeHtml(q.stem)}<span class="ch-tag">${CHAPTER_LABELS[q.chapterId] ?? ''}</span></div>
            <div class="open-a-body">${renderRichText(q.referenceAnswer)}</div>
            ${kwHtml ? `<div class="kw-strip"><strong>采分词：</strong>${kwHtml}</div>` : ''}
            ${q.tip ? `<div class="open-a-tip">说明：${escapeHtml(q.tip)}</div>` : ''}
          </div>`;
      })
      .join('');
    return `
      <h3 class="sec-heading">${meta.title}参考答案（${list.length} 题）</h3>
      ${items}
    `;
  }).join('');

  return `
    <section>
      <div class="${headingClass}">${escapeHtml(paper.title)} · 参考答案与采分要点<span class="sub">题号与上编试题版一一对应</span></div>
      ${sectionsHtml}
    </section>
  `;
}

function buildHtml(papers) {
  const p1 = papers[0];
  const p2 = papers[1];
  const totalQs = p1.questions.length + p2.questions.length;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>2026 基础土壤学 历年模拟题精编（2合1 · 含规范答案）</title>
  <style>${buildCss()}</style>
</head>
<body>
  <header class="cover-banner">
    <div class="cover-kicker">2026—2027 学年第一学期 · 黑白双面打印专版 · 2 合 1 题答合一</div>
    <h1 class="cover-title">《基础土壤学》历年模拟题精编（2 合 1）</h1>
    <div class="cover-sub">模拟卷（一）${p1.questions.length} 题 + 模拟卷（二）${p2.questions.length} 题 = 共 <strong>${totalQs}</strong> 题（已去重精编，配全套规范答案与采分关键词）</div>
    <div class="cover-meta">
      <strong>上编：</strong>历年模拟卷（一）&amp;（二）空白自测卷（适合打印限时闭卷练手）　｜　
      <strong>下编：</strong>全套参考答案与采分要点解析（加粗下划线为采分核心词）
    </div>
    <div class="round-checks">
      <span>${renderChk(true)}卷一闭卷自测</span>
      <span>${renderChk(true)}卷二闭卷自测</span>
      <span>${renderChk(true)}错题二刷巩固</span>
    </div>
  </header>

  <div class="toc-grid">
    <div class="toc-box"><strong>${escapeHtml(p1.title)}（${p1.questions.length} 题）</strong><br />名解 12 · 填空 16 · 简答 8 · 论述 4（覆盖第 1–5 章核心主干）</div>
    <div class="toc-box"><strong>${escapeHtml(p2.title)}（${p2.questions.length} 题）</strong><br />名解 11 · 填空 16 · 简答 7 · 论述 4（覆盖第 1–6 章综合提升）</div>
  </div>

  <h2 class="part-banner">上编　历年模拟题空白自测卷（2 套合编）</h2>
  <p class="part-desc">建议每套预留 90–120 分钟闭卷作答；完成自测后翻至下编对照加粗下划线采分词自评。</p>
  ${papers.map((p, i) => renderQuestionPaper(p, i)).join('')}

  <h2 class="part-banner page-start">下编　全套规范参考答案与采分要点解析</h2>
  <p class="part-desc">与上编题号一一对应，可直接拆页核对或遮挡正文作为考前主观题速背手册。</p>
  ${papers.map((p, i) => renderAnswerPaper(p, i)).join('')}

  <div class="doc-end">——— 《基础土壤学》2026 历年模拟题精编（2 合 1）结束 · 祝考试顺利 ———</div>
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
  const browserExe = findBrowserExecutable();
  const papers = loadPastMocks();
  const p1Count = papers[0].questions.length;
  const p2Count = papers[1].questions.length;
  const totalCount = p1Count + p2Count;
  if (p1Count !== 40 || p2Count !== 38 || totalCount !== 78) {
    throw new Error(`题量校验失败：预期 P1=40 / P2=38 / 共 78，实际 ${p1Count} / ${p2Count} / ${totalCount}`);
  }

  // 校验所有填空题空格数与答案数一致，且 ** 成对闭合
  for (const paper of papers) {
    for (const q of paper.questions) {
      if (q.type === 'fill') {
        const blanks = (q.stem.match(/_{3,}/g) || []).length;
        const ansCount = (q.fillAnswers || []).length;
        if (blanks !== ansCount || blanks === 0) {
          throw new Error(`填空题空位不匹配: ${q.id} 空格=${blanks} 答案=${ansCount}`);
        }
      }
      const boldMarks = (q.referenceAnswer.match(/\*\*/g) || []).length;
      if (boldMarks % 2 !== 0) {
        throw new Error(`Markdown 加粗符未成对闭合: ${q.id}`);
      }
    }
  }

  const html = buildHtml(papers);
  const rawStars = (html.match(/\*\*/g) || []).length;
  const brandHits = (html.match(/claude|anthropic/gi) || []).length;
  const metaRe =
    /PPT|留白|留空|空白处|标题下方|仅作|仅列|仅展示|仅给出|仅放|仅印|仅标|未展开|未写|未给出|未作解释|未说明|无文字|原件|原表|原图|原文|印作|误印|印刷|笔误|前后倒置|箭头处|补全讲义|补全第|补全原|讲义P|讲义 P|讲义此处|讲义中|讲义未|讲义仅|讲义专门|讲义把|讲义原|讲义用|讲义印|讲义给|讲义提到|讲义指出|讲义提出|讲义列出|摘自第|整理自第|（讲义|【讲义|【课堂留白|【读图留白|讲义勘误|课件|课堂原版|原版重点|老师课堂原话/g;
  const metaHits = html.match(metaRe) || [];
  if (rawStars > 0) throw new Error(`检测到未解析的 ** 标记: ${rawStars} 处`);
  if (brandHits > 0) throw new Error(`检测到品牌词残留: ${brandHits} 处`);
  if (metaHits.length > 0) {
    throw new Error(`检测到元评论残留: ${JSON.stringify(metaHits.slice(0, 10))}`);
  }

  fs.mkdirSync(exportDir, { recursive: true });
  const tmpHtml = path.join(exportDir, '_tmp_past_mocks_2in1.html');
  const outPdf = path.join(exportDir, '2026基础土壤学_历年模拟题精编_2合1含答案.pdf');
  fs.writeFileSync(tmpHtml, html, 'utf8');

  try {
    renderPdf(browserExe, tmpHtml, outPdf);
    const size = fs.statSync(outPdf).size;
    const raw = fs.readFileSync(outPdf).toString('latin1');
    const counts = [...raw.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
    const pages = counts.length > 0 ? Math.max(...counts) : 0;
    if (pages < 8 || pages > 18) {
      throw new Error(`页数超出 8–18 页合理区间：实际 ${pages} 页`);
    }
    console.log(`已生成: ${outPdf}`);
    console.log(`大小: ${(size / 1024).toFixed(1)} KB (${size} bytes) | 真实页数: ${pages} 页`);
    console.log(`核验通过: P1=${p1Count} | P2=${p2Count} | 总计=${totalCount} | **残留=0 | BrandHits=0 | MetaHits=0`);
  } finally {
    if (!process.argv.includes('--keep-html') && fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

main();
