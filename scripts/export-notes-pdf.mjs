import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const dataDir = path.join(projectRoot, 'src', 'data');
const exportDir = path.join(projectRoot, 'exports');

const EDGE_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findBrowserExecutable() {
  for (const candidate of EDGE_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('未找到可用的 Microsoft Edge 或 Chrome 浏览器可执行文件。');
}

function loadChapter(num) {
  const filePath = path.join(dataDir, `ch${num}.ts`);
  const source = fs.readFileSync(filePath, 'utf8');
  const withoutImports = source.replace(
    /^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm,
    '',
  );
  const stripped = stripTypeScriptTypes(withoutImports, { mode: 'strip' });
  const exportName = `ch${num}Data`;
  const executable = stripped
    .replace(new RegExp(`\\bexport\\s+const\\s+${exportName}\\b`), `const ${exportName}`)
    .replace(/^\s*export\s+default\s+[\s\S]*?;\s*$/gm, '');
  const fn = new Function(`${executable}\nreturn ${exportName};`);
  const data = fn();
  if (!data || !Array.isArray(data.sections)) {
    throw new Error(`加载 ch${num}.ts 失败。`);
  }
  return data;
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 将 **关键术语** 渲染为黑白高对比「加粗 + 下划线」，并将换行转为 <br />
 */
function renderRichText(text) {
  if (!text) return '';
  const escaped = escapeHtml(text);
  return escaped
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong class="kw-u">$1</strong>')
    .replace(/`([^`]+)`/g, '<span class="mono-inline">$1</span>')
    .replace(/\n/g, '<br />');
}

function shortPdfLabel(pdfName) {
  return String(pdfName ?? '')
    .replace(/\.pdf$/i, '')
    .replace(/^\d+-/, '')
    .replace(/-\d{8}$/, '')
    .replace(/^\d{8}-/, '')
    .trim();
}

function renderCheckBox(cls = '') {
  return `<span class="chk${cls ? ` ${cls}` : ''}" aria-hidden="true"></span>`;
}

/**
 * 纯黑白高对比矢量线框 SVG：土壤胶体微粒双电层构造示意图
 */
function renderColloidDoubleLayerSvg() {
  return `
  <svg viewBox="0 0 640 228" class="bw-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="土壤胶体微粒双电层构造黑白示意图">
    <defs>
      <pattern id="coreHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#777" stroke-width="0.9" />
      </pattern>
    </defs>

    <rect x="6" y="6" width="628" height="216" rx="4" fill="#fff" stroke="#000" stroke-width="1.2" />
    <text x="16" y="23" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="9.8" font-weight="700" fill="#000">⑤ 本体溶液（电中性，游离阴/阳离子随机分布）</text>

    <g transform="translate(152, 120)">
      <circle r="86" fill="#fff" stroke="#000" stroke-width="1.1" stroke-dasharray="5,3" />
      <circle r="62" fill="#f5f5f5" stroke="#000" stroke-width="1.3" />
      <circle r="43" fill="#fff" stroke="#000" stroke-width="1.5" />
      <circle r="29" fill="url(#coreHatch)" stroke="#000" stroke-width="1.8" />
      <rect x="-24" y="-12" width="48" height="24" rx="2" fill="#fff" stroke="#000" stroke-width="0.6" />
      <text x="0" y="-1" text-anchor="middle" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="8.8" font-weight="700" fill="#000">① 胶核</text>
      <text x="0" y="9" text-anchor="middle" font-family="SimSun, serif" font-size="7.1" fill="#000">d &lt; 2 μm</text>

      ${[0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 36;
          const y = Math.sin(rad) * 36;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="#fff" stroke="#000" stroke-width="1" /><text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.8" font-weight="700" fill="#000">−</text>`;
        })
        .join('')}

      ${[20, 80, 140, 200, 260, 320]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 52.5;
          const y = Math.sin(rad) * 52.5;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#000" /><text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.3" font-weight="700" fill="#fff">+</text>`;
        })
        .join('')}

      ${[
        { deg: 12, t: '+' },
        { deg: 58, t: '+' },
        { deg: 112, t: '+' },
        { deg: 162, t: '−' },
        { deg: 215, t: '+' },
        { deg: 252, t: '+' },
        { deg: 300, t: '+' },
        { deg: 342, t: '−' },
      ]
        .map(({ deg, t }) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 74;
          const y = Math.sin(rad) * 74;
          return t === '+'
            ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#fff" stroke="#000" stroke-width="1.2" /><text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.3" font-weight="700" fill="#000">+</text>`
            : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#fff" stroke="#666" stroke-width="0.9" stroke-dasharray="2,1" /><text x="${x.toFixed(1)}" y="${(y + 2.7).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="7.8" font-weight="700" fill="#333">−</text>`;
        })
        .join('')}
    </g>

    <g stroke="#000" stroke-width="0.9" fill="none">
      <polyline points="175,110 260,50 282,50" />
      <polyline points="189,102 260,80 282,80" />
      <polyline points="204,118 260,116 282,116" />
      <polyline points="233,146 260,156 282,156" />
      <polyline points="246,184 260,191 282,191" />
      <path d="M 556,102 L 564,102 L 564,172 L 556,172" stroke-width="1.2" />
      <path d="M 594,40 L 602,40 L 602,132 L 594,132" stroke-width="1.1" stroke-dasharray="3,2" />
    </g>

    <g font-family="SimSun, NSimSun, serif" fill="#000">
      <text x="288" y="53" font-size="9.1"><tspan font-family="SimHei, sans-serif" font-weight="700">① 胶核：</tspan>固体微粒本体（矿质/腐殖质），本身构成骨架</text>
      <text x="288" y="83" font-size="9.1"><tspan font-family="SimHei, sans-serif" font-weight="700">② 决定电位离子层：</tspan>表面永久/可变电荷（常为负离子 −）</text>
      <text x="288" y="112" font-size="9.1"><tspan font-family="SimHei, sans-serif" font-weight="700">③ 非活性层（紧密层）：</tspan>静电紧吸反离子(+)，相对固定</text>
      <text x="288" y="126" font-size="8.1" fill="#333">与胶核、决定电位离子层合称“胶粒”（不随水自由分散）</text>
      <text x="288" y="153" font-size="9.1"><tspan font-family="SimHei, sans-serif" font-weight="700">④ 扩散层：</tspan>反离子渐稀、可自由<tspan font-weight="700" text-decoration="underline">离子交换</tspan>，厚度决定凝聚/分散</text>
      <text x="288" y="167" font-size="8.1" fill="#333">（扩散层越薄越易凝聚；Ca²⁺压缩强，Na⁺水化膜厚易分散）</text>
      <text x="288" y="195" font-size="9.1"><tspan font-family="SimHei, sans-serif" font-weight="700">⑤ 本体溶液：</tspan>电中性自由溶液，离子总正负电荷相等</text>
      <text x="574" y="137" font-family="SimHei, sans-serif" font-size="8.3" font-weight="700" text-anchor="middle" transform="rotate(90 574 137)">补偿离子层(③+④)</text>
      <text x="613" y="86" font-family="SimHei, sans-serif" font-size="8.3" font-weight="700" text-anchor="middle" transform="rotate(90 613 86)">胶粒(①+②+③)</text>
    </g>

    <text x="16" y="213" font-family="SimSun, serif" font-size="7.9" fill="#333">记忆口诀：内“核”→二“定”（负电）→三“紧/非活”（紧吸）→四“扩”（交换主导）→五“液”（中性）；双电层 = ② + (③+④)</text>
  </svg>`;
}

function buildCss() {
  return `
  @page {
    size: A4 portrait;
    margin: 10mm 10.5mm 11.5mm 10.5mm;
    @bottom-center {
      content: "《基础土壤学》2026 全量知识点背诵手册（黑白打印版） · 第 " counter(page) " 页 / 共 " counter(pages) " 页";
      font-family: "SimSun", "NSimSun", "Songti SC", serif;
      font-size: 7.5pt;
      color: #333;
    }
  }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "SimSun", "NSimSun", "Songti SC", "Cambria Math", "Segoe UI Symbol", serif;
    font-size: 7.85pt;
    line-height: 1.38;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .chk {
    display: inline-block;
    width: 6.4pt;
    height: 6.4pt;
    border: 0.8pt solid #000;
    margin-right: 3px;
    vertical-align: -0.6pt;
    background: #fff;
    flex-shrink: 0;
  }

  .chk.lg {
    width: 7.6pt;
    height: 7.6pt;
    border-width: 0.95pt;
    vertical-align: -0.9pt;
  }

  .kw-u {
    font-weight: 700;
    color: #000;
    text-decoration: underline;
    text-decoration-thickness: 0.75pt;
    text-underline-offset: 1.4px;
  }

  .mono-inline {
    font-family: "Cambria Math", "Segoe UI Symbol", monospace;
    font-weight: 700;
  }

  /* 卷首标题与打卡栏 */
  .cover-banner {
    border: 1.6pt solid #000;
    padding: 8px 12px 7px;
    margin-bottom: 6px;
    text-align: center;
  }

  .cover-kicker {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 7.9pt;
    letter-spacing: 2px;
    color: #222;
    margin-bottom: 2px;
  }

  .cover-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 17pt;
    font-weight: 700;
    letter-spacing: 1.2px;
    margin: 0 0 2px;
  }

  .cover-sub {
    font-size: 7.9pt;
    color: #222;
    margin-bottom: 4px;
  }

  .exam-strip {
    border-top: 0.8pt solid #000;
    border-bottom: 0.8pt solid #000;
    padding: 3.5px 5px;
    font-size: 7.6pt;
    margin-bottom: 4px;
    text-align: left;
    line-height: 1.42;
  }

  .round-checks {
    display: flex;
    justify-content: center;
    gap: 18px;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8pt;
    font-weight: 700;
    margin-top: 2px;
  }

  .toc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 7px;
    margin-bottom: 6px;
  }

  .toc-box {
    border: 0.7pt solid #444;
    padding: 3px 6px;
    font-size: 7.4pt;
    line-height: 1.35;
  }

  .toc-box strong {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 7.8pt;
  }

  /* 篇章大标题 */
  .part-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 10.8pt;
    font-weight: 700;
    margin: 8px 0 3px;
    padding: 2.5px 7px;
    background: #efefef;
    border-top: 1.3pt solid #000;
    border-bottom: 0.9pt solid #000;
    border-left: 3.5pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .part-desc {
    font-size: 7.3pt;
    color: #333;
    margin: 0 0 4px 2px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .sub-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9pt;
    font-weight: 700;
    margin: 6px 0 2.5px;
    padding-bottom: 1px;
    border-bottom: 0.9pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .chapter-header {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.5pt;
    font-weight: 700;
    margin: 7px 0 2.5px;
    padding: 2px 6px;
    border-left: 2.8pt solid #000;
    border-bottom: 0.85pt solid #000;
    background: #f3f3f3;
    break-after: avoid;
    page-break-after: avoid;
  }

  .chapter-meta {
    font-family: "SimSun", serif;
    font-size: 7.1pt;
    font-weight: 400;
    color: #333;
    margin-left: 5px;
  }

  .focus-box {
    border: 0.6pt dashed #444;
    padding: 2px 6px;
    margin: 1.5px 0 3px;
    font-size: 7.3pt;
    line-height: 1.35;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .sec-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.3pt;
    font-weight: 700;
    margin: 4px 0 1.5px;
    color: #000;
    border-bottom: 0.5pt solid #666;
    padding-bottom: 0.5px;
    break-after: avoid;
    page-break-after: avoid;
  }

  /* 知识点条目 */
  .kp-item {
    margin: 0 0 2.2px;
    padding: 1.5px 0 2px;
    border-bottom: 0.4pt dotted #aaa;
  }

  .kp-title-row {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8pt;
    font-weight: 700;
    margin-bottom: 0.4px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .kp-ref-badge {
    display: inline-block;
    border: 0.55pt solid #000;
    padding: 0 2.5px;
    font-size: 6.4pt;
    font-weight: 700;
    margin-left: 3px;
    background: #f2f2f2;
    vertical-align: middle;
  }

  .kp-src {
    font-family: "SimSun", serif;
    font-size: 6.7pt;
    font-weight: 400;
    color: #444;
    margin-left: 4px;
  }

  .kp-summary {
    font-size: 7.65pt;
    text-align: justify;
    margin: 0;
  }

  .kp-bullets {
    margin: 0.8px 0 0.8px 13px;
    padding: 0;
    font-size: 7.45pt;
    line-height: 1.35;
  }

  .kp-bullets li { margin: 0; }

  .formula-inline {
    font-size: 7.25pt;
    margin: 1px 0;
    padding: 1px 4.5px;
    border-left: 2pt solid #000;
    background: #f6f6f6;
    line-height: 1.32;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .formula-inline .expr {
    font-family: "Cambria Math", "Segoe UI Symbol", monospace;
    font-weight: 700;
  }

  /* 每章末尾全量留白规范背诵（双栏高密度，70 条零删减） */
  .blanks-block {
    margin: 4px 0 6px;
    padding-top: 2px;
  }

  .blanks-heading {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.1pt;
    font-weight: 700;
    background: #f4f4f4;
    border: 0.6pt solid #000;
    border-left: 2.6pt solid #000;
    padding: 1.8px 5px;
    margin-bottom: 3px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .blanks-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3px 6px;
  }

  .blank-card {
    border: 0.55pt solid #666;
    border-left: 1.8pt solid #000;
    padding: 2.5px 5px;
    font-size: 7.2pt;
    line-height: 1.34;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .blank-card.span-2 {
    grid-column: 1 / -1;
  }

  .blank-q {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 7.35pt;
    margin-bottom: 1px;
    line-height: 1.3;
  }

  .blank-a {
    text-align: justify;
    margin: 0;
  }

  .blank-kws {
    margin-top: 1px;
    font-size: 6.7pt;
    color: #222;
    line-height: 1.28;
  }

  .kw-tag {
    display: inline-block;
    border: 0.45pt solid #333;
    padding: 0 2px;
    margin: 0 2px 0.8px 0;
    font-size: 6.45pt;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    line-height: 1.25;
  }

  /* 黑白表格 */
  table.bw-table {
    width: 100%;
    border-collapse: collapse;
    margin: 2px 0 3.5px;
    font-size: 7.2pt;
    line-height: 1.32;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  table.bw-table th,
  table.bw-table td {
    border: 0.6pt solid #333;
    padding: 1.8px 3.5px;
    text-align: left;
    vertical-align: top;
  }

  table.bw-table th {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    background: #efefef;
    color: #000;
  }

  .table-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 7.35pt;
    font-weight: 700;
    margin: 2px 0 0.8px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .table-note {
    font-size: 6.8pt;
    color: #333;
    margin: -2px 0 3px;
  }

  .svg-wrap {
    border: 0.7pt solid #555;
    padding: 3px;
    margin: 2.5px 0 3.5px;
    background: #fff;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .bw-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .seq-box {
    border: 0.8pt solid #000;
    padding: 3.5px 6px;
    margin: 3.5px 0;
    font-size: 7.4pt;
    line-height: 1.4;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* 第四篇：名词解释双列 */
  .concept-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3.5px 6px;
  }

  .concept-card {
    border: 0.55pt solid #555;
    border-left: 1.8pt solid #000;
    padding: 2.8px 5px;
    font-size: 7.25pt;
    line-height: 1.35;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .concept-term {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 7.7pt;
    margin-bottom: 1px;
    display: flex;
    justify-content: space-between;
    gap: 4px;
  }

  .concept-ref {
    font-family: "SimSun", serif;
    font-weight: 400;
    font-size: 6.6pt;
    color: #444;
    white-space: nowrap;
  }

  .doc-end {
    text-align: center;
    font-size: 7.5pt;
    color: #333;
    border-top: 0.8pt solid #000;
    margin-top: 7px;
    padding-top: 3px;
    letter-spacing: 1.2px;
  }
  `;
}

function renderTable(table) {
  if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
  const ths = table.headers.map((h) => `<th>${renderRichText(h)}</th>`).join('');
  const trs = table.rows
    .map((row) => `<tr>${row.map((cell) => `<td>${renderRichText(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `
    ${table.title ? `<div class="table-title">表：${escapeHtml(table.title)}</div>` : ''}
    <table class="bw-table">
      <thead><tr>${ths}</tr></thead>
      <tbody>${trs}</tbody>
    </table>
    ${table.note ? `<div class="table-note">注：${renderRichText(table.note)}</div>` : ''}
  `;
}

function renderFormulaInline(formula) {
  if (!formula) return '';
  return `<div class="formula-inline">▸ <strong>公式【${escapeHtml(formula.name)}】：</strong><span class="expr">${escapeHtml(formula.expression)}</span>（详见第三篇公式总表）</div>`;
}

function buildHtml(chapters) {
  const totalKps = chapters.reduce(
    (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.points.length, 0),
    0,
  );
  const allBlanks = chapters.flatMap((c) => c.blanks);
  const totalBlanks = allBlanks.length;
  const totalTables = chapters.reduce(
    (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.points.filter((p) => p.table).length, 0),
    0,
  );

  // 自动收集全部公式
  const allFormulas = [];
  for (const ch of chapters) {
    for (const sec of ch.sections) {
      for (const kp of sec.points) {
        if (kp.formula) {
          allFormulas.push({
            chapterNum: ch.number,
            kpTitle: kp.title,
            formula: kp.formula,
          });
        }
      }
    }
  }

  // 自动收集全部核心名词解释闪卡
  const conceptCards = chapters.flatMap((ch) =>
    ch.flashcards
      .filter((fc) => fc.category === 'concept')
      .map((fc) => ({ ...fc, chapterNum: ch.number, chapterShort: ch.shortTitle })),
  );

  // 第一篇：全 6 章核心知识点 + 本章全部留白规范问答（零删减！）
  const part1Html = chapters
    .map((ch) => {
      const chKpCount = ch.sections.reduce((s, sec) => s + sec.points.length, 0);
      const focusHtml = (ch.examFocus ?? [])
        .map((f, idx) => `${idx + 1}. ${escapeHtml(f)}`)
        .join('　');

      const sectionsHtml = ch.sections
        .map((sec) => {
          const ptsHtml = sec.points
            .map((kp) => {
              const badges = [];
              if (kp.isBlankRelated) badges.push('<span class="kp-ref-badge">留白考点</span>');
              const bulletsHtml =
                kp.bullets && kp.bullets.length > 0
                  ? `<ul class="kp-bullets">${kp.bullets.map((b) => `<li>${renderRichText(b)}</li>`).join('')}</ul>`
                  : '';
              return `
              <div class="kp-item">
                <div class="kp-title-row">${renderCheckBox()}${escapeHtml(kp.title)}${badges.join('')}<span class="kp-src">[${escapeHtml(shortPdfLabel(kp.sourcePdf))} P${kp.sourcePage}]</span></div>
                <div class="kp-summary">${renderRichText(kp.summary)}</div>
                ${bulletsHtml}
                ${kp.table ? renderTable(kp.table) : ''}
                ${kp.formula ? renderFormulaInline(kp.formula) : ''}
              </div>`;
            })
            .join('');
          return `
            <div class="sec-title">${escapeHtml(sec.code)} ${escapeHtml(sec.title)}</div>
            ${ptsHtml}
          `;
        })
        .join('');

      const blanksCardsHtml = ch.blanks
        .map((b, idx) => {
          const isWide = (b.standardAnswer || '').length > 260;
          const kwHtml = (b.keywords ?? [])
            .map((kw) => `<span class="kw-tag">${escapeHtml(kw)}</span>`)
            .join('');
          const proofTag = b.isUserClassNote ? '<span class="kp-ref-badge">已校对</span>' : '';
          return `
          <div class="blank-card${isWide ? ' span-2' : ''}">
            <div class="blank-q">${renderCheckBox()}${idx + 1}. ${escapeHtml(b.prompt)}${proofTag}<span class="kp-src">[P${b.sourcePage}]</span></div>
            <p class="blank-a"><strong>答：</strong>${renderRichText(b.standardAnswer)}</p>
            ${kwHtml ? `<div class="blank-kws"><strong>采分词：</strong>${kwHtml}</div>` : ''}
          </div>`;
        })
        .join('');

      return `
        <div class="chapter-header">${renderCheckBox('lg')}第${ch.number}章：${escapeHtml(ch.title)}<span class="chapter-meta">（${ch.sourcePdfs.length} 份讲义 · ${chKpCount} 个知识点 · ${ch.blanks.length} 条留白问答）</span></div>
        ${focusHtml ? `<div class="focus-box"><strong>本章要点：</strong>${focusHtml}</div>` : ''}
        ${sectionsHtml}
        <div class="blanks-block">
          <div class="blanks-heading">本章高频留白与思考题规范背诵（共 ${ch.blanks.length} 条，全部审校为教材标准答案）</div>
          <div class="blanks-grid">${blanksCardsHtml}</div>
        </div>
      `;
    })
    .join('');

  // 第三篇：公式总表
  const formulaRowsHtml = allFormulas
    .map(
      (item, i) => `
      <tr>
        <td style="text-align:center;width:5%">${i + 1}</td>
        <td style="width:9%">第${item.chapterNum}章</td>
        <td style="width:20%"><strong>${escapeHtml(item.formula.name)}</strong></td>
        <td style="width:30%;font-family:'Cambria Math','Segoe UI Symbol',monospace;font-weight:700">${escapeHtml(item.formula.expression)}</td>
        <td>${renderRichText(item.formula.meaning)}${item.formula.typicalValues ? `（${renderRichText(item.formula.typicalValues)}）` : ''}</td>
      </tr>`,
    )
    .join('');

  // 第四篇：核心名词解释速背库
  const part4Html = conceptCards
    .map(
      (fc) => `
      <div class="concept-card">
        <div class="concept-term">
          <span>${renderCheckBox()}${escapeHtml(fc.front)}</span>
          <span class="concept-ref">第${fc.chapterNum}章</span>
        </div>
        <div>${renderRichText(fc.back)}</div>
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>2026 基础土壤学全量知识点背诵手册（黑白打印版）</title>
  <style>${buildCss()}</style>
</head>
<body>
  <!-- 卷首考情与打卡栏 -->
  <section class="cover-banner">
    <div class="cover-kicker">2026—2027 学年第一学期 · 全量无删减 · 黑白双面打印专版</div>
    <h1 class="cover-title">《基础土壤学》期末全量知识点背诵手册</h1>
    <div class="cover-sub">全覆盖 16 份讲义 PDF · ${totalKps} 个知识点 · ${totalBlanks} 条审校留白问答 · ${allFormulas.length} 个核心公式 · ${conceptCards.length} 条名解（加粗下划线为采分词）</div>
    <div class="exam-strip">
      <strong>期末考情：</strong>2026年12月3日 下午15:20（闭卷 · 满分100分 · 地点待定）　｜　
      <strong>六大题型：</strong>一、名解(15分/5题) · 二、判断(10分/10题) · 三、填空(20分/10空) · 四、选择(15分/5单选+5多选) · 五、简答(25分/5题) · 六、论述(15分/1题)
    </div>
    <div class="round-checks">
      <span>${renderCheckBox('lg')}一轮通背完成</span>
      <span>${renderCheckBox('lg')}二轮遮挡默写</span>
      <span>${renderCheckBox('lg')}三轮考前扫盲</span>
    </div>
  </section>

  <div class="toc-grid">
    <div class="toc-box"><strong>第一篇｜全 6 章知识点与全部留白问答（零删减）</strong><br />系统编排 ${totalKps} 个知识点、${totalTables} 张对比表及全部 ${totalBlanks} 条审校留白问答</div>
    <div class="toc-box"><strong>第二篇｜高频易混辨析 &amp; 期中薄弱项专项突破</strong><br />双电层黑白 SVG 图、高岭/蒙脱 8 维表、迁移对照表与 8 大易混对照</div>
    <div class="toc-box"><strong>第三篇｜核心公式总表、高频数字与 6 大必背序列</strong><br />${allFormulas.length} 个公式（含勘误）、关键数字速查表与排序序列（专攻填选判）</div>
    <div class="toc-box"><strong>第四篇｜全书核心名词解释速背库（${conceptCards.length} 条）</strong><br />双栏紧凑省纸排版，专攻 15 分名词解释大题，遮挡正文口述快背</div>
  </div>

  <!-- 第一篇 -->
  <h2 class="part-title">第一篇　全 6 章核心知识点与全部讲义留白问答（零删减主干）</h2>
  <p class="part-desc">本篇平等覆盖全部 6 章 16 份讲义（无内容删减），所有补充笔记均已完成错字、化学式与表述规范审校并融入教材级标准答案；标注 [已校对] 仅代表结合了你提供的课堂笔记补充信息。</p>
  ${part1Html}

  <!-- 第二篇 -->
  <h2 class="part-title">第二篇　全书高频易混辨析 &amp; 期中薄弱项专项突破</h2>

  <h3 class="sub-title">2.1 期中专项一：土壤胶体微粒双电层构造（纯黑白矢量线框图解）</h3>
  <div class="svg-wrap">${renderColloidDoubleLayerSvg()}</div>
  <table class="bw-table">
    <thead>
      <tr>
        <th style="width:19%">构造层级（由内向外）</th>
        <th style="width:14%">带电性质</th>
        <th style="width:27%">离子/物质特征</th>
        <th style="width:22%">与肥力/交换关系</th>
        <th>易错提醒</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>① 胶核</strong></td><td>微粒骨架</td><td>d &lt; 2 μm（黏粒至少一轴 &lt; 100 nm）</td><td>提供巨大比表面积与表面能</td><td>胶核本身不是全部胶粒</td></tr>
      <tr><td><strong>② 决定电位离子层</strong></td><td>常带负电(−)</td><td>同晶置换/表面解离/断键产生的电荷</td><td>决定胶体整体电位与带电符号</td><td>勿与外层补偿离子混淆</td></tr>
      <tr><td><strong>③ 非活性层（紧密层）</strong></td><td>正离子为主(+)</td><td>静电引力紧吸，不随水流自由移动</td><td>①+②+③合称<strong>胶粒</strong></td><td>紧密层离子不易直接交换</td></tr>
      <tr><td><strong>④ 扩散层</strong></td><td>反离子渐稀(+)</td><td>热运动与静电平衡，可自由交换移动</td><td><strong class="kw-u">阳离子交换</strong>主要发生在此层</td><td>越薄越易凝聚；Na⁺厚易分散</td></tr>
      <tr><td><strong>⑤ 本体溶液</strong></td><td>电中性</td><td>游离阴阳离子数量平衡</td><td>与扩散层动态交换平衡</td><td>②+(③+④)构成完整双电层</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">2.2 期中专项二：高岭石（1:1 型）vs 蒙脱石（2:1 型）8 维速背对照表</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:16%">对比维度</th><th style="width:42%">高岭石（1:1 型黏土矿物）</th><th style="width:42%">蒙脱石（2:1 型黏土矿物）</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>晶层结构</strong></td><td>1 层硅氧四面体片 + 1 层水铝八面体片</td><td>2 层硅氧四面体片夹 1 层水铝八面体片</td></tr>
      <tr><td><strong>层间联结力</strong></td><td><strong class="kw-u">氢键</strong>相联，晶层联结<strong>强</strong>、极稳固</td><td>氧-氧<strong class="kw-u">分子间力</strong>相联，联结<strong>弱</strong>、水分子易进入</td></tr>
      <tr><td><strong>晶格间距</strong></td><td>固定 <strong>0.72 nm</strong>（不膨胀）</td><td>可变 <strong>0.96 ~ 2.14 nm</strong>（吸水显著膨胀）</td></tr>
      <tr><td><strong>同晶置换</strong></td><td>没有或极少（以边角断键可变电荷为主）</td><td><strong>普遍且强烈</strong>（永久负电荷极多）</td></tr>
      <tr><td><strong>颗粒与比表面</strong></td><td>颗粒较粗，比表面积 <strong>5 ~ 20 m²/g</strong></td><td>颗粒极细，比表面积 <strong>600 ~ 800 m²/g</strong></td></tr>
      <tr><td><strong>CEC（交换量）</strong></td><td>低：<strong>5 ~ 15 cmol(+)/kg</strong>（保肥弱）</td><td>高：<strong>80 ~ 100 cmol(+)/kg</strong>（保肥强）</td></tr>
      <tr><td><strong>胀缩与耕性</strong></td><td>胀缩性<strong>弱</strong>，粘结/可塑性弱，较易耕作</td><td>胀缩性<strong>强</strong>，粘结/可塑性极强，不利耕作</td></tr>
      <tr><td><strong>我国典型分布</strong></td><td><strong class="kw-u">南方</strong>热带、亚热带（红壤、砖红壤等）</td><td><strong class="kw-u">北方</strong>温带（黑钙土、褐土、栗钙土、灰钙土）</td></tr>
    </tbody>
  </table>
  <div class="seq-box"><strong>速记口诀：</strong><strong class="kw-u">“高岭 1:1 在南方，氢键 0.72 不膨胀，代换少来 CEC 低，湿不粘来干不裂；蒙脱 2:1 在北方，间距可变 0.96–2.14，同晶置换强膨胀，比表 600–800 CEC 高。”</strong></div>

  <h3 class="sub-title">2.3 第五章 5 大物质迁移类型 &amp; 6 大主要成土过程规范对应表</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:16%">迁移类型</th><th style="width:20%">主导迁移物质</th><th style="width:28%">对应成土过程（规范名称）</th><th>方向与剖面特征</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>溶迁</strong></td><td>盐基离子及易溶盐</td><td><strong>盐渍化</strong>（上行） ／ <strong>淋溶-淀积过程</strong>（下行）</td><td>盐渍化随蒸发上行积盐；淋溶-淀积向下淋洗淀积</td></tr>
      <tr><td><strong>还原迁移</strong></td><td>Fe、Mn</td><td><strong>白浆化</strong></td><td>季节性淹水还原，Fe²⁺/Mn²⁺ 淋失留白色粉砂层</td></tr>
      <tr><td><strong>螯迁</strong></td><td>铁、铝等金属离子</td><td><strong>灰化</strong></td><td>富里酸等有机酸螯合金属离子下移，表层硅质漂白</td></tr>
      <tr><td><strong>悬迁</strong></td><td>细小黏粒</td><td><strong>淀积粘化</strong></td><td>黏粒机械悬浮随水下移并在心土层淀积成黏化层</td></tr>
      <tr><td><strong>生物迁移</strong></td><td>N、P、K 等养分</td><td><strong>有机质积累</strong></td><td>生物选择吸收并随残体归还表层形成腐殖质层</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">2.4 全书 8 大高频易混概念一屏对照表</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:18%">易混概念组</th><th style="width:41%">前者核心特征</th><th style="width:41%">后者核心特征</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>容重 (BD) vs 土粒密度 (PD)</strong></td><td>自然状态（含孔隙）干土重/总体积，常规 1.0–1.8 g/cm³；砂土(1.6) &gt; 黏土(1.0)，下层 &gt; 表层</td><td>不含孔隙固体颗粒重/纯颗粒体积，默认 2.65 g/cm³；<strong>BD 恒小于 PD</strong></td></tr>
      <tr><td><strong>毛管持水量 vs 田间持水量</strong></td><td>受浅层地下水补给形成的毛管上升水达到最多时的含水量</td><td>无地下水联系时靠毛管力保持的毛管悬着水最多时含水量（旱地有效水上限）；<strong>毛管持水量 &gt; 田间持水量</strong></td></tr>
      <tr><td><strong>活性酸 vs 潜性酸</strong></td><td>土壤溶液中游离 H⁺ 引起（强度指标，用 pH 表示），量少但直接影响根系</td><td>胶体吸附的 H⁺/Al³⁺ 引起（容量指标，cmol(+)/kg），占绝大部分；分<strong>交换性酸</strong>与<strong>水解性酸（更大）</strong></td></tr>
      <tr><td><strong>永久电荷 vs 可变电荷</strong></td><td>同晶置换产生（晶格形成即定），不受 pH/电解质影响，2:1 型矿物占优</td><td>表面羟基解离、断键、吸附离子产生，随 pH 升高负电荷增多，腐殖质/高岭石/铁铝氧化物占优</td></tr>
      <tr><td><strong>矿化过程 vs 腐殖化过程</strong></td><td>有机质彻底分解为 CO₂、H₂O、矿质养分与能量（供肥释放）</td><td>有机残体经微生物转化再合成复杂稳定的腐殖质（保肥培肥、积累有机碳）</td></tr>
      <tr><td><strong>砂土 vs 黏土肥力特征</strong></td><td>通透强、保水保肥差、热性土、宜耕期长、<strong>发小苗不发老苗</strong>（肥效快而不持久）</td><td>通透差、保水保肥强、冷性土、耕性差、<strong>发老苗不发小苗</strong>（肥效稳而持久）</td></tr>
      <tr><td><strong>发生分类 vs 系统分类</strong></td><td>1993《中国土壤分类系统》：地理发生学定性依据，<strong>7 级 12 土纲</strong></td><td>1999《中国土壤系统分类》：定量诊断层与诊断特征，<strong>6 级 14 土纲</strong>（难以直接参比）</td></tr>
      <tr><td><strong>土壤质量 vs 土壤健康</strong></td><td>偏重满足生产/环境/健康用途的<strong>功能能力</strong>（含固有静态属性）</td><td>强调活的生命系统群落活力、相互作用与面对胁迫的<strong>抗逆性和恢复力</strong>（不等同）</td></tr>
    </tbody>
  </table>

  <!-- 第三篇 -->
  <h2 class="part-title">第三篇　全书核心公式总表、高频精准数字与必背排序序列</h2>

  <h3 class="sub-title">3.1 全书 ${allFormulas.length} 个核心公式汇总（含讲义勘误提示）</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:5%;text-align:center">序</th><th style="width:9%">章节</th><th style="width:20%">公式名称</th><th style="width:30%">表达式</th><th>说明、单位与勘误提示</th></tr>
    </thead>
    <tbody>${formulaRowsHtml}</tbody>
  </table>

  <h3 class="sub-title">3.2 高频精准数字与阈值速记表（专攻判断 / 填空 / 选择）</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:22%">指标 / 阈值项目</th><th style="width:26%">精准数值</th><th style="width:22%">指标 / 阈值项目</th><th>精准数值</th></tr>
    </thead>
    <tbody>
      <tr><td>形成 1 cm 厚土壤所需时间</td><td><strong>约 300 年或更长</strong></td><td>土壤有机质平均含碳量 / 换算</td><td><strong>58%</strong> / SOM = SOC × <strong>1.724</strong></td></tr>
      <tr><td>理想土壤固/液/气三相体积比</td><td>固 50%（矿40+有10）/ 液20–30 / 气20–30</td><td>微生物分解最佳 C/N 临界比</td><td><strong>25 : 1</strong>（&gt;25 固氮，&lt;25 矿化）</td></tr>
      <tr><td>国际制黏粒 / 粉粒 / 砂粒界限</td><td>黏 &lt;0.002 / 粉 0.002–0.02 / 砂 0.02–2 mm</td><td>腐殖质占狭义/广义有机质比例</td><td><strong>85% ~ 90%</strong>（CEC 150–500）</td></tr>
      <tr><td>团粒结构直径 / 微团粒直径</td><td><strong>0.25 ~ 10 mm</strong> / &lt; 0.25 mm</td><td>磷在土壤中的移动距离</td><td>通常 <strong>≤ 6 mm</strong>（根系接触仅 1–3%）</td></tr>
      <tr><td>土粒密度默认 PD / 常规容重 BD</td><td><strong>2.65 g/cm³</strong> / 1.0–1.8 g/cm³</td><td>2:1 孔穴 / K⁺ / NH₄⁺ 半径</td><td><strong>0.140</strong> / 0.133 / 0.143 nm</td></tr>
      <tr><td>砂土 vs 黏土总孔隙度</td><td>砂土 30–40% / 黏土 45–60%</td><td>碱化土 / 碱土 ESP 阈值</td><td>碱化土 ≥ <strong>5%</strong> / 碱土 ≥ <strong>15%</strong></td></tr>
      <tr><td>凋萎含水量对应水吸力</td><td>约 <strong>1.5 MPa</strong>（有效水下限）</td><td>世界土壤日 / “土十条”年份</td><td><strong>12 月 5 日</strong> / <strong>2016 年</strong></td></tr>
      <tr><td>土壤胶体直径界限</td><td><strong>d &lt; 2 μm</strong>（至少一轴 &lt; 100 nm）</td><td>2014 公报总点位 / 耕地超标率</td><td><strong>16.1%</strong> / <strong>19.4%</strong>（Cd 7.0% 居首）</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">3.3 六大必背排序序列</h3>
  <div class="seq-box">
    <div><strong>① 阳离子凝聚胶体能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; NH₄⁺ &gt; K⁺ &gt; Na⁺</strong>（Ca²⁺ 促水稳性团聚，Na⁺ 促分散碱化）</div>
    <div><strong>② 阳离子交换吸附能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; H⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; K⁺、NH₄⁺ &gt; Na⁺</strong>（H⁺ 水化半径小、运动强、排在 Ca²⁺ 前）</div>
    <div><strong>③ 三大养分土壤移动性序：</strong><strong class="kw-u">NO₃⁻ &gt; K &gt; P</strong>（磷移动性极差，宜集中条施/穴施于根系附近）</div>
    <div><strong>④ 2:1 黏土矿物晶格固定钾能力序：</strong><strong class="kw-u">蛭石 &gt; 拜来石 &gt; 伊利石 &gt; 蒙脱石</strong></div>
    <div><strong>⑤ 东部湿润区纬度地带性（北→南，热量驱动）：</strong>棕色针叶林土 → 暗棕壤 → 棕壤 → 黄棕壤 → 红壤/黄壤 → 赤红壤 → 砖红壤</div>
    <div><strong>⑥ 北方温带经度地带性（东→西，湿度驱动）：</strong>暗棕壤 → 黑土 → 黑钙土 → 栗钙土 → 灰钙土 → 灰漠土 → 灰棕漠土</div>
  </div>

  <!-- 第四篇 -->
  <h2 class="part-title">第四篇　全书核心名词解释速背库（${conceptCards.length} 条，专攻 15 分名解大题）</h2>
  <p class="part-desc">使用建议：用白纸遮住正文，仅看加粗名词口述定义并核对下划线采分关键词；全部过一遍即可稳抓名词解释得分。</p>
  <div class="concept-grid">${part4Html}</div>

  <div class="doc-end">——— 《基础土壤学》2026 全量知识点背诵手册结束 · 祝考试顺利 ———</div>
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
  const chapters = [1, 2, 3, 4, 5, 6].map(loadChapter);
  fs.mkdirSync(exportDir, { recursive: true });

  const totalKps = chapters.reduce(
    (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.points.length, 0),
    0,
  );
  const totalBlanks = chapters.reduce((sum, c) => sum + c.blanks.length, 0);
  if (totalKps !== 107 || totalBlanks !== 70) {
    throw new Error(`全量统计异常：预期 107 知识点 / 70 留白，实际 ${totalKps} / ${totalBlanks}`);
  }

  const html = buildHtml(chapters);

  // 严格质量门禁校验
  const rawStars = (html.match(/\*\*/g) || []).length;
  const brandHits = (html.match(/claude|anthropic/gi) || []).length;
  const draftBadHits = html.match(/\bCao\b|SOCx1|有固液气|对应\s*[1-5](?!\d)|健康行为|课堂原版|原版重点|老师课堂原话/g) || [];
  if (rawStars > 0) throw new Error(`检测到未解析的 ** 标记: ${rawStars} 处`);
  if (brandHits > 0) throw new Error(`检测到品牌残留词: ${brandHits} 处`);
  if (draftBadHits.length > 0) {
    throw new Error(`检测到未校对草稿字样: ${JSON.stringify(draftBadHits.slice(0, 10))}`);
  }

  const tmpHtml = path.join(exportDir, '_tmp_notes_bw.html');
  const outPdf = path.join(exportDir, '2026基础土壤学_知识点背诵手册_黑白打印版.pdf');

  fs.writeFileSync(tmpHtml, html, 'utf8');
  try {
    renderPdf(browserExe, tmpHtml, outPdf);
    const size = fs.statSync(outPdf).size;
    const raw = fs.readFileSync(outPdf).toString('latin1');
    const counts = [...raw.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
    const pages = counts.length > 0 ? Math.max(...counts) : 0;
    console.log(`已生成: ${outPdf}`);
    console.log(`大小: ${(size / 1024).toFixed(1)} KB | 真实页数: ${pages} 页`);
    console.log(`核验通过: 知识点=${totalKps} | 留白=${totalBlanks} | **残留=0 | BrandHits=0 | 草稿残留=0`);
  } finally {
    if (!process.argv.includes('--keep-html') && fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

main();
