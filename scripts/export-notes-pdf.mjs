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
    .replace(/\n/g, '<br />');
}

function shortPdfLabel(pdfName) {
  const base = String(pdfName ?? '').replace(/\.pdf$/i, '');
  // 简化前缀，如 "14-第五章-土壤形成发育与分类1-20261116" -> "第五章-土壤形成发育与分类1"
  return base
    .replace(/^\d+-/, '')
    .replace(/-\d{8}$/, '')
    .replace(/^\d{8}-/, '')
    .trim();
}

function renderCheckBox(cls = '') {
  return `<span class="chk${cls ? ` ${cls}` : ''}" aria-hidden="true"></span>`;
}

/**
 * 生成纯黑白高对比矢量线框 SVG：土壤胶体微粒双电层构造示意图
 */
function renderColloidDoubleLayerSvg() {
  return `
  <svg viewBox="0 0 640 232" class="bw-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="土壤胶体微粒双电层构造黑白示意图">
    <defs>
      <pattern id="coreHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#777" stroke-width="0.9" />
      </pattern>
    </defs>

    <!-- 外框：本体溶液 -->
    <rect x="6" y="6" width="628" height="220" rx="4" fill="#fff" stroke="#000" stroke-width="1.2" />
    <text x="16" y="24" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="10" font-weight="700" fill="#000">⑤ 本体溶液（电中性，游离阴/阳离子随机分布）</text>

    <!-- 左侧同心层圆 -->
    <g transform="translate(152, 122)">
      <!-- ④ 扩散层 -->
      <circle r="88" fill="#fff" stroke="#000" stroke-width="1.1" stroke-dasharray="5,3" />
      <!-- ③ 非活性层（紧密层） -->
      <circle r="63" fill="#f5f5f5" stroke="#000" stroke-width="1.3" />
      <!-- ② 决定电位离子层 -->
      <circle r="44" fill="#fff" stroke="#000" stroke-width="1.5" />
      <!-- ① 胶核 -->
      <circle r="30" fill="url(#coreHatch)" stroke="#000" stroke-width="1.8" />
      <rect x="-24" y="-12" width="48" height="24" rx="2" fill="#fff" stroke="#000" stroke-width="0.6" />
      <text x="0" y="-1" text-anchor="middle" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="9" font-weight="700" fill="#000">① 胶核</text>
      <text x="0" y="9" text-anchor="middle" font-family="SimSun, serif" font-size="7.2" fill="#000">d &lt; 2 μm</text>

      <!-- ② 负电荷符号（决定电位离子层） -->
      ${[0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 37;
          const y = Math.sin(rad) * 37;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#fff" stroke="#000" stroke-width="1" /><text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="#000">−</text>`;
        })
        .join('')}

      <!-- ③ 正电荷符号（非活性层） -->
      ${[20, 80, 140, 200, 260, 320]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 53.5;
          const y = Math.sin(rad) * 53.5;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" fill="#000" /><text x="${x.toFixed(1)}" y="${(y + 3.1).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.5" font-weight="700" fill="#fff">+</text>`;
        })
        .join('')}

      <!-- ④ 正/负电荷符号（扩散层，以正电荷为主） -->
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
          const x = Math.cos(rad) * 75.5;
          const y = Math.sin(rad) * 75.5;
          return t === '+'
            ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" fill="#fff" stroke="#000" stroke-width="1.2" /><text x="${x.toFixed(1)}" y="${(y + 3.1).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.5" font-weight="700" fill="#000">+</text>`
            : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="#fff" stroke="#666" stroke-width="0.9" stroke-dasharray="2,1" /><text x="${x.toFixed(1)}" y="${(y + 2.8).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="#333">−</text>`;
        })
        .join('')}
    </g>

    <!-- 指向线与右侧结构标注 -->
    <g stroke="#000" stroke-width="0.9" fill="none">
      <!-- ① 胶核 -->
      <polyline points="175,112 260,52 282,52" />
      <!-- ② 决定电位离子层 -->
      <polyline points="190,104 260,82 282,82" />
      <!-- ③ 非活性层 -->
      <polyline points="205,120 260,118 282,118" />
      <!-- ④ 扩散层 -->
      <polyline points="234,148 260,158 282,158" />
      <!-- ⑤ 本体溶液 -->
      <polyline points="248,186 260,194 282,194" />
      <!-- 双电层括号 ③+④ -->
      <path d="M 556,104 L 564,104 L 564,174 L 556,174" stroke-width="1.2" />
      <!-- 胶粒括号 ①+②+③ -->
      <path d="M 594,40 L 602,40 L 602,135 L 594,135" stroke-width="1.1" stroke-dasharray="3,2" />
    </g>

    <g font-family="SimSun, NSimSun, serif" fill="#000">
      <text x="288" y="55" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">① 胶核：</tspan>固体微粒本体（矿质/腐殖质），本身构成骨架</text>
      <text x="288" y="85" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">② 决定电位离子层：</tspan>表面永久/可变电荷（常为负离子−）</text>
      <text x="288" y="114" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">③ 非活性层（紧密层）：</tspan>静电紧吸反离子(+)，相对固定</text>
      <text x="288" y="128" font-size="8.2" fill="#333">与胶核、决定电位离子层合称“胶粒”（不随水自由分散）</text>
      <text x="288" y="155" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">④ 扩散层：</tspan>反离子渐稀、可自由<tspan font-weight="700" text-decoration="underline">离子交换</tspan>，厚度决定凝聚/分散</text>
      <text x="288" y="169" font-size="8.2" fill="#333">（注：扩散层越薄越易凝聚；Ca²⁺压缩强，Na⁺水化膜厚易分散）</text>
      <text x="288" y="198" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">⑤ 本体溶液：</tspan>电中性自由溶液，离子总正负电荷相等</text>

      <!-- 右侧分组竖标签 -->
      <text x="574" y="140" font-family="SimHei, sans-serif" font-size="8.5" font-weight="700" text-anchor="middle" transform="rotate(90 574 140)">补偿离子层(③+④)</text>
      <text x="613" y="88" font-family="SimHei, sans-serif" font-size="8.5" font-weight="700" text-anchor="middle" transform="rotate(90 613 88)">胶粒(①+②+③)</text>
    </g>

    <text x="16" y="216" font-family="SimSun, serif" font-size="8" fill="#333">记忆口诀：内“核”→二“定”（负电）→三“紧/非活”（紧吸）→四“扩”（交换主导）→五“液”（中性）；双电层 = ② + (③+④)</text>
  </svg>`;
}

function buildCss() {
  return `
  @page {
    size: A4 portrait;
    margin: 10mm 11mm 12mm 11mm;
    @bottom-center {
      content: "《基础土壤学》2026 知识点背诵手册（黑白打印版） · 第 " counter(page) " 页 / 共 " counter(pages) " 页";
      font-family: "SimSun", "NSimSun", "Songti SC", serif;
      font-size: 7.8pt;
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
    font-size: 8.2pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .chk {
    display: inline-block;
    width: 6.8pt;
    height: 6.8pt;
    border: 0.85pt solid #000;
    margin-right: 3.5px;
    vertical-align: -0.7pt;
    background: #fff;
    flex-shrink: 0;
  }

  .chk.lg {
    width: 8pt;
    height: 8pt;
    border-width: 1pt;
    vertical-align: -1pt;
  }

  .kw-u {
    font-weight: 700;
    color: #000;
    text-decoration: underline;
    text-decoration-thickness: 0.8pt;
    text-underline-offset: 1.6px;
  }

  /* 卷首标题与打卡栏 */
  .cover-banner {
    border: 1.6pt solid #000;
    padding: 9px 12px 8px;
    margin-bottom: 7px;
    text-align: center;
  }

  .cover-kicker {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.2pt;
    letter-spacing: 2px;
    color: #222;
    margin-bottom: 2px;
  }

  .cover-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 17.5pt;
    font-weight: 700;
    letter-spacing: 1.4px;
    margin: 0 0 3px;
  }

  .cover-sub {
    font-size: 8.2pt;
    color: #222;
    margin-bottom: 5px;
  }

  .exam-strip {
    border-top: 0.8pt solid #000;
    border-bottom: 0.8pt solid #000;
    padding: 4px 5px;
    font-size: 7.9pt;
    margin-bottom: 5px;
    text-align: left;
    line-height: 1.45;
  }

  .round-checks {
    display: flex;
    justify-content: center;
    gap: 18px;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.2pt;
    font-weight: 700;
    margin-top: 3px;
  }

  .toc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 7px;
    margin-bottom: 8px;
  }

  .toc-box {
    border: 0.7pt solid #444;
    padding: 3.5px 7px;
    font-size: 7.6pt;
    line-height: 1.38;
  }

  .toc-box strong {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8pt;
  }

  /* 篇章大标题 */
  .part-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 11.2pt;
    font-weight: 700;
    margin: 9px 0 4px;
    padding: 3px 7px;
    background: #f0f0f0;
    border-top: 1.4pt solid #000;
    border-bottom: 1pt solid #000;
    border-left: 3.5pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .part-desc {
    font-size: 7.5pt;
    color: #333;
    margin: 0 0 5px 2px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .sub-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.2pt;
    font-weight: 700;
    margin: 7px 0 3px;
    padding-bottom: 1.5px;
    border-bottom: 0.9pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .chapter-header {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.8pt;
    font-weight: 700;
    margin: 8px 0 3px;
    padding: 2.5px 6px;
    border-left: 2.8pt solid #000;
    border-bottom: 0.9pt solid #000;
    background: #f4f4f4;
    break-after: avoid;
    page-break-after: avoid;
  }

  .chapter-meta {
    font-family: "SimSun", serif;
    font-size: 7.3pt;
    font-weight: 400;
    color: #333;
    margin-left: 5px;
  }

  .focus-box {
    border: 0.6pt dashed #444;
    padding: 2.5px 6px;
    margin: 2px 0 4px;
    font-size: 7.5pt;
    line-height: 1.38;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .sec-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.6pt;
    font-weight: 700;
    margin: 5px 0 2px;
    color: #000;
    border-bottom: 0.5pt solid #666;
    padding-bottom: 0.5px;
    break-after: avoid;
    page-break-after: avoid;
  }

  /* 第一篇：29 条课堂原版重点双栏网格 */
  .notes-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4.5px 7px;
  }

  .note-card {
    border: 0.65pt solid #666;
    border-left: 2.2pt solid #000;
    padding: 3.5px 6px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .note-card.span-2 {
    grid-column: 1 / -1;
  }

  .note-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 4px;
    font-size: 7.6pt;
    margin-bottom: 1.5px;
  }

  .note-idx {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 8pt;
    line-height: 1.3;
  }

  .note-src {
    font-size: 6.8pt;
    color: #444;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .note-raw {
    font-size: 8pt;
    font-weight: 700;
    line-height: 1.4;
    padding: 1.5px 4px;
    background: #f5f5f5;
    border: 0.45pt solid #bbb;
    margin: 1.5px 0;
  }

  .note-kw-row {
    font-size: 7.2pt;
    margin-top: 1.5px;
    line-height: 1.35;
  }

  .kw-tag {
    display: inline-block;
    border: 0.5pt solid #222;
    padding: 0 2.5px;
    margin: 0 2.5px 1px 0;
    font-size: 6.9pt;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    line-height: 1.32;
  }

  .note-tip {
    font-size: 7.1pt;
    color: #222;
    margin-top: 1px;
    line-height: 1.32;
  }

  /* 黑白表格（紧凑清晰） */
  table.bw-table {
    width: 100%;
    border-collapse: collapse;
    margin: 2.5px 0 4.5px;
    font-size: 7.5pt;
    line-height: 1.35;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  table.bw-table th,
  table.bw-table td {
    border: 0.65pt solid #333;
    padding: 2px 4px;
    text-align: left;
    vertical-align: top;
  }

  table.bw-table th {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    background: #f0f0f0;
    color: #000;
  }

  .table-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 7.7pt;
    font-weight: 700;
    margin: 2.5px 0 1px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .table-note {
    font-size: 7pt;
    color: #333;
    margin: -3px 0 4px;
  }

  /* SVG 容器 */
  .svg-wrap {
    border: 0.7pt solid #555;
    padding: 3px;
    margin: 3px 0 4px;
    background: #fff;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .bw-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  /* 知识点条目 */
  .kp-item {
    margin: 0 0 3px;
    padding: 2px 0 2.5px;
    border-bottom: 0.45pt dotted #aaa;
  }

  .kp-title-row {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.3pt;
    font-weight: 700;
    margin-bottom: 0.5px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .kp-ref-badge {
    display: inline-block;
    border: 0.6pt solid #000;
    padding: 0 2.5px;
    font-size: 6.7pt;
    font-weight: 700;
    margin-left: 3.5px;
    background: #f2f2f2;
    vertical-align: middle;
  }

  .kp-src {
    font-family: "SimSun", serif;
    font-size: 6.9pt;
    font-weight: 400;
    color: #444;
    margin-left: 4px;
  }

  .kp-summary {
    font-size: 7.9pt;
    text-align: justify;
    margin: 0;
  }

  .kp-bullets {
    margin: 1px 0 1px 14px;
    padding: 0;
    font-size: 7.75pt;
    line-height: 1.38;
  }

  .kp-bullets li {
    margin: 0;
  }

  /* 第三篇正文公式去重单行条 */
  .formula-inline {
    font-size: 7.5pt;
    margin: 1.5px 0 1px;
    padding: 1.5px 5px;
    border-left: 2pt solid #000;
    background: #f6f6f6;
    line-height: 1.35;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .formula-inline .expr {
    font-family: "Cambria Math", "Segoe UI Symbol", "SimSun", monospace;
    font-weight: 700;
  }

  /* 必背口诀/序列盒 */
  .seq-box {
    border: 0.8pt solid #000;
    padding: 4px 7px;
    margin: 4px 0;
    font-size: 7.7pt;
    line-height: 1.44;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* 第四篇：名词解释双列省纸排版 */
  .concept-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 7px;
  }

  .concept-card {
    border: 0.6pt solid #555;
    border-left: 2pt solid #000;
    padding: 3px 5.5px;
    font-size: 7.5pt;
    line-height: 1.38;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .concept-term {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 7.95pt;
    margin-bottom: 1px;
    display: flex;
    justify-content: space-between;
    gap: 4px;
  }

  .concept-ref {
    font-family: "SimSun", serif;
    font-weight: 400;
    font-size: 6.8pt;
    color: #444;
    white-space: nowrap;
  }

  .doc-end {
    text-align: center;
    font-size: 7.8pt;
    color: #333;
    border-top: 0.8pt solid #000;
    margin-top: 8px;
    padding-top: 4px;
    letter-spacing: 1.5px;
  }
  `;
}

function renderTable(table) {
  if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
  const ths = table.headers.map((h) => `<th>${renderRichText(h)}</th>`).join('');
  const trs = table.rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${renderRichText(cell)}</td>`).join('')}</tr>`,
    )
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
  return `<div class="formula-inline">▸ <strong>公式【${escapeHtml(formula.name)}】：</strong><span class="expr">${escapeHtml(formula.expression)}</span>（详见第二篇 2.4 总表）</div>`;
}

function buildHtml(chapters) {
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));

  // 汇总并校验 29 条课堂原版重点
  const allBlanks = chapters.flatMap((c) => c.blanks);
  const userNotes = allBlanks
    .filter((b) => b.isUserClassNote === true)
    .sort((a, b) => (a.classNoteIndex ?? 999) - (b.classNoteIndex ?? 999));

  const indices = userNotes.map((b) => b.classNoteIndex);
  const expectedIndices = Array.from({ length: 29 }, (_, i) => i + 1);
  const indicesOk =
    indices.length === 29 &&
    expectedIndices.every((v, i) => indices[i] === v);
  if (!indicesOk) {
    throw new Error(`课堂原版重点校验失败: 得到 ${indices.length} 条, 编号=[${indices.join(',')}]`);
  }

  // 构建 blankId -> classNoteIndex 映射（用于大纲交叉引用）
  const blankIdToNoteIdx = new Map();
  for (const n of userNotes) {
    blankIdToNoteIdx.set(n.id, n.classNoteIndex);
  }

  const totalKps = chapters.reduce(
    (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.points.length, 0),
    0,
  );
  if (totalKps !== 107) {
    console.warn(`提示：当前知识点总数为 ${totalKps}（预期 107）。`);
  }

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

  // 第一篇：29 条课堂原版重点（双栏紧凑排版，超长条目通栏）
  const part1Html = userNotes
    .map((n) => {
      const ch = chapterMap.get(n.chapterId);
      const chLabel = ch ? `第${ch.number}章` : n.chapterId;
      const kwHtml = (n.keywords ?? [])
        .map((kw) => `<span class="kw-tag">${escapeHtml(kw)}</span>`)
        .join('');
      const isWide = (n.teacherNote || '').length > 85 || n.classNoteIndex === 28;
      const shortHeading = (() => {
        const raw = n.teacherNote || '';
        const colonIdx = raw.search(/[：:]/);
        if (colonIdx > 0 && colonIdx <= 22) {
          return raw.slice(0, colonIdx).trim();
        }
        return n.prompt
          .replace(/^(补全|解答|填写|请补充|请补全|请回答|请解答|请展开补全|归纳|整理)/, '')
          .replace(/（[^）]{12,}）/g, '')
          .trim()
          .slice(0, isWide ? 60 : 38);
      })();
      return `
      <div class="note-card${isWide ? ' span-2' : ''}">
        <div class="note-head">
          <div class="note-idx">${renderCheckBox()}★ #${n.classNoteIndex}　${escapeHtml(shortHeading)}</div>
          <div class="note-src">${chLabel} P${n.sourcePage}</div>
        </div>
        <div class="note-raw">${escapeHtml(n.teacherNote || '')}</div>
        ${kwHtml ? `<div class="note-kw-row"><strong>采分词：</strong>${kwHtml}</div>` : ''}
        ${n.examTip ? `<div class="note-tip"><strong>提示：</strong>${renderRichText(n.examTip)}</div>` : ''}
      </div>`;
    })
    .join('');

  // 第二篇：公式总表
  const formulaRowsHtml = allFormulas
    .map(
      (item, i) => `
      <tr>
        <td style="text-align:center;width:6%">${i + 1}</td>
        <td style="width:12%">第${item.chapterNum}章</td>
        <td style="width:20%"><strong>${escapeHtml(item.formula.name)}</strong></td>
        <td style="width:29%;font-family:'Cambria Math','Segoe UI Symbol',monospace;font-weight:700">${escapeHtml(item.formula.expression)}</td>
        <td>${renderRichText(item.formula.meaning)}${item.formula.typicalValues ? `（${renderRichText(item.formula.typicalValues)}）` : ''}</td>
      </tr>`,
    )
    .join('');

  // 第三篇：全 6 章核心知识点精简背诵大纲 + 其余讲义留白查漏
  const part3Html = chapters
    .map((ch) => {
      const chKpCount = ch.sections.reduce((s, sec) => s + sec.points.length, 0);
      const focusHtml = (ch.examFocus ?? [])
        .map((f, idx) => `${idx + 1}. ${escapeHtml(f)}`)
        .join('　');

      const sectionsHtml = ch.sections
        .map((sec) => {
          const ptsHtml = sec.points
            .map((kp) => {
              const noteIdx = kp.blankId ? blankIdToNoteIdx.get(kp.blankId) : undefined;
              const refBadge = noteIdx
                ? `<span class="kp-ref-badge">★ 课堂重点 #${noteIdx}</span>`
                : kp.isBlankRelated
                  ? `<span class="kp-ref-badge">留白重点</span>`
                  : '';
              const bulletsHtml =
                kp.bullets && kp.bullets.length > 0
                  ? `<ul class="kp-bullets">${kp.bullets.map((b) => `<li>${renderRichText(b)}</li>`).join('')}</ul>`
                  : '';
              return `
              <div class="kp-item">
                <div class="kp-title-row">${renderCheckBox()}${escapeHtml(kp.title)}${refBadge}<span class="kp-src">[${escapeHtml(shortPdfLabel(kp.sourcePdf))} P${kp.sourcePage}]</span></div>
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

      return `
        <div class="chapter-header">${renderCheckBox('lg')}第${ch.number}章：${escapeHtml(ch.title)}<span class="chapter-meta">（共 ${ch.sourcePdfs.length} 份讲义 · ${chKpCount} 个知识点 · 含 ${ch.blanks.length} 处留白）</span></div>
        ${focusHtml ? `<div class="focus-box"><strong>本章要点：</strong>${focusHtml}</div>` : ''}
        ${sectionsHtml}
      `;
    })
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
  <title>2026 基础土壤学知识点背诵手册（黑白打印专版）</title>
  <style>${buildCss()}</style>
</head>
<body>
  <!-- 卷首考情与打卡栏 -->
  <section class="cover-banner">
    <div class="cover-kicker">2026—2027 学年第一学期 · 黑白双面打印专版</div>
    <h1 class="cover-title">《基础土壤学》期末知识点背诵手册</h1>
    <div class="cover-sub">覆盖全部 16 份讲义 PDF · 29 条课堂原版重点 · 期中薄弱急救 · 107 个核心知识点 · ${conceptCards.length} 条核心名解（加粗下划线为采分词）</div>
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
    <div class="toc-box"><strong>第一篇｜★ 课堂原版重点 29 条必背清单</strong><br />逐字保留老师课堂笔记（#1→#29），配采分关键词与避坑提示</div>
    <div class="toc-box"><strong>第二篇｜★ 期中薄弱急救 + 高频总表</strong><br />胶体双电层 SVG 图、高岭石/蒙脱石对比、迁移表、公式与序列</div>
    <div class="toc-box"><strong>第三篇｜全 6 章核心知识点背诵大纲</strong><br />全部 107 个知识点 + 36 张对比表 + 公式引用 + 留白标牌去重精编</div>
    <div class="toc-box"><strong>第四篇｜核心名词解释速背库（${conceptCards.length} 条）</strong><br />双栏省纸排版，专攻 15 分名词解释大题，遮挡定义快背</div>
  </div>

  <!-- 第一篇 -->
  <h2 class="part-title">第一篇　★ 课堂原版重点 29 条必背清单（#1 → #29）</h2>
  <p class="part-desc">说明：本篇严格按个人课堂重点记录编号逐字收录（双栏省纸排版，浅灰框为原话核心答案；背诵时可用纸张遮盖灰框、看标题与采分词口述复原，完成后勾选 □）。</p>
  <div class="notes-grid">${part1Html}</div>

  <!-- 第二篇 -->
  <h2 class="part-title">第二篇　★ 期中小测薄弱项急救 + 全书高频必背总表</h2>

  <h3 class="sub-title">2.1 急救一：土壤胶体微粒双电层构造（期中薄弱点 · 纯黑白矢量图解）</h3>
  <div class="svg-wrap">${renderColloidDoubleLayerSvg()}</div>
  <table class="bw-table">
    <thead>
      <tr>
        <th style="width:19%">构造层级（由内向外）</th>
        <th style="width:14%">带电性质</th>
        <th style="width:27%">离子/物质特征</th>
        <th style="width:22%">与肥力/交换关系</th>
        <th>期中易错提醒</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>① 胶核</strong></td><td>微粒骨架</td><td>d &lt; 2 μm（黏粒至少一轴 &lt; 100 nm）</td><td>提供巨大比表面积与表面能</td><td>胶核本身不是全部胶粒</td></tr>
      <tr><td><strong>② 决定电位离子层</strong></td><td>常带负电(−)</td><td>同晶置换/表面解离/断键产生的电荷</td><td>决定胶体整体电位与带电符号</td><td>不要和外层补偿离子混为一谈</td></tr>
      <tr><td><strong>③ 非活性层（紧密层）</strong></td><td>正离子为主(+)</td><td>静电引力紧吸，不随水流自由移动</td><td>①+②+③合称<strong>胶粒</strong></td><td>紧密层离子一般不易直接交换</td></tr>
      <tr><td><strong>④ 扩散层</strong></td><td>反离子渐稀(+)</td><td>热运动与静电平衡，可自由交换移动</td><td><strong class="kw-u">阳离子交换</strong>主要发生在此层</td><td>厚度薄→易凝聚；Na⁺厚→易分散</td></tr>
      <tr><td><strong>⑤ 本体溶液</strong></td><td>电中性</td><td>游离阴阳离子数量平衡，浓度随远近渐匀</td><td>与扩散层动态交换平衡</td><td>②+(③+④)才构成完整双电层</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">2.2 急救二：高岭石（1:1 型）vs 蒙脱石（2:1 型）8 维速背对照表（期中薄弱点）</h3>
  <table class="bw-table">
    <thead>
      <tr>
        <th style="width:15%">对比维度</th>
        <th style="width:42.5%">高岭石（1:1 型黏土矿物）</th>
        <th style="width:42.5%">蒙脱石（2:1 型黏土矿物）</th>
      </tr>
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

  <h3 class="sub-title">2.3 急救三：第五章 5 大物质迁移类型 &amp; 6 大成土过程一一对应表（课堂重点 #27 / #28）</h3>
  <table class="bw-table">
    <thead>
      <tr>
        <th style="width:18%">编号与迁移类型</th>
        <th style="width:22%">典型迁移物质</th>
        <th style="width:32%">对应成土过程（没提到就是没有）</th>
        <th>方向 / 关键特征</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>1. 溶迁</strong></td><td>盐基离子（及易溶盐）</td><td><strong>盐渍化</strong>（1 上行） ／ <strong>淋溶-淀积过程</strong>（1 下行）</td><td>盐渍化向上积聚；淋溶-淀积向下淋洗淀积</td></tr>
      <tr><td><strong>2. 还原迁移</strong></td><td>Fe、Mn</td><td><strong>白浆化</strong>（对应 2）</td><td>季节性淹水还原，Fe²⁺/Mn²⁺ 淋失形成白浆层</td></tr>
      <tr><td><strong>3. 螯迁</strong></td><td>金属离子（铁/铝）</td><td><strong>灰化</strong>（对应 3）</td><td>有机酸螯合铁铝下移，表层硅质残留成灰化层</td></tr>
      <tr><td><strong>4. 悬迁</strong></td><td>粘粒</td><td><strong>淀积粘化</strong>（对应 4）</td><td>机械淋移悬液中细小粘粒，在心土层聚积成粘化层</td></tr>
      <tr><td><strong>5. 生物迁移</strong></td><td>积累养分（N、P、K 等）</td><td><strong>有机质积累</strong>（对应 5）</td><td>植物吸收富集并随残体归还表层，促腐殖质形成</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">2.4 全书核心公式总览（含讲义勘误提示）与必背排序序列</h3>
  <table class="bw-table">
    <thead>
      <tr><th style="width:6%;text-align:center">序</th><th style="width:12%">章节</th><th style="width:20%">公式名称</th><th style="width:29%">表达式</th><th>说明与勘误提示</th></tr>
    </thead>
    <tbody>${formulaRowsHtml}</tbody>
  </table>
  <div class="seq-box">
    <div><strong>① 阳离子凝聚胶体能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; NH₄⁺ &gt; K⁺ &gt; Na⁺</strong>（Ca²⁺ 促水稳性团聚，Na⁺ 促分散碱化）</div>
    <div><strong>② 阳离子交换吸附能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; H⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; K⁺、NH₄⁺ &gt; Na⁺</strong>（H⁺ 水化半径小、运动强、排在 Ca²⁺ 前）</div>
    <div><strong>③ 三大养分土壤移动性序：</strong><strong class="kw-u">NO₃⁻ &gt; K &gt; P</strong>（磷移动性极差常 ≤ 6 mm，应集中条施/穴施近根）</div>
    <div><strong>④ 东部湿润区纬度地带性（北→南，热量驱动）：</strong>棕色针叶林土 → 暗棕壤 → 棕壤 → 黄棕壤 → 红壤/黄壤 → 赤红壤 → 砖红壤</div>
    <div><strong>⑤ 北方温带经度地带性（东→西，湿度驱动）：</strong>暗棕壤 → 黑土 → 黑钙土 → 栗钙土 → 灰钙土 → 灰漠土 → 灰棕漠土</div>
    <div><strong>⑥ 土壤质地（国际制黏粒 &lt; 0.002 mm 速判）：</strong>&lt;15% 砂土/壤土 ｜ 15–25% 黏壤土 ｜ 25–45% 黏土 ｜ 45–65% 黏土 ｜ &gt;65% 重黏土</div>
  </div>

  <!-- 第三篇 -->
  <h2 class="part-title">第三篇　全 6 章讲义核心知识点精简背诵大纲（${totalKps} 个知识点）</h2>
  <p class="part-desc">覆盖 2026 年全部 16 份讲义 PDF。每条知识点前均设 □ 背诵打卡框，带下划线处为高频采分术语；标有 [★ 课堂重点 #N] 的条目对应第一篇老师原版笔记。</p>
  ${part3Html}

  <!-- 第四篇 -->
  <h2 class="part-title">第四篇　核心名词解释速背库（${conceptCards.length} 条，专攻 15 分名解大题）</h2>
  <p class="part-desc">使用建议：折叠或遮住左侧/下方正文，仅看加粗名词口述定义并核对下划线采分关键词；全部过一遍即基本覆盖名词解释考点。</p>
  <div class="concept-grid">
    ${part4Html}
  </div>

  <div class="doc-end">——— 《基础土壤学》2026 期末知识点背诵手册结束 · 祝考试顺利 ———</div>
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

  const html = buildHtml(chapters);
  const tmpHtml = path.join(exportDir, '_tmp_notes_bw.html');
  const outPdf = path.join(exportDir, '2026基础土壤学_知识点背诵手册_黑白打印版.pdf');

  fs.writeFileSync(tmpHtml, html, 'utf8');
  try {
    renderPdf(browserExe, tmpHtml, outPdf);
    const size = fs.statSync(outPdf).size;
    // 统计真实 PDF 页数（取 /Count 最大值）
    const raw = fs.readFileSync(outPdf).toString('latin1');
    const counts = [...raw.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
    const pages = counts.length > 0 ? Math.max(...counts) : 0;
    console.log(`已生成: ${outPdf}`);
    console.log(`大小: ${(size / 1024).toFixed(1)} KB | 真实页数: ${pages} 页`);
    const brandHits = (html.match(/claude|anthropic/gi) || []).length;
    console.log(`BrandHits: ${brandHits}`);
  } finally {
    if (!process.argv.includes('--keep-html') && fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

main();
