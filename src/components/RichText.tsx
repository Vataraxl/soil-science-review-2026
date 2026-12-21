import React, { useEffect, useState } from 'react';

export interface RichTextProps {
  text: string;
  cloze?: boolean;
  className?: string;
}

// 精准匹配土壤学常见化学式、离子与常用物理单位指数，避免误伤章节编号或土壤发生层（如 A1、B2、P1）
const CHEM_TOKEN_PATTERN =
  /\((?:NH4|OH|NO3|PO4|SO4|CO3|NH2)\)\d+|\b(?:H2O|CO2|O2|N2|NH3|N2O|NO2|CH4|H2S|SiO2|Al2O3|Fe2O3|Fe3O4|CaCO3|MgCO3|Na2CO3|NaHCO3|CaSO4|Na2SO4|CaCl2|H2CO3|H2SO4|HNO3|H3PO4|P2O5|K2O|Na2O|MgO|CaO|MnO2|FeS2|KCl|NH4NO3|Si2O5|CaHPO4|Ca3\(PO4\)2|Ca\(H2PO4\)2|Ca\(OH\)2|Al\(OH\)3|Fe\(OH\)3|Fe\(OH\)2|NH4\+|H3O\+|NO3-|NO2-|HCO3-|HSO4-|H2PO4-|HPO42-|HPO4\^2-|PO43-|PO4\^3-|CO32-|CO3\^2-|SO42-|SO4\^2-|SiO32-|SiO44-|Ca2\+|Mg2\+|Fe2\+|Fe3\+|Al3\+|Mn2\+|Cu2\+|Zn2\+|Na\+|K\+|H\+|Li\+|OH-|Cl-|F-|S2-|e-|R-COO-|R-NH3\+|cm3|cm2|dm3|mm3|mm2|m3|m2|hm2)\b|(?:NH4|H3O|Ca|Mg|Fe|Al|Mn|Cu|Zn|Na|K|Li|H)\d*[+-](?=[\s，。；、：（）()\]/]|$)|(?:NO3|NO2|HCO3|HSO4|H2PO4|HPO4|PO4|CO3|SO4|OH|Cl|F|S)\d*-(?=[\s，。；、：（）()\]/]|$)/g;

/**
 * 将单个化学分子/离子/单位符号渲染为带规范上下标的 JSX 片段
 */
function formatChemicalToken(token: string, keyPrefix: string): React.ReactNode {
  // 常见物理面积体积单位上标
  if (/^(?:cm|dm|mm|hm|m)[23]$/.test(token)) {
    const unit = token.slice(0, -1);
    const exp = token.slice(-1);
    return (
      <span key={keyPrefix} className="chem-formula">
        {unit}
        <sup>{exp}</sup>
      </span>
    );
  }

  // 拆解化学电荷后缀，例如 Ca2+, Fe3+, SO4^2-, SO42-, NO3-, NH4+
  let formulaBody = token;
  let chargeSup = '';

  const caretCharge = token.match(/^(.+?)\^(\d*[+-])$/);
  if (caretCharge) {
    formulaBody = caretCharge[1];
    chargeSup = caretCharge[2];
  } else {
    // 专门处理多原子离子结尾电荷（如 CO32-, SO42-, PO43-, HPO42-, S2-, Ca2+, Fe3+, Al3+）
    const polyCharge = token.match(
      /^(CO3|SO4|HPO4|PO4|SiO3|SiO4)(\d+[+-])$/,
    );
    if (polyCharge) {
      formulaBody = polyCharge[1];
      chargeSup = polyCharge[2];
    } else {
      const ionCharge = token.match(/^([A-Za-z0-9()]+?)(\d*[+-])$/);
      if (ionCharge && !/^(?:R-COO|R-NH3)$/.test(ionCharge[1])) {
        formulaBody = ionCharge[1];
        chargeSup = ionCharge[2];
      } else if (token === 'R-COO-') {
        formulaBody = 'R-COO';
        chargeSup = '-';
      } else if (token === 'R-NH3+') {
        formulaBody = 'R-NH3';
        chargeSup = '+';
      }
    }
  }

  // 将主体中的原子数量数字转为下标（例如 H2O -> H₂O, (NH4)2 -> (NH₄)₂）
  const bodyParts: React.ReactNode[] = [];
  let cursor = 0;
  const subRegex = /([A-Za-z)])(\d+)/g;
  let m: RegExpExecArray | null;
  let partIdx = 0;

  while ((m = subRegex.exec(formulaBody)) !== null) {
    if (m.index > cursor) {
      bodyParts.push(formulaBody.slice(cursor, m.index));
    }
    bodyParts.push(m[1]);
    bodyParts.push(<sub key={`${keyPrefix}-sub-${partIdx++}`}>{m[2]}</sub>);
    cursor = m.index + m[0].length;
  }
  if (cursor < formulaBody.length) {
    bodyParts.push(formulaBody.slice(cursor));
  }

  return (
    <span key={keyPrefix} className="chem-formula">
      {bodyParts}
      {chargeSup ? <sup>{chargeSup}</sup> : null}
    </span>
  );
}

/**
 * 渲染不含 ** 标记的纯文本片段（保留换行与化学上下标）
 */
function renderChemicalText(segment: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;
  CHEM_TOKEN_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = CHEM_TOKEN_PATTERN.exec(segment)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(segment.slice(lastIndex, match.index));
    }
    nodes.push(formatChemicalToken(match[0], `${keyPrefix}-c-${matchIndex++}`));
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < segment.length) {
    nodes.push(segment.slice(lastIndex));
  }

  return nodes;
}

/**
 * 富文本组件：
 * 1. 支持 `**关键术语**` 在常规模式下加粗高亮；
 * 2. 在 `cloze={true}` 模式下将 `**关键术语**` 渲染为可点击翻开的遮罩胶囊；
 * 3. 自动排版土壤学常用化学分子式、离子电荷及面积体积指数。
 */
export const RichText: React.FC<RichTextProps> = ({ text, cloze = false, className }) => {
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});

  // 文本或挖空开关切换时重置单条揭晓状态
  useEffect(() => {
    setRevealedMap({});
  }, [text, cloze]);

  if (!text) return null;

  const segments: React.ReactNode[] = [];
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let lastIdx = 0;
  let termIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = boldRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      segments.push(...renderChemicalText(text.slice(lastIdx, match.index), `txt-${lastIdx}`));
    }

    const termText = match[1];
    const currentTermIdx = termIdx++;

    if (cloze) {
      const isRevealed = Boolean(revealedMap[currentTermIdx]);
      const charCount = termText.replace(/\s+/g, '').length;
      const maskLabel = charCount <= 2 ? '思考·点击翻开' : `思考 ${charCount} 字·点击翻开`;

      segments.push(
        <button
          key={`cloze-${currentTermIdx}`}
          type="button"
          className={`rich-cloze-pill${isRevealed ? ' revealed' : ''}`}
          title={isRevealed ? '点击重新遮盖' : '点击揭示核心术语'}
          onClick={(e) => {
            e.stopPropagation();
            setRevealedMap((prev) => ({
              ...prev,
              [currentTermIdx]: !prev[currentTermIdx],
            }));
          }}
        >
          {isRevealed ? renderChemicalText(termText, `rev-${currentTermIdx}`) : maskLabel}
        </button>,
      );
    } else {
      segments.push(
        <strong key={`term-${currentTermIdx}`} className="rich-term">
          {renderChemicalText(termText, `bold-${currentTermIdx}`)}
        </strong>,
      );
    }

    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    segments.push(...renderChemicalText(text.slice(lastIdx), `tail-${lastIdx}`));
  }

  return (
    <span className={className} style={{ whiteSpace: 'pre-line' }}>
      {segments}
    </span>
  );
};

export default RichText;
