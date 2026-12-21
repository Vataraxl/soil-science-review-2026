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
  if (!data || !Array.isArray(data.sections) || !Array.isArray(data.blanks)) {
    throw new Error(`加载 ch${num}.ts 失败：章节结构不完整。`);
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
 * 将 **关键术语** 渲染为黑白高对比「加粗 + 下划线」，并将 `表达式` 渲染为等宽强调
 */
function renderRichText(text) {
  if (!text) return '';
  return escapeHtml(text)
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong class="kw-u">$1</strong>')
    .replace(/`([^`]+)`/g, '<span class="mono-inline">$1</span>')
    .replace(/\n/g, '<br />');
}

function chk(large = false) {
  return `<span class="chk${large ? ' lg' : ''}" aria-hidden="true"></span>`;
}

/**
 * 纯黑白高对比矢量线框 SVG：土壤胶体微粒双电层构造示意图
 */
function renderColloidDoubleLayerSvg() {
  return `
  <svg viewBox="0 0 650 226" class="bw-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="土壤胶体微粒双电层构造黑白示意图">
    <defs>
      <pattern id="coreHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#777" stroke-width="0.9" />
      </pattern>
    </defs>

    <rect x="4" y="4" width="642" height="218" rx="4" fill="#fff" stroke="#000" stroke-width="1.15" />
    <text x="14" y="21" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="9.6" font-weight="700" fill="#000">⑤ 本体溶液（电中性，游离阴/阳离子随机分布）</text>

    <g transform="translate(148, 118)">
      <circle r="84" fill="#fff" stroke="#000" stroke-width="1.1" stroke-dasharray="5,3" />
      <circle r="60" fill="#f4f4f4" stroke="#000" stroke-width="1.3" />
      <circle r="41" fill="#fff" stroke="#000" stroke-width="1.5" />
      <circle r="27" fill="url(#coreHatch)" stroke="#000" stroke-width="1.8" />
      <rect x="-23" y="-11" width="46" height="22" rx="2" fill="#fff" stroke="#000" stroke-width="0.65" />
      <text x="0" y="-1" text-anchor="middle" font-family="SimHei, Microsoft YaHei, sans-serif" font-size="8.6" font-weight="700" fill="#000">① 胶核</text>
      <text x="0" y="9" text-anchor="middle" font-family="SimSun, serif" font-size="7" fill="#000">d &lt; 2 μm</text>

      ${[0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 34;
          const y = Math.sin(rad) * 34;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="#fff" stroke="#000" stroke-width="1" /><text x="${x.toFixed(1)}" y="${(y + 2.8).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.6" font-weight="700" fill="#000">−</text>`;
        })
        .join('')}

      ${[20, 80, 140, 200, 260, 320]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x = Math.cos(rad) * 50.5;
          const y = Math.sin(rad) * 50.5;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="#000" /><text x="${x.toFixed(1)}" y="${(y + 2.8).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.1" font-weight="700" fill="#fff">+</text>`;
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
          const x = Math.cos(rad) * 72;
          const y = Math.sin(rad) * 72;
          return t === '+'
            ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="#fff" stroke="#000" stroke-width="1.2" /><text x="${x.toFixed(1)}" y="${(y + 2.8).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="8.1" font-weight="700" fill="#000">+</text>`
            : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.4" fill="#fff" stroke="#666" stroke-width="0.9" stroke-dasharray="2,1" /><text x="${x.toFixed(1)}" y="${(y + 2.6).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="7.6" font-weight="700" fill="#333">−</text>`;
        })
        .join('')}
    </g>

    <g stroke="#000" stroke-width="0.9" fill="none">
      <polyline points="169,108 256,48 278,48" />
      <polyline points="183,100 256,78 278,78" />
      <polyline points="198,116 256,113 278,113" />
      <polyline points="227,144 256,153 278,153" />
      <polyline points="240,181 256,189 278,189" />
      <path d="M 564,100 L 572,100 L 572,170 L 564,170" stroke-width="1.2" />
      <path d="M 604,38 L 612,38 L 612,130 L 604,130" stroke-width="1.1" stroke-dasharray="3,2" />
    </g>

    <g font-family="SimSun, NSimSun, serif" fill="#000">
      <text x="284" y="51" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">① 胶核：</tspan>固体微粒本体（矿质或腐殖质骨架）</text>
      <text x="284" y="81" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">② 决定电位离子层：</tspan>表面永久/可变电荷（常为负离子 −）</text>
      <text x="284" y="110" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">③ 非活性层（紧密层）：</tspan>静电紧吸反离子(+)，相对固定</text>
      <text x="284" y="124" font-size="8.2" fill="#333">①+②+③ 合称“胶粒”（不随水流自由分散）</text>
      <text x="284" y="150" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">④ 扩散层：</tspan>反离子渐稀、可自由<tspan font-weight="700" text-decoration="underline">离子交换</tspan>，厚度决定凝聚/分散</text>
      <text x="284" y="164" font-size="8.2" fill="#333">（扩散层越薄越易凝聚；Ca²⁺压缩强，Na⁺水化膜厚易分散）</text>
      <text x="284" y="192" font-size="9.2"><tspan font-family="SimHei, sans-serif" font-weight="700">⑤ 本体溶液：</tspan>电中性自由溶液，离子总正负电荷相等</text>
      <text x="582" y="135" font-family="SimHei, sans-serif" font-size="8.3" font-weight="700" text-anchor="middle" transform="rotate(90 582 135)">补偿离子层(③+④)</text>
      <text x="623" y="84" font-family="SimHei, sans-serif" font-size="8.3" font-weight="700" text-anchor="middle" transform="rotate(90 623 84)">胶粒(①+②+③)</text>
    </g>

    <text x="14" y="212" font-family="SimSun, serif" font-size="8" fill="#333">口诀：内“核”→二“定”（负电）→三“紧/非活”（紧吸）→四“扩”（交换主导）→五“液”（中性）；双电层 = ② + (③+④)</text>
  </svg>`;
}

function buildCss() {
  return `
  @page {
    size: A4 portrait;
    margin: 13mm 14mm 15mm 14mm;
    @bottom-center {
      content: "《基础土壤学》2026 期末高频知识点精背手册（黑白打印版） · 第 " counter(page) " 页 / 共 " counter(pages) " 页";
      font-family: "SimSun", "NSimSun", "Songti SC", serif;
      font-size: 8.5pt;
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
    font-size: 9.4pt;
    line-height: 1.6;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .chk {
    display: inline-block;
    width: 7.4pt;
    height: 7.4pt;
    border: 0.9pt solid #000;
    margin-right: 4px;
    vertical-align: -0.8pt;
    background: #fff;
    flex-shrink: 0;
  }

  .chk.lg {
    width: 8.4pt;
    height: 8.4pt;
    border-width: 1pt;
    vertical-align: -1pt;
  }

  .kw-u {
    font-weight: 700;
    color: #000;
    text-decoration: underline;
    text-decoration-thickness: 0.8pt;
    text-underline-offset: 2px;
  }

  .mono-inline {
    font-family: "Cambria Math", "Segoe UI Symbol", Consolas, monospace;
    font-weight: 700;
  }

  /* 卷首考情与打卡栏 */
  .cover-banner {
    border: 1.6pt solid #000;
    padding: 9px 14px 8px;
    margin-bottom: 8px;
    text-align: center;
  }

  .cover-kicker {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.5pt;
    letter-spacing: 1.6px;
    color: #222;
    margin-bottom: 2px;
  }

  .cover-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 16.5pt;
    font-weight: 700;
    letter-spacing: 1px;
    margin: 0 0 3px;
  }

  .cover-sub {
    font-size: 8.8pt;
    color: #222;
    margin-bottom: 5px;
  }

  .exam-strip {
    border-top: 0.8pt solid #000;
    border-bottom: 0.8pt solid #000;
    padding: 4px 6px;
    font-size: 8.6pt;
    margin-bottom: 5px;
    text-align: left;
    line-height: 1.5;
  }

  .round-checks {
    display: flex;
    justify-content: center;
    gap: 22px;
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9pt;
    font-weight: 700;
    margin-top: 3px;
  }

  .toc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px 8px;
    margin-bottom: 8px;
  }

  .toc-box {
    border: 0.75pt solid #444;
    padding: 4px 8px;
    font-size: 8.4pt;
    line-height: 1.45;
  }

  .toc-box strong {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 8.8pt;
  }

  /* 大篇与章节标题 */
  .part-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 12pt;
    font-weight: 700;
    margin: 10px 0 4px;
    padding: 4px 9px;
    background: #f2f2f2;
    border-top: 1.4pt solid #000;
    border-bottom: 0.9pt solid #000;
    border-left: 3.6pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  .part-desc {
    font-size: 8.6pt;
    color: #333;
    margin: 0 0 6px 2px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .chapter-header {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 10.8pt;
    font-weight: 700;
    margin: 12px 0 6px;
    padding: 3.5px 8px;
    border-left: 3pt solid #000;
    border-bottom: 1pt solid #000;
    background: #f5f5f5;
    break-after: avoid;
    page-break-after: avoid;
  }

  .sub-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 10pt;
    font-weight: 700;
    margin: 9px 0 4.5px;
    padding-bottom: 2px;
    border-bottom: 0.9pt solid #000;
    break-after: avoid;
    page-break-after: avoid;
  }

  /* 第一篇知识点条目 */
  .kp-item {
    margin: 0 0 7px;
    padding: 1px 0 6px;
    border-bottom: 0.45pt dotted #aaa;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .kp-title {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.6pt;
    font-weight: 700;
    margin-bottom: 2px;
  }

  .kp-body {
    font-size: 9.3pt;
    line-height: 1.58;
    text-align: justify;
    margin: 0;
  }

  .kp-list {
    margin: 2px 0 1px 16px;
    padding: 0;
    font-size: 9.2pt;
    line-height: 1.54;
  }

  .kp-list li {
    margin: 1px 0;
  }

  /* 纯黑白表格 */
  table.bw-table {
    width: 100%;
    border-collapse: collapse;
    margin: 5px 0 9px;
    font-size: 8.9pt;
    line-height: 1.52;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  table.bw-table th,
  table.bw-table td {
    border: 0.65pt solid #333;
    padding: 5px 7px;
    text-align: left;
    vertical-align: top;
  }

  table.bw-table th {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    background: #f2f2f2;
    color: #000;
  }

  .table-caption {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9pt;
    font-weight: 700;
    margin: 5px 0 2px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .svg-wrap {
    border: 0.75pt solid #444;
    padding: 4px;
    margin: 4px 0 6px;
    background: #fff;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .bw-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .tip-box {
    border: 0.8pt solid #000;
    border-left: 2.6pt solid #000;
    padding: 4px 8px;
    margin: 4px 0 7px;
    font-size: 8.9pt;
    line-height: 1.5;
    background: #fafafa;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* 第二篇：高频名词解释双栏 */
  .concept-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 10px;
  }

  .concept-card {
    border: 0.6pt solid #555;
    border-left: 2pt solid #000;
    padding: 8px 10px;
    font-size: 9.2pt;
    line-height: 1.62;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .concept-term {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-weight: 700;
    font-size: 9.4pt;
    margin-bottom: 2px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 4px;
  }

  .concept-ch {
    font-family: "SimSun", serif;
    font-weight: 400;
    font-size: 8pt;
    color: #444;
    white-space: nowrap;
  }

  /* 第三篇：序列与公式 */
  .seq-box {
    border: 0.8pt solid #000;
    padding: 7px 10px;
    margin: 5px 0 9px;
    font-size: 9pt;
    line-height: 1.58;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .seq-box > div {
    margin: 3.5px 0;
  }

  /* 第四篇：压轴简答与论述框架 */
  .essay-card {
    border: 0.7pt solid #444;
    border-left: 2.5pt solid #000;
    padding: 8px 11px;
    margin-bottom: 11px;
    font-size: 9.4pt;
    line-height: 1.62;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .essay-q {
    font-family: "SimHei", "Microsoft YaHei", sans-serif;
    font-size: 9.7pt;
    font-weight: 700;
    margin-bottom: 3.5px;
  }

  .essay-a {
    margin: 0;
    text-align: justify;
  }

  .page-break-soft {
    break-before: page;
    page-break-before: always;
  }

  .doc-end {
    text-align: center;
    font-size: 8.5pt;
    color: #333;
    border-top: 0.8pt solid #000;
    margin-top: 10px;
    padding-top: 5px;
    letter-spacing: 1.2px;
  }
  `;
}

// 第一篇：全 6 章高频主干（有机精编，同一概念不跨篇机械重复）
const CHAPTER_GUIDES = [
  {
    number: 1,
    title: '绪论',
    items: [
      {
        title: '1.1 土壤本质与组成特征',
        body: '土壤是指位于地球陆地表面、具有**肥力**、能够生长植物的**疏松表层**；由**矿物质**、**有机物质**、**水分**、**空气**和**生物**组成，具有**固、液、气三相**结构，是一个不断进行物质与能量交换的开放动态生命体。',
      },
      {
        title: '1.2 土壤肥力核心内涵',
        body: '土壤肥力是土壤在植物生长发育全过程中，能够**同时并不断地**供应和调节植物生长所需的**水、肥、气、热**四大生活要素的能力（其中水、肥为物质要素，气、热为环境条件要素，四者相互制约、不可替代）。',
      },
      {
        title: '1.3 土壤四大生态与社会功能',
        bullets: [
          '**生物支撑与营养库功能**：为陆生植物提供**机械固持根系**的锚定基质，并持续供应水分、矿质养分与适宜根际空气热量环境，同时是微生物与土壤动物的栖息场所。',
          '**物质循环与能量转化功能**：驱动碳、氮、磷、硫等地球生物化学循环与太阳能—化学能转换。',
          '**环境缓冲与调节净化功能**：通过滞蓄降水、吸附过滤污染物及生物降解，调节水圈与大气圈质量。',
          '**工程承载与自然历史档案功能**：承载建筑交通工程，其剖面形态记录古气候与人类耕作历史。',
        ],
      },
      {
        title: '1.4 理想土壤三相体积比与土壤圈不可再生性',
        body: '旱地理想农业土壤容积组成约占：**固相 50%**（矿物质 38%–40%、有机质 10%–12%）、**液相 20%–30%**、**气相 20%–30%**，液相与气相消长互补。自然成土极其缓慢，风化形成 1 cm 厚土壤约需 **300 年或更长**，土壤属于**不可再生（极难再生）资源**；**土壤圈**处于岩石圈、大气圈、水圈、生物圈交汇中心，起地球表层物质能量交换枢纽作用。',
      },
    ],
  },
  {
    number: 2,
    title: '土壤物理性质',
    items: [
      {
        title: '2.1 国际制（ISSS）粒级划分与质地肥力特性',
        body: '国际制土壤矿质颗粒划分为：**石砾**（> 2 mm）、**粗砂粒**（2–0.2 mm）、**细砂粒**（0.2–0.02 mm）、**粉粒**（0.02–0.002 mm）、**黏粒**（< 0.002 mm）。三类主要质地土壤肥力、耕性与改良方向如下：',
        table: {
          caption: '表 2-1 砂土、壤土、黏土肥力与耕性对比',
          headers: ['对比指标', '砂土（砂粒占优）', '壤土（砂粉黏比例适中）', '黏土（黏粒占优）'],
          rows: [
            ['**孔隙与通透性**', '大孔隙多，**通气透水性强**，蓄水差', '大小孔隙比例协调，**通透与蓄水兼优**', '微孔隙多，**通气透水性差**，易板结积水'],
            ['**保水保肥性**', '**差**，养分易随水淋失，**发小苗不发老苗**', '**强且协调**，供肥稳健，稳产高产', '**极强**，肥效稳而迟，**发老苗不发小苗**'],
            ['**热性与宜耕期**', '**热性土**（升温降温快），**宜耕期长**', '温凉适中，**耕性最好**、阻力小', '**冷性土**（含水多升温慢），**宜耕期短**'],
            ['**改良方向**', '**客土掺黏**、**增施有机肥**、种植绿肥', '合理轮作与秸秆还田，保持良好结构', '**客土掺砂**、**增施有机肥**、深耕冻垡'],
          ],
        },
      },
      {
        title: '2.2 土壤容重 (BD) 与土粒密度 (PD)',
        body: '自然状态下**容重 BD** 一般为 **1.0–1.8 g/cm³**（砂土容重约 1.4–1.7 大于黏土约 1.0–1.3，心土大于表土）；不含孔隙的**土粒密度 PD** 多采用均值 **2.65 g/cm³**。因自然土壤必含孔隙，**BD 恒小于 PD**；深耕松土与增施有机质可显著**降低容重**、提高**总孔隙度**（砂土 30%–40%，黏土 45%–60%）。',
      },
      {
        title: '2.3 团粒结构与三重孔隙协调机制',
        body: '直径 **0.25–10 mm** 的水稳性团粒是最佳土壤结构体（微团粒 < 0.25 mm）。其核心优势在于：**团粒之间形成大孔隙**（通气、透水、接纳降水），**团粒内部富含小孔隙**（约 < 0.05 mm，毛管保水保肥，构成**“小水库”和“小肥料库”**），实现水气并存、好气分解与嫌气保肥同步；形成需要**胶结物质**（腐殖质、Ca²⁺、黏粒、铁铝氧化物）及**干湿交替、冻融、根系与耕作挤压**等外力塑型。',
      },
      {
        title: '2.4 土壤水分形态与关键水分常数',
        body: '土壤水分按受力由强到弱分为：**吸湿水**（干土吸附水汽，无效水）→ **膜状水**（分子引力吸附，绝大部分无效）→ **毛管水**（毛管悬着水与毛管上升水，**作物吸收主力**）→ **重力水**（饱和大孔隙水，易渗漏淋失）。关键水分常数大小序：**饱和含水量 > 毛管持水量 > 田间持水量 > 凋萎系数（约 1.5 MPa） > 最大吸湿量**；**旱地有效水范围 = 田间持水量 − 凋萎系数**。',
      },
      {
        title: '2.5 土水势分势与水分流向',
        body: '总土水势包括**基质势**（非饱和带最主要分势，恒为负值）、**重力势**、**溶质势**（渗透势，含盐高时明显降低水势导致生理干旱）与**压力势**。土壤水分永远从**总水势高处流向低处**，非饱和状态主要由基质势和重力势梯度控制，导水快慢取决于**非饱和导水率与渗透系数**。',
      },
      {
        title: '2.6 土壤空气五大特征与通气性',
        body: '与近地面大气相比，土壤空气具有五大显著特征：**① CO₂ 含量明显高于大气**（高数倍至数十倍）；**② O₂ 含量低于大气**；**③ 水汽含量接近饱和、一般高于大气**；**④ 常含有较多还原性气体**（CH₄、H₂S、N₂O 等）；**⑤ 成分时空变化剧烈**（随土层深度、季节水热与耕作波动）。',
      },
      {
        title: '2.7 土壤热量来源、热容量与热性调控',
        body: '土壤热量主要来自**太阳热辐射**（最基本来源），其余包括**生物热**（微生物分解放热）、**地球内热**及**人为热与温室效应等**。容积热容量与质量热容量关系为 `Cv = C · ρ`（其中 `ρ` 为容重，注意**区分容积热容量 Cv 与质量热容量 C，切勿写反**）。由于**水的比热容远大于矿物质和空气**，含水率高显著增大土壤热容量并减缓升温，故湿重黏土为**冷性土**、疏松砂土为**热性土**；生产上可通过排水降湿、覆盖地膜或秸秆调控土温。',
      },
    ],
  },
  {
    number: 3,
    title: '土壤胶体与化学性质',
    items: [
      {
        title: '3.1 土壤胶体双电层构造（期中高频重难点）',
        svg: 'colloid',
        table: {
          caption: '表 3-1 土壤胶体微粒双电层五层构造速背表（由内向外）',
          headers: ['构造层级', '带电与物质特征', '与离子交换/凝聚关系'],
          rows: [
            ['**① 胶核**', '粒径 **d < 2 μm** 的矿质或腐殖质固体微粒骨架', '提供巨大比表面积与表面能'],
            ['**② 决定电位离子层**', '紧附胶核表面，**常带负电 (−)**（同晶置换或解离）', '决定胶粒电性符号与电位高低'],
            ['**③ 非活性层（紧密层）**', '补偿离子层内圈，静电紧吸反离子 (+)，**相对固定**', '①+②+③ 合称**胶粒**，不易随水流分散'],
            ['**④ 扩散层**', '补偿离子层外圈，反离子渐稀、可**自由交换移动**', '**阳离子交换主要场所**；越薄越易凝聚'],
            ['**⑤ 本体溶液**', '胶粒外部电中性自由溶液，游离阴阳离子数量平衡', '与扩散层保持动态离子交换平衡'],
          ],
        },
      },
      {
        title: '3.2 高岭石（1:1 型）vs 蒙脱石（2:1 型）八维对照',
        table: {
          caption: '表 3-2 两大典型层状硅酸盐黏土矿物全维度对照',
          headers: ['对比维度', '高岭石（1:1 型）', '蒙脱石（2:1 型）'],
          rows: [
            ['**晶层构造**', '1 层硅氧四面体片 + 1 层水铝八面体片', '2 层硅氧四面体片夹 1 层水铝八面体片'],
            ['**层间联结力**', '**氢键**联结，结合极强、水分子难进入', '氧–氧**分子间力**联结，弱且易水合撑开'],
            ['**晶格间距**', '固定约 **0.72 nm**（**不膨胀**）', '可变 **0.96–2.14 nm**（**强胀缩**）'],
            ['**同晶置换**', '没有或极少（以边角断键可变电荷为主）', '**普遍且强烈**（永久负电荷极多）'],
            ['**比表面积**', '较小，**5–20 m²/g**', '极大，**600–800 m²/g**'],
            ['**CEC（交换量）**', '低：**5–15 cmol(+)/kg**（保肥弱）', '高：**80–100 cmol(+)/kg**（保肥强）'],
            ['**物理耕性**', '胀缩、黏结与可塑性**弱**，易耕作', '胀缩、黏结与可塑性**极强**，湿黏干裂'],
            ['**我国典型分布**', '**南方**热带、亚热带（红壤、砖红壤）', '**北方**温带（黑土、黑钙土、褐土）'],
          ],
        },
        tip: '速记口诀：“高岭 1:1 在南方，氢键 0.72 不膨胀，代换少来 CEC 低；蒙脱 2:1 在北方，间距可变 0.96–2.14，同晶置换强膨胀，比表 600–800 CEC 高。”',
      },
      {
        title: '3.3 土壤胶体一般带负电的四大原因与电荷类型',
        body: '胶体表面通常带负电，原因包括：**① 同晶置换**（硅氧片中 Si⁴⁺ 被 Al³⁺ 替换或铝氧片中 Al³⁺ 被 Mg²⁺/Fe²⁺ 替换，中心离子被电性相同、半径相近的低价离子替代而产生过剩负电荷）；**② 晶格边角断键**暴露不饱和氧离子；**③ 含水氧化物表面羟基解离 H⁺**；**④ 腐殖质羧基 (-COOH) 和酚羟基 (-OH) 解离**。其中同晶置换产生**永久电荷**（不随 pH 改变，2:1 矿物为主）；断键与羟基解离产生**可变电荷**（随 pH 升高负电荷增加，低于等电点时两性胶体可带正电）。',
      },
      {
        title: '3.4 阳离子交换特征、CEC、盐基饱和度与晶格固定',
        bullets: [
          '**三大交换特征**：**可逆性**（动态平衡）、**等当量性**（按离子电荷数等当量置换）、受**质量作用定律**支配；H⁺ 因**水化半径极小、运动能力强、易靠近胶核**，交换能力高于 Ca²⁺（排在 Al³⁺ 之后、Ca²⁺ 之前）。',
          '**CEC 影响因素**：随**有机质含量**升高而增大（腐殖质 CEC 高达 150–500 cmol(+)/kg）；随**质地变细、胶体数量增多**而增大；**2:1 型高于 1:1 型**（取决于**比表面积**与**电荷数量**）；随 **pH 升高**，可变负电荷增加而上升。',
          '**肥力表现与互补离子**：**砂土肥效快而不稳、黏/壤土肥效稳而持久**；**盐基饱和度 (BS)** 衡量胶体上盐基离子占 CEC 比例；**互补离子效应**指伴随离子种类影响目标阳离子解吸难易（如大量 H⁺ 等强吸附离子存在会削弱 Ca²⁺ 等被胶体吸附保持或促进盐基解吸）。',
          '**NH₄⁺ / K⁺ 晶格固定**：2:1 型矿物层间六角形氧环孔穴半径约 **0.140 nm**，与 **K⁺（0.133 nm）**、**NH₄⁺（0.143 nm）** 极度匹配，导致其陷入晶格孔穴被固定（固定力序：**蛭石 > 拜来石 > 伊利石 > 蒙脱石**）。',
        ],
      },
      {
        title: '3.5 土壤酸度分层、总碱度与碱化度 (ESP)',
        body: '根据 H⁺ 存在状态，土壤酸度分为：**活性酸**（溶液中游离 H⁺，用 pH 表示，**强度指标**）与**潜性酸**（胶体吸附的 H⁺ 和 Al³⁺，**容量指标**，远大于活性酸）；潜性酸又分为**交换性酸**（中性盐 KCl 浸提）与**水解性酸**（弱酸强碱盐醋酸钠浸提，**水解性酸 > 交换性酸**）。土壤碱度中**总碱度 = CO₃²⁻ + HCO₃⁻**；**碱化度 ESP = 交换性 Na⁺ / CEC × 100%**（碱化土 **ESP ≥ 5%**，碱土 **ESP ≥ 15%**，致胶体分散、板结不透水）。',
      },
      {
        title: '3.6 酸性土与碱性土化学改良、缓冲性与 Eh 调节',
        bullets: [
          '**酸碱改良机理**：酸性土施**生石灰（CaO）**或石灰石粉，以 Ca²⁺ 置换胶体致酸 H⁺/Al³⁺ 并中和酸性，减少潜性酸、提高**盐基饱和度**；碱性土施**石膏（CaSO₄）**，以 Ca²⁺ 置换胶体上多余 **Na⁺**，生成的易溶性 **Na₂SO₄** 随灌水排出土体。',
          '**酸碱缓冲四大体系**：碳酸盐/重碳酸盐体系、硅酸盐胶体交换与解离、有机质两性官能团、强酸段铝离子水合缓冲；北方石灰性土依赖 CaCO₃ 对酸缓冲力强，南方酸性红壤依赖铝缓冲与可变电荷缓冲。',
          '**氧化还原电位 Eh**：好气旱地通常 **Eh > 300 mV**（利硝化），淹水还原态 **Eh < 200 mV**（发生反硝化、Fe³⁺/Mn⁴⁺ 还原）；水田通过**排水晒田、浅湿交替**提高 Eh，防止硫化氢等还原毒害。',
        ],
      },
    ],
  },
  {
    number: 4,
    title: '土壤生物学过程与养分循环',
    items: [
      {
        title: '4.1 土壤微生物营养类型、影响因素与根际效应',
        body: '微生物按能源和碳源分为**光能自养**、**光能异养**、**化能自养**（如硝化细菌、硫细菌）与**化能异养**（绝大多数细菌、真菌、放线菌，分解有机质主力）。影响微生物活性的 7 大环境因素：**温度、水分及其有效性、pH、氧气、Eh、生物因素、土壤耕作管理**。植物根系分泌物及脱落细胞使根际微生物剧增，**根际效应 R/S 比多在 5–20**；**菌根**共生显著拓展作物对水分和难溶磷的吸收面积。',
      },
      {
        title: '4.2 有机质转化（矿化 vs 腐殖化）、影响因素与腐殖质组分',
        body: '土壤有机质（SOM）平均含碳约 **58%**，换算关系为 **SOM = SOC × 1.724**。转化包含两条相反方向：**矿化过程**（如单糖在有 O₂ 酶催化下氧化分解生成 **CO₂、H₂O、能量和矿质养分**）与**腐殖化过程**（再合成为稳定高分子腐殖质）。影响分解转化的四大因素：**有机残体新鲜程度、细碎程度、C/N 比、土壤特性（水热气酸碱）**。腐殖质占土壤有机质 **85%–90%**：',
        table: {
          caption: '表 4-1 土壤腐殖质三大组分特征对比',
          headers: ['组分', '溶解特性', '主要化学与肥力特征'],
          rows: [
            ['**胡敏酸 (HA)**', '**碱溶酸沉**（不溶于酸、溶于碱）', '黑褐色、分子量较大、芳构化度高、促水稳性团粒与保肥核心'],
            ['**富里酸 (FA)**', '**酸碱均溶**', '黄褐色、分子量较小、羧基多、酸性强、易溶解移动并加速矿物风化'],
            ['**胡敏素 (HM)**', '**酸碱皆不溶**', '分子量最大，与矿质黏粒紧密结合，惰性碳库主体'],
          ],
        },
      },
      {
        title: '4.3 C/N = 25:1 临界法则、水旱有机质差异与培肥功能',
        body: '微生物分解有机物时，**C/N ≈ 25:1 为矿化与固定的平衡临界值**：**C/N < 25** 时净矿化释放无机氮供作物吸收；**C/N > 25**（如禾本科秸秆 C/N 常 60–80）时微生物大量繁衍争夺土壤有效氮引发**生物固定**（应配施速效氮肥）。**水田有机质含量普遍高于旱地**，因长期淹水缺氧抑制好气微生物分解，矿化慢而腐殖化积累占优。有机质主要功能：**提供全面养分、提高 CEC 与缓冲性、促团粒形成、吸热蓄水及钝化重金属解毒**。',
      },
      {
        title: '4.4 氮、磷、钾三大养分循环规律与科学施肥',
        bullets: [
          '**氮素循环**：包括**生物固氮**、**氨化作用**（有机氮 → NH₄⁺）、**硝化作用**（好气自养菌将 NH₄⁺ → NO₂⁻ → NO₃⁻）与**反硝化作用**（厌氧条件下 NO₃⁻ 还原为 N₂O/N₂ 气态损失）；旱地防 NO₃⁻ 随水淋溶，水田防铵态氮硝化后再淹水反硝化损失（深施碳铵/尿素）。',
          '**磷素固定与移动**：磷在土壤中扩散极其缓慢，移动距离通常 **≤ 6 mm**（根系直接接触仅 **1%–3%**）；酸性土中易被 **Fe³⁺、Al³⁺** 沉淀闭蓄固定，石灰性土中易被 **Ca²⁺** 沉淀为难溶磷酸钙，**pH 6.5–7.5 磷有效性最高**；施肥宜**集中条施/穴施**于根际并**配合有机肥**减少接触固定。',
          '**钾素四态平衡**：**水溶性钾 ⇄ 交换性钾 ⇄ 非交换性钾（缓效钾） ⇄ 矿物钾**，通过动态平衡补给作物，兼顾防生物与 2:1 晶格过度固定。',
        ],
      },
    ],
  },
  {
    number: 5,
    title: '土壤形成发育与分类',
    items: [
      {
        title: '5.1 岩石风化、母质形成与成土因素综合作用',
        body: '岩石经**物理风化**（机械破碎不改化学成分）、**化学风化**（溶解、水化、水解、氧化，生成次生黏土矿物）与**生物风化**转化为**成土母质**。母质具备矿物养分基础但缺乏腐殖质与发生层分异。道库恰耶夫提出**五大自然成土因素**：**母质**（物质基础）、**气候**（水热动力与风化淋溶强度）、**生物**（主导因素，积累有机质推动生物小循环）、**地形**（再分配水热与母质搬运堆积：高地氧化淋溶强、低地易还原潜育或积盐）、**时间**（决定发育深浅）；加上**人为活动**的两重性（合理培肥促成水稻土/菜园土，掠夺耕作导致退化）。',
      },
      {
        title: '5.2 地质大循环 vs 生物小循环与物质迁移对照',
        body: '**地质大循环与生物小循环关系**：没有地质大循环提供的矿质养分，生物小循环就无法进行、土壤无法形成；**地质大循环是生物小循环的先决条件与产生基础，二者同时同地进行**，共同塑造肥力演化。五类物质迁移与六大主要成土过程精准对应如下：',
        table: {
          caption: '表 5-1 五大物质迁移类型与六大成土过程规范对照表',
          headers: ['物质迁移类型', '主导迁移物质', '对应主要成土过程', '剖面分异特征'],
          rows: [
            ['**1. 溶迁（上行）**', '易溶盐基离子', '**盐渍化过程**', '地下水蒸发牵引盐分上升并在表层聚积'],
            ['**1. 溶迁（下行）**', '盐基离子、碳酸盐', '**淋溶—淀积过程**', '表层盐基与 CaCO₃ 淋失，下层钙积或淀积'],
            ['**2. 还原迁移**', '**Fe、Mn**（二价态）', '**白浆化过程**', '季节性滞水还原淋失铁锰，形成灰白色粉砂层'],
            ['**3. 螯迁**', '铁、铝等**金属离子**', '**灰化过程**', '有机酸螯合金属下移，表层呈灰白色强酸性硅质漂白层'],
            ['**4. 悬迁**', '细小**黏粒**', '**淀积粘化过程**', '黏粒机械悬浮随水下移并在心土层淀积形成黏化层'],
            ['**5. 生物迁移**', 'C、N、P、K 等**养分**', '**有机质积累过程**', '植物吸收富集养分并随残体归还表层形成腐殖质层'],
          ],
        },
      },
      {
        title: '5.3 自然土壤发生层（O/A/E/B/C/R）与旱地耕作剖面（A/P/W/C）',
        body: '自然土壤标准发生层自上而下：**O 层**（有机覆盖/枯枝落叶层）、**A 层**（腐殖质表层，暗色矿质+有机质混合）、**E 层**（漂白/灰化淋溶层，养分与铁铝黏粒淋失呈灰白色）、**B 层**（淀积层，黏粒/铁铝氧化物/碳酸盐淀积聚积）、**C 层**（母质层，风化碎屑未明显成土分化）、**R 层**（基岩层）。旱地长期耕作形成：**A 耕作层** → **P 犁底层**（紧实、保水蓄肥兼防渗漏） → **W 心土层** → **C 底土层**。',
      },
      {
        title: '5.4 地带性规律与中国两大土壤分类体系',
        bullets: [
          '**水平与垂直地带性**：中国东部湿润区受**热量（太阳辐射）**驱动呈南—北**纬度地带性**（棕色针叶林土 → 暗棕壤 → 棕壤 → 黄棕壤 → 红/黄壤 → 赤红壤 → 砖红壤）；北方温带受**水分（干湿度）**驱动呈东—西**经度地带性**（暗棕壤 → 黑土 → 黑钙土 → 栗钙土 → 灰钙土 → 灰漠土 → 灰棕漠土）；山地受海拔水热组合驱动呈**垂直地带性**。',
          '**两大分类体系**：1993 年《中国土壤分类系统》（**发生分类**）以地理发生学定性为主，**7 级 12 土纲**；1999 年《中国土壤系统分类》（**系统分类**）以定量**诊断层与诊断特征**为基础，**6 级 14 土纲**，二者体系标准不同难以简单一一参比。',
        ],
      },
    ],
  },
  {
    number: 6,
    title: '土壤质量与退化修复',
    items: [
      {
        title: '6.1 土壤质量、三大功能与「质量 vs 健康」辨析',
        body: '土壤质量是指土壤在自然或管理生态系统边界内，**维持生物生产**、**保障环境质量**并**促进动植物与人类健康**的能力（划分为**肥力质量、环境质量、健康质量**）。**核心辨析**：**土壤质量**偏重于土壤履行特定功能的能力与静态固有属性；**土壤健康**更强调土壤作为活的生命系统所具有的生物群落活力、生态互作与抗逆恢复力，两者密切相关但**并不完全等同**。评价指标须满足**灵敏性、代表性、可测性及与目标功能高度相关**等原则。',
      },
      {
        title: '6.2 土壤环境容量与自净作用的限度性',
        body: '土壤环境容量（**静容量 Q = (Cs − Cb) × M** 与考虑迁移降解的**动容量**）是指一定环境单元在一定时间内、不超过环境质量标准前提下能容纳污染物的最大负荷。**土壤自净作用**通过物理过滤稀释、化学吸附沉淀与氧化还原、生物降解吸收净化污染物；但自净速率与容量均有严格限度，**一旦超容将造成不可逆污染积累与食物链富集**。',
      },
      {
        title: '6.3 土壤退化主要类型与农田 Cd 污染四大修复路径',
        body: '主要退化类型包括**水土流失**、**荒漠化/沙化**、**次生盐渍化**、**土壤酸化**、**潜育化**、**结构板结**与**土壤污染**。据 **2014 年全国土壤污染状况调查公报**：全国土壤总点位超标率 **16.1%**，**耕地土壤点位超标率高达 19.4%**，无机污染物中**镉（Cd）点位超标率 7.0% 居首位**。我国农田 Cd 污染四大防控修复路径：**① 源头阻控与选育低积累作物品种；② 水分管理（淹水降低 Eh 生成难溶 CdS）与施石灰升高 pH 降低 Cd 有效性；③ 施加生物炭/海泡石/磷酸盐等原位钝化固定；④ 超富集植物吸取修复与污染耕地结构调整安全利用**。',
      },
      {
        title: '6.4 主要土壤退化类型成因与治理对策速览',
        table: {
          caption: '表 6-1 典型土壤退化过程核心防治要点',
          headers: ['退化类型', '主要诱因', '核心防治措施'],
          rows: [
            ['**水土流失**', '坡耕地滥垦、强降雨冲刷与植被破坏', '退耕还林还草、修筑梯田、等高耕作与生物篱拦截'],
            ['**次生盐渍化**', '大水漫灌抬高地下水位及强烈蒸发积盐', '井灌井排洗盐、沟渠排水降潜水位、覆膜抑蒸与耐盐作物'],
            ['**土壤酸化**', '长期过量施用铵态/生理酸性氮肥与酸雨', '施用石灰改良调碱、增施有机肥增强缓冲、控减氮肥'],
            ['**潜育化**', '长期渍水排水不畅致 Fe/Mn 还原与有毒物积累', '开沟深排降渍、烤田晒田提 Eh、水旱轮作改善通气'],
          ],
        },
      },
    ],
  },
];

// 第二篇：高频必背名词解释精选（26 条，覆盖全 6 章，独立考场规范定义）
const CONCEPT_DEFINITIONS = [
  { ch: 1, term: '土壤', def: '地球陆地表面具有**肥力**、能够生长植物的**疏松表层**；由矿物质、有机物质、水、空气和生物组成，具**固液气三相**结构。' },
  { ch: 1, term: '土壤肥力', def: '土壤能够**同时并不断地**供应和调节植物生长发育所需的**水、肥、气、热**四大生活要素的能力，是土壤最本质属性。' },
  { ch: 2, term: '土壤质地', def: '土壤中**矿质颗粒（砂粒、粉粒、黏粒）不同粒径组合的比例**，是土壤相对稳定的固有物理性质，决定通透、保水保肥与耕性。' },
  { ch: 2, term: '土壤容重 (BD)', def: '自然状态下**单位体积（包括孔隙）**土壤的**烘干土质量**（g/cm³），一般为 1.0–1.8 g/cm³，**恒小于土粒密度 (PD)**。' },
  { ch: 2, term: '土壤团粒结构', def: '由微团粒在有机质、Ca²⁺ 等胶结下形成的粒径 **0.25–10 mm** 近似球形的多孔结构体，能同时协调**水肥气热**矛盾。' },
  { ch: 2, term: '田间持水量', def: '无浅层地下水补给时，土壤靠毛管力所能保持的**最大毛管悬着水量**，是旱地**有效水的上限**，小于毛管持水量。' },
  { ch: 2, term: '凋萎系数', def: '植物发生**永久凋萎**、不能恢复生长时对应的土壤含水量（水吸力约 **1.5 MPa**），代表旱地**有效水的下限**。' },
  { ch: 2, term: '土水势', def: '等温条件下将**单位数量纯水**从自由水基准状态**可逆移入土壤**所需做的功，包括**基质势、重力势、溶质势与压力势**。' },
  { ch: 3, term: '同晶置换', def: '硅酸盐矿物形成或晶格发育过程中，中心离子被**电性相同、离子半径相近**的离子替代而**晶格结构保持不变**的现象，是**永久负电荷**主源。' },
  { ch: 3, term: '永久电荷与可变电荷', def: '**永久电荷**由同晶置换产生、不受 pH 影响；**可变电荷**由表面羟基解离及断键吸附引起，负电荷随 **pH 升高而增加**。' },
  { ch: 3, term: '阳离子交换量 (CEC)', def: '在 **pH = 7** 条件下，**每 kg 土壤胶粒（烘干土）**所能吸附全部**交换性阳离子**的总量，单位为 **cmol(+)/kg**，是衡量保肥力的核心指标。' },
  { ch: 3, term: '盐基饱和度 (BS)', def: '土壤胶体上吸附的**交换性盐基离子总量（Ca²⁺、Mg²⁺、K⁺、Na⁺ 等）占 CEC 的百分率**，反映土壤养分状况与淋溶酸化程度。' },
  { ch: 3, term: '土壤潜性酸', def: '由土壤胶体吸附的**交换性 H⁺ 和 Al³⁺** 引起的潜在酸性，属于**容量指标**，包括**交换性酸**（KCl 提取）和**水解性酸**（醋酸钠提取）。' },
  { ch: 3, term: '土壤碱化度 (ESP)', def: '土壤胶体吸附的**交换性 Na⁺ 占阳离子交换量 (CEC) 的百分率**；当 **ESP ≥ 5%** 为碱化土，**≥ 15%** 即为碱土。' },
  { ch: 3, term: '土壤酸碱缓冲性', def: '土壤加入少量酸或碱时**抵抗其 pH 发生剧烈变化**的调节能力，主要由**碳酸盐体系、硅酸盐胶体、有机质及铝离子体系**协同维持。' },
  { ch: 4, term: '根际效应 (R/S)', def: '植物根系分泌物和脱落物使紧贴根系表层土壤的**微生物数量、酶活性与养分状态显著高于非根际土**的现象，微生物 R/S 多在 **5–20**。' },
  { ch: 4, term: '土壤有机质 (SOM)', def: '**广义**指土壤中所有含碳有机物质（动植物残体、微生物及其分解合成产物）；**狭义**特指经微生物转化合成的特殊稳定高分子化合物——**腐殖质**。' },
  { ch: 4, term: '矿化过程与腐殖化过程', def: '**矿化**指有机质在微生物酶作用下彻底分解为 **CO₂、H₂O、能量与矿质养分**（供肥）；**腐殖化**指中间产物缩合为稳定**腐殖质**（蓄碳保肥）。' },
  { ch: 4, term: '生物固定（氮素固持）', def: '当施入 **C/N > 25:1** 的高碳氮比有机残体时，微生物急剧增殖同化土壤速效无机氮（NH₄⁺、NO₃⁻）转为微生物菌体有机氮、**短期与作物争氮**的现象。' },
  { ch: 5, term: '地质大循环与生物小循环', def: '岩石风化淋失入海的**地质大循环**与植物吸收归还表层的**生物小循环**；**大循环是小循环的先决条件与基础，二者同时同地进行**。' },
  { ch: 5, term: '土壤发生层', def: '成土过程中物质经淋溶、迁移、转化和淀积而形成于剖面中、**大致平行于地面且具有独特性状的土层**（如 O、A、E、B、C 层）。' },
  { ch: 5, term: '诊断层与诊断特征', def: '中国土壤系统分类中用于**定量鉴别的、具有严格定义属性指标的土层（诊断层）和特定性状（诊断特征）**，避免纯定性主观划分。' },
  { ch: 5, term: '土壤地带性', def: '土壤类型随气候和生物条件在地球表面呈现规律性演替分布的规律，分**水平地带性**（纬度热量带 + 经度水分带）与**山地垂直地带性**。' },
  { ch: 6, term: '土壤质量', def: '土壤在自然或管理生态系统内**维持生物生产力、保障环境质量、促进动植物与人类健康**的能力，包含**肥力、环境与健康质量**。' },
  { ch: 6, term: '土壤退化', def: '在自然或强烈人为干扰下，土壤**数量减少、肥力下降、生态功能衰退与生产力降低**的综合过程（如水土流失、酸化、盐渍化、污染等）。' },
  { ch: 6, term: '土壤环境容量与自净作用', def: '**环境容量**指在保障环境标准与农产品安全下土壤能容纳污染物的最大负荷；**自净作用**指土壤通过物理、化学、生物途径降低污染物浓度的**有限能力**。' },
];

// 第三篇：11 个高频核心公式（独立汇编，含正面易错提醒，绝不吐槽原件）
const CORE_FORMULAS = [
  { ch: 2, name: '土粒密度 (PD)', expr: 'PD = Ms / Vs', desc: '干土质量 / 纯固相颗粒体积；矿质土一般默认 **2.65 g/cm³**' },
  { ch: 2, name: '土壤容重 (BD)', expr: 'BD = Ms / Vt', desc: '自然状态下干土质量 / 含孔隙总体积；常规 **1.0–1.8 g/cm³**，**BD 恒小于 PD**' },
  { ch: 2, name: '土壤总孔隙度 (f)', expr: 'f = (1 − BD / PD) × 100%', desc: '由容重与土粒密度换算；砂土 30%–40%，黏土 45%–60%' },
  { ch: 2, name: '质量与容积含水量换算', expr: 'θv = θm × (BD / ρw)', desc: '因水密度 ρw ≈ 1 g/cm³，**容积含水量 = 质量含水量 × 容重**' },
  { ch: 2, name: '土壤容积热容量 (Cv)', expr: 'Cv = C · ρ', desc: '**C 为质量热容量，ρ 为土壤容重**；注意区分 Cv 与 C，**切勿写成除法**' },
  { ch: 2, name: '总土水势组成', expr: 'ψt = ψm + ψg + ψs + ψp', desc: '基质势（负值主控非饱和水）+ 重力势 + 溶质势 + 压力势' },
  { ch: 3, name: '盐基饱和度 (BS)', expr: 'BS = (交换性盐基总量 / CEC) × 100%', desc: '盐基离子包括 Ca²⁺、Mg²⁺、K⁺、Na⁺；BS 高则土壤偏中性肥沃' },
  { ch: 3, name: '土壤碱化度 (ESP)', expr: 'ESP = (交换性 Na⁺ / CEC) × 100%', desc: '诊断碱化程度：**≥ 5%** 为碱化土，**≥ 15%** 为碱土' },
  { ch: 4, name: '土壤有机质与有机碳换算', expr: 'SOM = SOC × 1.724', desc: '基于土壤有机质平均含碳 **58%**（1 / 0.58 ≈ **1.724**）' },
  { ch: 4, name: '根际效应强度 (R/S)', expr: 'R/S = 根际指标 / 非根际指标', desc: '反映根系对微生物及养分活性的富集程度，微生物 **R/S 多在 5–20**' },
  { ch: 6, name: '土壤环境静态容量', expr: 'Q = (Cs − Cb) × M', desc: 'Cs 为环境标准上限，Cb 为背景值，M 为耕层土壤总重量' },
];

// 第四篇：8 道期末压轴简答与论述母题答题框架
const ESSAY_FRAMEWORKS = [
  {
    q: '1. 【第3章】土壤胶体为什么一般带负电？阳离子交换作用有哪些主要特征？',
    a: '**带负电原因**：① 层状硅酸盐矿物发生**同晶置换**（高价阳离子被电性相同、半径相近的低价阳离子替代，产生过剩永久负电荷）；② 矿物晶格**边角断键**露出不饱和 O²⁻；③ 含水氧化物表面羟基（-OH）**解离 H⁺**；④ 腐殖质羧基与酚羟基等酸性官能团**解离 H⁺**。**交换三大特征**：① **可逆性**（动态平衡可正逆进行）；② **等当量性**（按离子电荷数等当量交换）；③ 服从**质量作用定律**（受溶液中离子浓度比驱动）。',
  },
  {
    q: '2. 【第2章】为什么说团粒结构能协调土壤水、肥、气、热矛盾？促进其形成的条件有哪些？',
    a: '**协调机制**：团粒内部微孔隙（约 <0.05 mm）受强毛管力持水并保蓄养分，构成**“小水库”与“小肥料库”**；团粒之间的大孔隙通气透水、迅速排除多余重力水并供给根系与好气微生物氧气；好气分解供肥与嫌气保肥同步进行、水气热协调稳定。**形成条件**：① 胶结物质凝聚（**腐殖质、Ca²⁺、黏粒、铁铝氧化物**）；② 外力挤压成型（**干湿交替、冻融作用、根系穿插与蚯蚓活动**及合理耕作）。',
  },
  {
    q: '3. 【第3章】简述酸性土施用石灰与碱性土施用石膏的化学改良机理及差异。',
    a: '**酸性土施生石灰（CaO）**：CaO 遇水生成 Ca(OH)₂，一方面**中和土壤活性酸 H⁺**，另一方面提供高浓度 **Ca²⁺ 置换胶体上交换性 H⁺ 和 Al³⁺**，显著降低潜性酸、消除铝毒、提高**盐基饱和度 (BS)** 与磷的有效性。**碱性土施石膏（CaSO₄）**：利用 CaSO₄ 溶解度适中且偏微酸的特点，以 **Ca²⁺ 置换胶体上过量的交换性 Na⁺**（降低 ESP、改善分散板结），生成的**易溶性 Na₂SO₄ 须及时随灌水淋洗排出土体**，否则钠离子仍在原地积聚。',
  },
  {
    q: '4. 【第3章】比较我国南方红壤与北方石灰性土壤的酸碱缓冲机制差异，并说明水旱田 Eh 调节要点。',
    a: '**缓冲差异**：**北方石灰性土壤**富含 **CaCO₃ 与重碳酸盐缓冲体系**且盐基饱和度高、2:1 黏土矿物为主，对**外源酸缓冲力极强**；**南方红壤**经强烈淋溶脱硅富铝，CaCO₃ 淋失殆尽、以 1:1 高岭石及铁铝氧化物为主，主要依靠**表面可变电荷解离及强酸段铝离子水合沉淀**进行缓冲，总量较弱且易受酸雨影响酸化。**Eh 调节**：旱地宜保持疏松通气使 **Eh > 300 mV** 促进硝化；水田长期淹水 **Eh < 200 mV** 易生 H₂S/Fe²⁺ 毒害与反硝化脱氮，应采取**浅水勤灌、适时排水晒田**提高 Eh。',
  },
  {
    q: '5. 【第4章】试述土壤有机质的肥力生态功能，以及 C/N 比和水旱耕作对有机质转化的调控规律。',
    a: '**肥力功能**：① 提供全面矿质养分与生长刺激物；② 腐殖质具极高 CEC（150–500 cmol(+)/kg），显著增强**保肥性与酸碱缓冲性**；③ 关键有机胶结剂，促进**水稳性团粒结构**形成、改善耕性与水热物理性状；④ 吸附重金属及有机污染物起**缓冲解毒**作用。**调控规律**：**C/N ≈ 25:1 为临界点**，施入高 C/N 秸秆（60–80）时微生物夺氮致**生物固定**，需配施速效氮肥；**水田因淹水缺氧抑制好气分解**、矿化率低而腐殖化积累占优，故有机质含量高于同区域旱地。',
  },
  {
    q: '6. 【第4章】结合土壤氮、磷、钾的转化与移动特征，说明农田高效科学施肥的核心措施。',
    a: '**氮素**：易随 NO₃⁻ 淋失或经硝化—反硝化气态逃逸，且 NH₄⁺ 易在 2:1 晶格孔穴固定或氨挥发，宜**分期追施、深施覆土、水田配合调控晒田防反硝化**。**磷素**：移动性极差（**≤ 6 mm**），酸性土易被 **Fe³⁺/Al³⁺ 固定**、石灰性土易被 **Ca²⁺ 沉淀**，宜**早施作基肥、集中条施/穴施于根际**并**与有机肥混施**以减少土壤接触固定（维持 pH 6.5–7.5 最佳）。**钾素**：存在水溶—交换—非交换—矿物**四态平衡**，砂土易淋失应分次施，黏土注重配合秸秆还田促进缓效钾释放。',
  },
  {
    q: '7. 【第5章】试论五大自然成土因素及人为因素在土壤形成发育中的综合作用。',
    a: '**道库恰耶夫五因素**相互制约、缺一不可：**母质**决定土壤初始矿物组成与质地基础；**气候**提供热量和水分驱动风化与淋溶强度；**生物**是**最活跃主导因素**，推动生物小循环、积累有机质并促进养分表聚；**地形**重分配太阳辐射、水分及母质搬运（如高地淋溶氧化、低地潜育积盐）；**时间**决定成土进程深浅与发生层分化成熟度。**人为活动**具有两重性：合理耕作与排灌熟化可定向培肥形成高产水稻土、菜园土；毁林开荒、过度放牧或大水漫灌则诱发水土流失与次生盐渍化。',
  },
  {
    q: '8. 【第6章 · 压轴论述】试区分土壤质量与土壤健康，并结合我国耕地污染现状论述农田 Cd 污染防控与退化治理路径。',
    a: '**概念区分**：**土壤质量**侧重于土壤在生态边界内**维持生产、保障环境、促进健康**的功能能力（涵盖固有静态性质）；**土壤健康**更聚焦作为活的生命体系的生物群落活力、动态过程及抗胁迫恢复力，两者**不等同**。**现状数据**：2014 年全国公报显示总点位超标率 **16.1%**，**耕地达 19.4%**，无机污染物中 **Cd 超标率 7.0% 居首**。**农田 Cd 修复与治理路径**：① **源头管控与农艺替代**：切断工矿与污灌输入，轻中度区改种**低积累品种**或非食用经济作物；② **水肥 pH 调控**：生长期**持续淹水（降 Eh 成 CdS 沉淀）**配施**石灰调高 pH** 抑制 Cd 溶出；③ **原位化学钝化**：施生物炭、羟基磷灰石等降低有效态 Cd；④ **植物提取修复**：重度区种植东南景天等超富集植物逐年移除土壤重金属，结合工程防治水土流失与盐碱改良实现长效保护。',
  },
];

function buildHtml() {
  // 第一篇渲染
  const part1Html = CHAPTER_GUIDES.map((ch) => {
    const itemsHtml = ch.items
      .map((item) => {
        const bodyHtml = item.body ? `<p class="kp-body">${renderRichText(item.body)}</p>` : '';
        const bulletsHtml =
          item.bullets && item.bullets.length > 0
            ? `<ul class="kp-list">${item.bullets.map((b) => `<li>${renderRichText(b)}</li>`).join('')}</ul>`
            : '';
        const svgHtml =
          item.svg === 'colloid' ? `<div class="svg-wrap">${renderColloidDoubleLayerSvg()}</div>` : '';
        const tableHtml = item.table
          ? `
            <div class="table-caption">${escapeHtml(item.table.caption)}</div>
            <table class="bw-table">
              <thead><tr>${item.table.headers.map((h) => `<th>${renderRichText(h)}</th>`).join('')}</tr></thead>
              <tbody>${item.table.rows
                .map((r) => `<tr>${r.map((c) => `<td>${renderRichText(c)}</td>`).join('')}</tr>`)
                .join('')}</tbody>
            </table>`
          : '';
        const tipHtml = item.tip ? `<div class="tip-box">${renderRichText(item.tip)}</div>` : '';
        return `
          <div class="kp-item">
            <div class="kp-title">${chk()}${escapeHtml(item.title)}</div>
            ${bodyHtml}
            ${bulletsHtml}
            ${svgHtml}
            ${tableHtml}
            ${tipHtml}
          </div>`;
      })
      .join('');

    return `
      <div class="chapter-header">${chk(true)}第 ${ch.number} 章　${escapeHtml(ch.title)}</div>
      ${itemsHtml}
    `;
  }).join('');

  // 第二篇：25 条高频名词解释（双栏舒朗）
  const part2Html = CONCEPT_DEFINITIONS.map(
    (c, idx) => `
      <div class="concept-card">
        <div class="concept-term">
          <span>${chk()}${idx + 1}. ${escapeHtml(c.term)}</span>
          <span class="concept-ch">第${c.ch}章</span>
        </div>
        <div>${renderRichText(c.def)}</div>
      </div>`,
  ).join('');

  // 第三篇：11 个高频公式
  const formulaRowsHtml = CORE_FORMULAS.map(
    (f, i) => `
      <tr>
        <td style="text-align:center;width:5%">${i + 1}</td>
        <td style="width:8%">第${f.ch}章</td>
        <td style="width:21%"><strong>${escapeHtml(f.name)}</strong></td>
        <td style="width:25%;font-family:'Cambria Math','Segoe UI Symbol',Consolas,monospace;font-weight:700">${escapeHtml(f.expr)}</td>
        <td>${renderRichText(f.desc)}</td>
      </tr>`,
  ).join('');

  // 第三篇 3.4 六大高频易混概念辨析（通过 renderRichText 统一解析 ** 加粗下划线）
  const compareRowsHtml = [
    [
      '**容重 (BD) vs 土粒密度 (PD)**',
      '自然含孔隙干土重/总体积，1.0–1.8 g/cm³；砂土 > 黏土，**BD 恒小于 PD**',
      '不含孔隙纯固相密度，矿质土常取 **2.65 g/cm³**，与耕作松紧无关',
    ],
    [
      '**毛管持水量 vs 田间持水量**',
      '受**浅层地下水**补给形成的毛管上升水最大量',
      '**无地下水联系**时毛管悬着水最大量；**毛管持水量 > 田间持水量**',
    ],
    [
      '**活性酸 vs 潜性酸**',
      '溶液游离 H⁺（用 pH 表示），**强度指标**，量少但直接影响根系',
      '胶体吸附 H⁺/Al³⁺，**容量指标**，占绝大部分；**水解性酸 > 交换性酸**',
    ],
    [
      '**永久电荷 vs 可变电荷**',
      '**同晶置换**产生，不随 pH 和电解质改变，2:1 黏土矿物占优',
      '表面羟基解离/断键产生，**随 pH 升高负电荷增多**，腐殖质与 1:1 矿物占优',
    ],
    [
      '**矿化过程 vs 腐殖化过程**',
      '彻底分解为 CO₂、H₂O、能量与矿质养分（**供肥释放**）',
      '经微生物转化缩合为稳定高分子腐殖质（**固碳保肥培肥**）',
    ],
    [
      '**发生分类 vs 系统分类**',
      '1993 年体系：地理发生学定性为主，**7 级 12 土纲**',
      '1999 年体系：定量**诊断层与诊断特征**，**6 级 14 土纲**（难以直接参比）',
    ],
  ]
    .map((r) => `<tr>${r.map((c) => `<td>${renderRichText(c)}</td>`).join('')}</tr>`)
    .join('');

  // 第四篇：8 道压轴答题框架
  const part4Html = ESSAY_FRAMEWORKS.map(
    (e) => `
      <div class="essay-card">
        <div class="essay-q">${chk()}${escapeHtml(e.q)}</div>
        <p class="essay-a">${renderRichText(e.a)}</p>
      </div>`,
  ).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>《基础土壤学》2026 期末高频知识点精背手册（黑白打印版）</title>
  <style>${buildCss()}</style>
</head>
<body>
  <!-- 卷首考情与三轮打卡栏 -->
  <section class="cover-banner">
    <div class="cover-kicker">2026—2027 学年第一学期 · 全六章有机精编 · 黑白双面打印专版</div>
    <h1 class="cover-title">《基础土壤学》期末高频知识点精背手册</h1>
    <div class="cover-sub">全覆盖六章核心主干 · ${CONCEPT_DEFINITIONS.length} 条必背名解 · ${CORE_FORMULAS.length} 个核心公式 · 16 组数字阈值 · 8 道压轴框架（加粗下划线为采分关键词）</div>
    <div class="exam-strip">
      <strong>期末考情：</strong>2026年12月3日 下午15:20（闭卷 · 满分 100 分 · 地点待定）　｜　
      <strong>六大题型：</strong>一、名解(15分/5题) · 二、判断(10分/10题) · 三、填空(20分/10空) · 四、选择(15分/1–5单选+6–10多选) · 五、简答(25分/5题) · 六、论述(15分/1题)
    </div>
    <div class="round-checks">
      <span>${chk(true)}一轮通背过关</span>
      <span>${chk(true)}二轮遮词默写</span>
      <span>${chk(true)}三轮考前查漏</span>
    </div>
  </section>

  <div class="toc-grid">
    <div class="toc-box"><strong>第一篇｜全六章核心高频主干精背</strong><br />系统梳理第 1–6 章主干机理、双电层图解、高岭/蒙脱及迁移对照表</div>
    <div class="toc-box"><strong>第二篇｜高频必背名词解释精选（${CONCEPT_DEFINITIONS.length} 条）</strong><br />双栏舒朗排版，2–3 句规范教材定义直击 15 分名词解释</div>
    <div class="toc-box"><strong>第三篇｜核心公式、精准数字、六序与六辨</strong><br />11 个公式、16 组高频阈值、6 大排序与 6 组易混辨析专攻 45 分客观题</div>
    <div class="toc-box"><strong>第四篇｜期末压轴简答与论述核心框架（8 题）</strong><br />高度凝练 8 道高频母题踩分逻辑链，直攻 40 分主观压轴题</div>
  </div>

  <!-- 第一篇 -->
  <h2 class="part-title">第一篇　全 6 章核心高频主干精背</h2>
  <p class="part-desc">各章要点一次精讲到位、不跨篇机械重复；建议配合左侧复选框逐条口述下划线关键词并打勾。</p>
  ${part1Html}

  <!-- 第二篇 -->
  <h2 class="part-title page-break-soft">第二篇　高频必背名词解释精选（${CONCEPT_DEFINITIONS.length} 条 · 专攻 15 分名解）</h2>
  <p class="part-desc">覆盖全六章高频考纲词条；复习时可用白纸遮住右侧定义，仅看加粗名词口述并核对下划线采分要点。</p>
  <div class="concept-grid">${part2Html}</div>

  <!-- 第三篇 -->
  <h2 class="part-title page-break-soft">第三篇　核心公式、精准数字、六大排序序列与六大易混辨析（专攻 45 分填选判）</h2>

  <div class="table-caption">3.1 高频核心公式总表（11 个，含单位与易错提醒）</div>
  <table class="bw-table">
    <thead>
      <tr>
        <th style="width:5%;text-align:center">序</th>
        <th style="width:8%">章节</th>
        <th style="width:21%">公式名称</th>
        <th style="width:25%">表达式</th>
        <th>物理意义与防错要点</th>
      </tr>
    </thead>
    <tbody>${formulaRowsHtml}</tbody>
  </table>

  <div class="table-caption">3.2 高频精准数字与阈值速查表（16 组）</div>
  <table class="bw-table">
    <thead>
      <tr><th style="width:24%">指标 / 阈值项目</th><th style="width:26%">精准数值</th><th style="width:24%">指标 / 阈值项目</th><th>精准数值</th></tr>
    </thead>
    <tbody>
      <tr><td>成土 1 cm 所需自然时间</td><td><strong>约 300 年或更长</strong></td><td>有机质平均含碳 / 换算系数</td><td><strong>58%</strong> / SOM = SOC × <strong>1.724</strong></td></tr>
      <tr><td>理想土壤三相体积比</td><td>固 <strong>50%</strong>（矿40+有10）/ 液20–30 / 气20–30</td><td>微生物分解 C/N 临界比</td><td><strong>25 : 1</strong>（&lt;25 矿化，&gt;25 固氮）</td></tr>
      <tr><td>国际制黏粒 / 粉粒 / 砂粒</td><td>黏 &lt;0.002 / 粉 0.002–0.02 / 砂 0.02–2 mm</td><td>腐殖质占有机质比例</td><td><strong>85%–90%</strong>（CEC 150–500）</td></tr>
      <tr><td>团粒直径 / 微团粒直径</td><td><strong>0.25–10 mm</strong> / &lt; 0.25 mm</td><td>磷在土壤中的移动距离</td><td>通常 <strong>≤ 6 mm</strong>（根系接触 1%–3%）</td></tr>
      <tr><td>土粒密度默认 PD / 容重 BD</td><td><strong>2.65 g/cm³</strong> / 1.0–1.8 g/cm³</td><td>2:1 孔穴 / K⁺ / NH₄⁺ 半径</td><td><strong>0.140</strong> / 0.133 / 0.143 nm</td></tr>
      <tr><td>砂土 vs 黏土总孔隙度</td><td>砂土 30%–40% / 黏土 45%–60%</td><td>碱化土 / 碱土 ESP 阈值</td><td>碱化土 <strong>≥ 5%</strong> / 碱土 <strong>≥ 15%</strong></td></tr>
      <tr><td>凋萎含水量对应水吸力</td><td>约 <strong>1.5 MPa</strong>（有效水下限）</td><td>世界土壤日 / “土十条”年份</td><td><strong>12 月 5 日</strong> / <strong>2016 年</strong></td></tr>
      <tr><td>土壤胶体粒径界限</td><td><strong>d &lt; 2 μm</strong>（至少一轴 &lt; 100 nm）</td><td>2014 公报总点位 / 耕地超标率</td><td><strong>16.1%</strong> / <strong>19.4%</strong>（Cd 7.0% 居首）</td></tr>
    </tbody>
  </table>

  <div class="table-caption">3.3 六大必背排序序列</div>
  <div class="seq-box">
    <div><strong>① 阳离子凝聚胶体能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; NH₄⁺ &gt; K⁺ &gt; Na⁺</strong>（Ca²⁺ 促水稳性团聚，Na⁺ 促分散碱化）</div>
    <div><strong>② 阳离子交换吸附能力序：</strong><strong class="kw-u">Fe³⁺ &gt; Al³⁺ &gt; H⁺ &gt; Ca²⁺ &gt; Mg²⁺ &gt; K⁺、NH₄⁺ &gt; Na⁺</strong>（H⁺ 水化半径最小、易近胶核、排在 Ca²⁺ 前）</div>
    <div><strong>③ 三大养分土壤移动性序：</strong><strong class="kw-u">NO₃⁻ &gt; K &gt; P</strong>（P 极易被铁铝/钙固定、移动 ≤ 6 mm，宜集中条施穴施）</div>
    <div><strong>④ 2:1 黏土矿物晶格固定钾序：</strong><strong class="kw-u">蛭石 &gt; 拜来石 &gt; 伊利石 &gt; 蒙脱石</strong></div>
    <div><strong>⑤ 东部湿润区纬度地带性（北→南，热量主导）：</strong>棕色针叶林土 → 暗棕壤 → 棕壤 → 黄棕壤 → 红壤/黄壤 → 赤红壤 → 砖红壤</div>
    <div><strong>⑥ 北方温带经度地带性（东→西，湿度主导）：</strong>暗棕壤 → 黑土 → 黑钙土 → 栗钙土 → 灰钙土 → 灰漠土 → 灰棕漠土</div>
  </div>

  <div class="table-caption">3.4 六大高频易混概念核心辨析（与 3.2 高岭/蒙脱互补不重）</div>
  <table class="bw-table">
    <thead>
      <tr><th style="width:20%">易混概念组</th><th style="width:40%">前者核心要点</th><th style="width:40%">后者核心要点</th></tr>
    </thead>
    <tbody>${compareRowsHtml}</tbody>
  </table>

  <!-- 第四篇 -->
  <h2 class="part-title page-break-soft">第四篇　期末压轴简答与论述核心答题框架（8 道母题 · 专攻 40 分大题）</h2>
  <p class="part-desc">按“要点编号 + 核心采分词”直接背诵即可搭建完整高分答案骨架。</p>
  ${part4Html}

  <div class="doc-end">——— 《基础土壤学》2026 期末高频知识点精背手册结束 · 祝考试顺利 ———</div>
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

// 运行 5 重强制质量门禁（用 Unicode 转义避免脚本源码本身自触发扫描）
function runQualityGates(chapters, html, pdfPath) {
  // 门禁 1：校验 ch1.ts - ch6.ts 全部成功解析且结构完整
  if (chapters.length !== 6) {
    throw new Error(`门禁 1 失败：预期加载 6 章数据，实际为 ${chapters.length}`);
  }
  const totalKps = chapters.reduce(
    (sum, c) => sum + c.sections.reduce((s, sec) => s + sec.points.length, 0),
    0,
  );
  const totalBlanks = chapters.reduce((sum, c) => sum + c.blanks.length, 0);
  if (totalKps < 100 || totalBlanks < 50) {
    throw new Error(`门禁 1 失败：知识点 (${totalKps}) 或问答 (${totalBlanks}) 数量异常`);
  }

  // 门禁 2：真实页数必须落在 10–18 页（目标 12–16 页）
  const rawPdf = fs.readFileSync(pdfPath).toString('latin1');
  const counts = [...rawPdf.matchAll(/\/Count\s+(\d+)/g)].map((m) => Number(m[1]));
  const pages = counts.length > 0 ? Math.max(...counts) : 0;
  if (pages < 10 || pages > 18) {
    throw new Error(`门禁 2 失败：真实 PDF 页数为 ${pages} 页，超出 10–18 页约束（目标 12–16 页）`);
  }

  // 门禁 3：未解析 ** 标记残留 === 0
  const rawStars = (html.match(/\*\*/g) || []).length;
  if (rawStars > 0) {
    throw new Error(`门禁 3 失败：检测到未解析的 ** 标记 ${rawStars} 处`);
  }

  // 门禁 4：品牌词残留 === 0
  const brandRe = new RegExp('claud' + 'e|anthr' + 'opic', 'gi');
  const brandHits = (html.match(brandRe) || []).length;
  if (brandHits > 0) {
    throw new Error(`门禁 4 失败：检测到品牌残留词 ${brandHits} 处`);
  }

  // 门禁 5：未校对草稿词与排版元评论正则命中 === 0（大小写敏感匹配 \bCao\b，大小写不敏感匹配英文缩略语）
  const pptRe = new RegExp('p\\u0070t', 'gi');
  const metaPattern = new RegExp(
    [
      '\\u7559\\u767d',
      '\\u7559\\u7a7a',
      '\\u7a7a\\u767d\\u5904',
      '\\u6807\\u9898\\u4e0b\\u65b9',
      '\\u4ec5\\u4f5c',
      '\\u4ec5\\u5217',
      '\\u4ec5\\u5c55\\u793a',
      '\\u4ec5\\u7ed9\\u51fa',
      '\\u4ec5\\u653e',
      '\\u4ec5\\u5370',
      '\\u4ec5\\u6807',
      '\\u672a\\u5c55\\u5f00',
      '\\u672a\\u5199',
      '\\u672a\\u7ed9\\u51fa',
      '\\u672a\\u4f5c\\u89e3\\u91ca',
      '\\u672a\\u8bf4\\u660e',
      '\\u65e0\\u6587\\u5b57',
      '\\u539f\\u4ef6',
      '\\u539f\\u8868',
      '\\u539f\\u56fe',
      '\\u539f\\u6587',
      '\\u5370\\u4f5c',
      '\\u8bef\\u5370',
      '\\u5370\\u5237',
      '\\u7b14\\u8bef',
      '\\u524d\\u540e\\u5012\\u7f6e',
      '\\u7bad\\u5934\\u5904',
      '\\u8865\\u5168\\u8bb2\\u4e49',
      '\\u8865\\u5168\\u7b2c',
      '\\u8865\\u5168\\u539f',
      '\\u8bb2\\u4e49',
      '\\u6458\\u81ea\\u7b2c',
      '\\u6574\\u7406\\u81ea\\u7b2c',
      '\\u8bfe\\u4ef6',
      '\\bCao\\b',
      'SOCx1',
      '\\u6709\\u56fa\\u6db2\\u6c14',
      '\\u5bf9\\u5e94\\s*[1-5](?!\\d)',
      '\\u5065\\u5eb7\\u884c\\u4e3a',
      '\\u8bfe\\u5802\\u539f\\u7248',
      '\\u539f\\u7248\\u91cd\\u70b9',
      '\\u8001\\u5e08\\u8bfe\\u5802\\u539f\\u8bdd',
    ].join('|'),
    'g',
  );
  const badHits = [...(html.match(pptRe) || []), ...(html.match(metaPattern) || [])];
  if (badHits.length > 0) {
    throw new Error(`门禁 5 失败：检测到元评论或未校对草稿字样: ${JSON.stringify(badHits.slice(0, 10))}`);
  }

  return { totalKps, totalBlanks, pages };
}

function main() {
  const browserExe = findBrowserExecutable();
  const chapters = [1, 2, 3, 4, 5, 6].map(loadChapter);
  fs.mkdirSync(exportDir, { recursive: true });

  const html = buildHtml();
  const tmpHtml = path.join(exportDir, '_tmp_notes_bw.html');
  const outPdf = path.join(exportDir, '2026基础土壤学_知识点背诵手册_黑白打印版.pdf');

  fs.writeFileSync(tmpHtml, html, 'utf8');
  try {
    renderPdf(browserExe, tmpHtml, outPdf);
    const size = fs.statSync(outPdf).size;
    const stats = runQualityGates(chapters, html, outPdf);
    console.log(`已生成: ${outPdf}`);
    console.log(`大小: ${(size / 1024).toFixed(1)} KB | 真实页数: ${stats.pages} 页`);
    console.log(
      `5重门禁全部通过: ch1-6已校验(知识点=${stats.totalKps}, 问答=${stats.totalBlanks}) | 页数=${stats.pages}(10-18) | **残留=0 | BrandHits=0 | 元评论与草稿残留=0`,
    );
  } finally {
    if (!process.argv.includes('--keep-html') && fs.existsSync(tmpHtml)) {
      fs.unlinkSync(tmpHtml);
    }
  }
}

main();
