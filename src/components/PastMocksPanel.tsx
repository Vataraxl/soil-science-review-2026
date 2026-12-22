import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { pastMockPapers } from '../data';
import { PastMockQuestion, PastMockQuestionType } from '../data/pastMocks';
import { ChapterId, MistakeRecord } from '../types/soil';
import RichText from './RichText';

export interface PastMocksPanelProps {
  onRecordMistake?: (item: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>) => void;
}

type PaperScope = 'all' | 'P1' | 'P2';
type TypeFilter = 'all' | PastMockQuestionType;

const TYPE_LABELS: Record<PastMockQuestionType, string> = {
  term: '名词解释',
  fill: '填空题',
  short: '简答题',
  essay: '论述题',
};

const CHAPTER_LABELS: Record<ChapterId, string> = {
  ch1: '第1章·绪论',
  ch2: '第2章·物理性质',
  ch3: '第3章·胶体与化学',
  ch4: '第4章·生物与养分',
  ch5: '第5章·形成与分类',
  ch6: '第6章·质量与退化',
};

const SUB_SUP_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
};

function normalizeText(raw: string): string {
  return raw
    .replace(/[₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => SUB_SUP_MAP[ch] ?? ch)
    .replace(/\*\*/g, '')
    .replace(/[–—]/g, '-')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function matchSingleFill(input: string, expectedRaw: string): boolean {
  const normInput = normalizeText(input);
  if (!normInput) return false;
  return expectedRaw
    .split(/[｜|]/)
    .map((s) => normalizeText(s))
    .filter(Boolean)
    .includes(normInput);
}

function checkFillAnswers(inputs: string[], expectedList: string[], unordered?: boolean) {
  const count = expectedList.length;
  const results: boolean[] = Array(count).fill(false);

  if (!unordered) {
    for (let i = 0; i < count; i++) {
      results[i] = matchSingleFill(inputs[i] ?? '', expectedList[i]);
    }
  } else {
    const used = new Set<number>();
    for (let i = 0; i < count; i++) {
      const val = inputs[i] ?? '';
      for (let j = 0; j < count; j++) {
        if (!used.has(j) && matchSingleFill(val, expectedList[j])) {
          results[i] = true;
          used.add(j);
          break;
        }
      }
    }
  }

  const matchedCount = results.filter(Boolean).length;
  return { results, matchedCount, total: count, allCorrect: matchedCount === count };
}

function evaluateKeywords(answer: string, keywords: string[]) {
  const normAns = normalizeText(answer);
  const matched: string[] = [];
  const missed: string[] = [];
  for (const kw of keywords) {
    const normKw = normalizeText(kw);
    if (normKw && normAns.includes(normKw)) {
      matched.push(kw);
    } else {
      missed.push(kw);
    }
  }
  return { matched, missed };
}

function formatPrimaryAnswer(expectedRaw: string): string {
  return expectedRaw.split(/[｜|]/)[0] ?? expectedRaw;
}

/**
 * 历年模拟题精编（2合1 · 78 题）练习与背诵面板：
 * 支持分卷/合卷切换、题型筛选、检索、全部遮罩/展开答案、填空即时判分、主观题采分关键词扫描与一键加入错题本。
 */
export const PastMocksPanel: React.FC<PastMocksPanelProps> = ({ onRecordMistake }) => {
  const [paperScope, setPaperScope] = useState<PaperScope>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [globalRevealAll, setGlobalRevealAll] = useState<boolean>(false);
  const [cardRevealMap, setCardRevealMap] = useState<Record<string, boolean>>({});

  const [fillDrafts, setFillDrafts] = useState<Record<string, string[]>>({});
  const [fillChecked, setFillChecked] = useState<Record<string, boolean>>({});
  const [textDrafts, setTextDrafts] = useState<Record<string, string>>({});
  const [mistakeAdded, setMistakeAdded] = useState<Record<string, boolean>>({});

  const combinedItems = useMemo(() => {
    const out: Array<{
      paperId: 'P1' | 'P2';
      paperShort: string;
      typeSeq: number;
      q: PastMockQuestion;
    }> = [];

    for (const paper of pastMockPapers) {
      const counters: Record<PastMockQuestionType, number> = {
        term: 0,
        fill: 0,
        short: 0,
        essay: 0,
      };
      for (const q of paper.questions) {
        counters[q.type] += 1;
        out.push({
          paperId: paper.id,
          paperShort: paper.shortTitle,
          typeSeq: counters[q.type],
          q,
        });
      }
    }
    return out;
  }, []);

  const totalCount = combinedItems.length;
  const p1Count = pastMockPapers[0]?.questions.length ?? 0;
  const p2Count = pastMockPapers[1]?.questions.length ?? 0;

  const filteredItems = useMemo(() => {
    const qText = searchText.trim().toLowerCase();
    return combinedItems.filter((item) => {
      if (paperScope !== 'all' && item.paperId !== paperScope) return false;
      if (typeFilter !== 'all' && item.q.type !== typeFilter) return false;
      if (!qText) return true;
      return (
        item.q.stem.toLowerCase().includes(qText) ||
        item.q.referenceAnswer.toLowerCase().includes(qText) ||
        item.q.keywords.some((kw) => kw.toLowerCase().includes(qText)) ||
        (CHAPTER_LABELS[item.q.chapterId] ?? '').toLowerCase().includes(qText)
      );
    });
  }, [combinedItems, paperScope, typeFilter, searchText]);

  const handleToggleGlobalReveal = () => {
    setGlobalRevealAll((prev) => !prev);
    setCardRevealMap({});
  };

  const handleAddToMistakes = (item: (typeof combinedItems)[number]) => {
    if (!onRecordMistake) return;
    const { q, paperShort, typeSeq } = item;
    const userFill = fillDrafts[q.id];
    const userText = textDrafts[q.id];
    const yourAnswer =
      q.type === 'fill'
        ? (userFill ?? []).map((s) => s.trim() || '未填').join('；') || '未作答'
        : userText?.trim() || '主动加入错题本';
    const correctAnswer =
      q.type === 'fill'
        ? (q.fillAnswers ?? []).map(formatPrimaryAnswer).join('；')
        : q.referenceAnswer.replace(/\*\*/g, '');

    onRecordMistake({
      questionId: `past-${q.id}`,
      source: 'drill',
      chapterId: q.chapterId,
      stem: `【历年模拟·${paperShort} ${TYPE_LABELS[q.type]}#${typeSeq}】${q.stem}`,
      yourAnswer,
      correctAnswer,
      explanation: q.tip ? `${q.tip} 采分词：${q.keywords.join(' / ')}` : `采分词：${q.keywords.join(' / ')}`,
    });
    setMistakeAdded((prev) => ({ ...prev, [q.id]: true }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
      {/* 顶部控制与下载条 */}
      <section
        className="card-cream"
        style={{
          padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 22px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 min(100%, 300px)', minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-coral">
                <Sparkles size={13} />
                <span>2 合 1 题答合一精编</span>
              </span>
              <span className="badge badge-cream">
                共 {totalCount} 题（卷一 {p1Count} + 卷二 {p2Count}）
              </span>
              <span className="badge badge-teal">当前显示 {filteredItems.length} 题</span>
            </div>
            <h2 style={{ fontSize: 'clamp(19px, 2.8vw, 24px)', color: 'var(--color-ink)' }}>
              历年模拟题精编（已去重配全套规范答案）
            </h2>
            <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>
              支持逐空填空判分、主观题在线默写关键词采分扫描与一键加入错题本；也可下载黑白双面打印版 PDF 闭卷自测。
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href="./downloads/soil-past-mocks-2in1-2026.pdf"
              download="2026基础土壤学_历年模拟题精编_2合1含答案.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              <Download size={14} />
              <span>下载 2合1 黑白 PDF</span>
            </a>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleToggleGlobalReveal}
            >
              {globalRevealAll ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{globalRevealAll ? '全部遮罩答案' : '全部展开答案'}</span>
            </button>
          </div>
        </div>

        {/* 分卷切换 */}
        <div className="scroll-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(
            [
              { id: 'all', label: `两卷合一（${totalCount} 题）` },
              { id: 'P1', label: `历年模拟卷（一）（${p1Count} 题）` },
              { id: 'P2', label: `历年模拟卷（二）（${p2Count} 题）` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`btn btn-sm ${paperScope === opt.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPaperScope(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 题型筛选与搜索 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div className="scroll-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', maxWidth: '100%' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>题型：</span>
            <button
              type="button"
              className={`tab-pill${typeFilter === 'all' ? ' active' : ''}`}
              onClick={() => setTypeFilter('all')}
            >
              全部 ({paperScope === 'P1' ? p1Count : paperScope === 'P2' ? p2Count : totalCount})
            </button>
            {(Object.keys(TYPE_LABELS) as PastMockQuestionType[]).map((tk) => (
              <button
                key={tk}
                type="button"
                className={`tab-pill${typeFilter === tk ? ' active' : ''}`}
                onClick={() => setTypeFilter(tk)}
              >
                {TYPE_LABELS[tk]}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', flex: '1 1 min(100%, 220px)', minWidth: 0 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              className="input-field"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="搜索题干、关键词或章节…"
              style={{ height: 36, paddingLeft: 32, paddingRight: searchText ? 30 : 12 }}
            />
            {searchText && (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => setSearchText('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 题目卡片列表 */}
      {filteredItems.length === 0 ? (
        <div className="card-canvas" style={{ padding: 28, textAlign: 'center', color: 'var(--color-muted)' }}>
          当前筛选条件下暂无题目，请尝试重置筛选或清空搜索词。
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredItems.map((item) => {
            const { q, paperShort, typeSeq } = item;
            const isOpen = q.id in cardRevealMap ? cardRevealMap[q.id] : globalRevealAll;
            const fillExpected = q.fillAnswers ?? [];
            const fillVals = fillDrafts[q.id] ?? [];
            const isFillChecked = Boolean(fillChecked[q.id]);
            const fillEval = q.type === 'fill' ? checkFillAnswers(fillVals, fillExpected, q.fillUnordered) : null;
            const userText = textDrafts[q.id] ?? '';
            const kwEval = q.type !== 'fill' ? evaluateKeywords(userText, q.keywords) : null;
            const isAdded = Boolean(mistakeAdded[q.id]);

            return (
              <article
                key={q.id}
                className="card-canvas"
                style={{
                  padding: 'clamp(14px, 3vw, 18px) clamp(14px, 3vw, 20px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge badge-cream">{paperShort}</span>
                    <span className="badge badge-amber">
                      {TYPE_LABELS[q.type]} #{typeSeq}
                    </span>
                    <span className="badge badge-cream">{CHAPTER_LABELS[q.chapterId] ?? q.chapterId}</span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {onRecordMistake && (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={
                          isAdded
                            ? {
                                backgroundColor: 'var(--color-success-soft)',
                                color: 'var(--color-success-deep)',
                              }
                            : undefined
                        }
                        onClick={() => handleAddToMistakes(item)}
                      >
                        {isAdded ? <Check size={13} /> : <BookmarkPlus size={13} />}
                        <span>{isAdded ? '已入错题本' : '加入错题本'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setCardRevealMap((prev) => ({
                          ...prev,
                          [q.id]: !isOpen,
                        }))
                      }
                    >
                      {isOpen ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{isOpen ? '隐藏答案' : '查看答案'}</span>
                    </button>
                  </div>
                </div>

                {/* 题干 */}
                <h3 style={{ fontSize: 16, lineHeight: 1.55, color: 'var(--color-ink)' }}>
                  {q.stem}
                </h3>

                {/* 交互区：填空逐空输入 / 主观题在线默写 */}
                {q.type === 'fill' && fillEval && (
                  <div
                    className="card-soft"
                    style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
                        gap: 8,
                      }}
                    >
                      {fillExpected.map((_, idx) => {
                        const val = fillVals[idx] ?? '';
                        const ok = isFillChecked ? fillEval.results[idx] : undefined;
                        return (
                          <input
                            key={idx}
                            type="text"
                            className="input-field"
                            value={val}
                            onChange={(e) => {
                              const nextArr = [...fillVals];
                              nextArr[idx] = e.target.value;
                              setFillDrafts((prev) => ({ ...prev, [q.id]: nextArr }));
                              setFillChecked((prev) => ({ ...prev, [q.id]: false }));
                            }}
                            placeholder={`第 ${idx + 1} 空答案`}
                            style={{
                              height: 36,
                              fontSize: 13,
                              borderColor:
                                ok === true
                                  ? 'var(--color-success)'
                                  : ok === false
                                    ? 'var(--color-error)'
                                    : undefined,
                            }}
                          />
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setFillChecked((prev) => ({ ...prev, [q.id]: true }))}
                      >
                        <Check size={13} />
                        <span>核对填空</span>
                      </button>

                      {(isFillChecked || fillVals.some((s) => s.trim())) && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => {
                            setFillDrafts((prev) => ({ ...prev, [q.id]: [] }));
                            setFillChecked((prev) => ({ ...prev, [q.id]: false }));
                          }}
                        >
                          <RotateCcw size={13} />
                          <span>清空</span>
                        </button>
                      )}

                      {isFillChecked && (
                        <span className={`badge ${fillEval.allCorrect ? 'badge-success' : 'badge-amber'}`}>
                          命中 {fillEval.matchedCount} / {fillEval.total} 空
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {q.type !== 'fill' && kwEval && (
                  <div
                    className="card-soft"
                    style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <textarea
                      className="textarea-field"
                      rows={q.type === 'essay' ? 3 : 2}
                      value={userText}
                      onChange={(e) => setTextDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="选填：在此输入或默写要点，实时检测采分关键词命中情况…"
                    />
                    {userText.trim() && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span className="badge badge-teal">
                          实时命中 {kwEval.matched.length} / {q.keywords.length} 词
                        </span>
                        {kwEval.matched.map((kw, i) => (
                          <span key={i} className="badge badge-success" style={{ fontSize: 11 }}>
                            ✓ {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 参考答案与采分词 */}
                {(isOpen || (q.type === 'fill' && isFillChecked)) && (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-surface-soft)',
                      borderLeft: '3px solid var(--color-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 14, lineHeight: 1.68, color: 'var(--color-body-strong)' }}>
                      <strong style={{ color: 'var(--color-primary-active)' }}>参考答案：</strong>
                      <RichText text={q.referenceAnswer} />
                    </div>

                    {q.keywords.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span style={{ fontSize: 12, color: 'var(--color-muted)', fontWeight: 600 }}>
                          采分关键词：
                        </span>
                        {q.keywords.map((kw, i) => (
                          <span key={i} className="badge badge-cream" style={{ fontSize: 11 }}>
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {q.tip && (
                      <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                        <strong>说明：</strong>
                        {q.tip}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PastMocksPanel;
