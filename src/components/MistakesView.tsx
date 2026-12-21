import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  X,
  XCircle,
} from 'lucide-react';
import { allChapters, compareDrills, examPapers, numberDrills } from '../data';
import {
  ChapterId,
  CompareDrillItem,
  ExamQuestion,
  MistakeRecord,
  NumberDrillItem,
  UserProgressState,
} from '../types/soil';
import RichText from './RichText';

export interface MistakesViewProps {
  progress: UserProgressState;
  onResolveMistake: (questionId: string) => void;
  onIncrementMistake: (questionId: string) => void;
}

type OriginalQuestionRef =
  | { kind: 'number'; item: NumberDrillItem }
  | { kind: 'compare'; item: CompareDrillItem }
  | { kind: 'exam'; item: ExamQuestion };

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

function normalizeVal(raw: string): string {
  return raw
    .replace(/[₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => SUB_SUP_MAP[ch] ?? ch)
    .replace(/\*\*/g, '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function matchFillVal(userInput: string, expectedRaw: string): boolean {
  const normUser = normalizeVal(userInput);
  if (!normUser) return false;
  const pipeCandidates = expectedRaw
    .split(/[｜|]/)
    .map((s) => normalizeVal(s))
    .filter(Boolean);
  if (pipeCandidates.includes(normUser)) return true;
  if (expectedRaw.includes('/') && !/c\/n/i.test(expectedRaw)) {
    const slashCandidates = expectedRaw
      .split('/')
      .map((s) => normalizeVal(s))
      .filter(Boolean);
    if (slashCandidates.includes(normUser)) return true;
  }
  return normUser === normalizeVal(expectedRaw);
}

/**
 * 错题本与原地重练工作台：
 * 1. 自动汇聚闪电战与仿真考场答错/收藏题目，支持按章节、来源筛选与按错误次数排序；
 * 2. 支持展开完整解析，并智能关联原题交互选项进行原地重练自测；
 * 3. 提供「已攻克移出」与「再错一次 +1」精准追踪薄弱点。
 */
export const MistakesView: React.FC<MistakesViewProps> = ({
  progress,
  onResolveMistake,
  onIncrementMistake,
}) => {
  const [chapterFilter, setChapterFilter] = useState<ChapterId | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'exam' | 'drill'>('all');
  const [sortBy, setSortBy] = useState<'count' | 'recent'>('count');
  const [searchText, setSearchText] = useState<string>('');

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [practiceOpenIds, setPracticeOpenIds] = useState<Record<string, boolean>>({});

  // 原地重练单题临时状态
  const [retrySelection, setRetrySelection] = useState<
    Record<string, number | boolean | 'A' | 'B' | number[] | string[]>
  >({});
  const [retryResult, setRetryResult] = useState<Record<string, 'correct' | 'wrong' | null>>({});

  const chapterShortMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ch of allChapters) {
      map[ch.id] = `第${ch.number}章 · ${ch.shortTitle}`;
    }
    return map;
  }, []);

  // 建立原题索引，支持原地直接重做客观原题
  const originalLookup = useMemo(() => {
    const map = new Map<string, OriginalQuestionRef>();
    for (const d of numberDrills) {
      map.set(d.id, { kind: 'number', item: d });
    }
    for (const c of compareDrills) {
      map.set(c.id, { kind: 'compare', item: c });
    }
    for (const paper of examPapers) {
      for (const q of paper.questions) {
        map.set(q.id, { kind: 'exam', item: q });
      }
    }
    return map;
  }, []);

  const allMistakes = useMemo(
    () => Object.values(progress.mistakes),
    [progress.mistakes],
  );

  const filteredMistakes = useMemo<MistakeRecord[]>(() => {
    const q = searchText.trim().toLowerCase();
    return allMistakes
      .filter((m) => {
        if (chapterFilter !== 'all' && m.chapterId !== chapterFilter) return false;
        if (sourceFilter !== 'all' && m.source !== sourceFilter) return false;
        if (!q) return true;
        return (
          m.stem.toLowerCase().includes(q) ||
          m.correctAnswer.toLowerCase().includes(q) ||
          m.explanation.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'count') {
          return b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt;
        }
        return b.lastWrongAt - a.lastWrongAt || b.wrongCount - a.wrongCount;
      });
  }, [allMistakes, chapterFilter, sourceFilter, sortBy, searchText]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const togglePractice = (id: string) => {
    setPracticeOpenIds((prev) => {
      const nextOpen = !prev[id];
      if (!nextOpen) {
        setRetryResult((r) => ({ ...r, [id]: null }));
      }
      return { ...prev, [id]: nextOpen };
    });
  };

  const resetRetry = (id: string) => {
    setRetrySelection((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setRetryResult((prev) => ({ ...prev, [id]: null }));
  };

  const renderInPlacePractice = (m: MistakeRecord, orig?: OriginalQuestionRef) => {
    const res = retryResult[m.questionId];

    if (orig?.kind === 'number') {
      const item = orig.item;
      const chosen = retrySelection[m.questionId] as number | undefined;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
            原地重新作答（精准数值题）：
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
              gap: 8,
            }}
          >
            {item.options.map((opt, idx) => {
              const isChosen = chosen === idx;
              const isRight = idx === item.answerIndex;
              let border = 'var(--border-hairline)';
              let bg = 'var(--bg-canvas)';
              if (res) {
                if (isRight) {
                  border = 'var(--color-success)';
                  bg = 'var(--color-success-soft)';
                } else if (isChosen) {
                  border = 'var(--color-error)';
                  bg = 'var(--color-error-soft)';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(res)}
                  onClick={() => {
                    setRetrySelection((p) => ({ ...p, [m.questionId]: idx }));
                    setRetryResult((p) => ({
                      ...p,
                      [m.questionId]: idx === item.answerIndex ? 'correct' : 'wrong',
                    }));
                  }}
                  style={{
                    textAlign: 'left',
                    minHeight: 44,
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${border}`,
                    backgroundColor: bg,
                    cursor: res ? 'default' : 'pointer',
                    fontSize: 13,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong>{String.fromCharCode(65 + idx)}.</strong> <RichText text={opt} />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (orig?.kind === 'compare') {
      const item = orig.item;
      const chosen = retrySelection[m.questionId] as 'A' | 'B' | undefined;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
            原地重新对决（{item.pairTitle}）：
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {(['A', 'B'] as const).map((side) => {
              const text = side === 'A' ? item.choiceA : item.choiceB;
              const isChosen = chosen === side;
              const isRight = item.answer === side;
              let border = 'var(--border-hairline)';
              let bg = 'var(--bg-canvas)';
              if (res) {
                if (isRight) {
                  border = 'var(--color-success)';
                  bg = 'var(--color-success-soft)';
                } else if (isChosen) {
                  border = 'var(--color-error)';
                  bg = 'var(--color-error-soft)';
                }
              }
              return (
                <button
                  key={side}
                  type="button"
                  disabled={Boolean(res)}
                  onClick={() => {
                    setRetrySelection((p) => ({ ...p, [m.questionId]: side }));
                    setRetryResult((p) => ({
                      ...p,
                      [m.questionId]: side === item.answer ? 'correct' : 'wrong',
                    }));
                  }}
                  style={{
                    flex: '1 1 min(100%, 200px)',
                    minWidth: 0,
                    minHeight: 44,
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${border}`,
                    backgroundColor: bg,
                    cursor: res ? 'default' : 'pointer',
                    fontSize: 13,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong>{side}.</strong> <RichText text={text} />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (orig?.kind === 'exam') {
      const q = orig.item;
      if (q.type === 'single' && q.options) {
        const chosen = retrySelection[m.questionId] as number | undefined;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
              原地重新作答（考场单选）：
            </div>
            {q.options.map((opt, idx) => {
              const isChosen = chosen === idx;
              const isRight = idx === (q.correctSingle ?? 0);
              let border = 'var(--border-hairline)';
              let bg = 'var(--bg-canvas)';
              if (res) {
                if (isRight) {
                  border = 'var(--color-success)';
                  bg = 'var(--color-success-soft)';
                } else if (isChosen) {
                  border = 'var(--color-error)';
                  bg = 'var(--color-error-soft)';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(res)}
                  onClick={() => {
                    setRetrySelection((p) => ({ ...p, [m.questionId]: idx }));
                    setRetryResult((p) => ({
                      ...p,
                      [m.questionId]: idx === (q.correctSingle ?? 0) ? 'correct' : 'wrong',
                    }));
                  }}
                  style={{
                    textAlign: 'left',
                    minHeight: 44,
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${border}`,
                    backgroundColor: bg,
                    cursor: res ? 'default' : 'pointer',
                    fontSize: 13,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong>{String.fromCharCode(65 + idx)}.</strong> <RichText text={opt} />
                </button>
              );
            })}
          </div>
        );
      }

      if (q.type === 'multi' && q.options) {
        const chosenArr = (retrySelection[m.questionId] as number[] | undefined) ?? [];
        const chosenSet = new Set(chosenArr);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
              原地重新作答（考场多选）：
            </div>
            {q.options.map((opt, idx) => {
              const selected = chosenSet.has(idx);
              const isRight = (q.correctMulti ?? []).includes(idx);
              let border = selected ? 'var(--color-primary)' : 'var(--border-hairline)';
              let bg = selected ? 'var(--color-primary-soft)' : 'var(--bg-canvas)';
              if (res) {
                if (isRight) {
                  border = 'var(--color-success)';
                  bg = 'var(--color-success-soft)';
                } else if (selected) {
                  border = 'var(--color-error)';
                  bg = 'var(--color-error-soft)';
                }
              }
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(res)}
                  onClick={() => {
                    const nextSet = new Set(chosenArr);
                    if (nextSet.has(idx)) nextSet.delete(idx);
                    else nextSet.add(idx);
                    setRetrySelection((p) => ({
                      ...p,
                      [m.questionId]: Array.from(nextSet).sort((a, b) => a - b),
                    }));
                  }}
                  style={{
                    textAlign: 'left',
                    minHeight: 44,
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${border}`,
                    backgroundColor: bg,
                    cursor: res ? 'default' : 'pointer',
                    fontSize: 13,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong>
                    [{selected ? '✓' : ' '}] {String.fromCharCode(65 + idx)}.
                  </strong>{' '}
                  <RichText text={opt} />
                </button>
              );
            })}
            {!res && (
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const target = [...(q.correctMulti ?? [])].sort((a, b) => a - b);
                    const sorted = [...chosenArr].sort((a, b) => a - b);
                    const ok =
                      sorted.length === target.length &&
                      sorted.every((v, i) => v === target[i]);
                    setRetryResult((p) => ({
                      ...p,
                      [m.questionId]: ok ? 'correct' : 'wrong',
                    }));
                  }}
                >
                  提交核对多选
                </button>
              </div>
            )}
          </div>
        );
      }

      if (q.type === 'judge') {
        const chosen = retrySelection[m.questionId] as boolean | undefined;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
              原地重新判断：
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { val: true, label: '✓ 正确' },
                { val: false, label: '✗ 错误' },
              ].map((opt) => {
                const isChosen = chosen === opt.val;
                const isRight = q.correctJudge === opt.val;
                let border = 'var(--border-hairline)';
                let bg = 'var(--bg-canvas)';
                if (res) {
                  if (isRight) {
                    border = 'var(--color-success)';
                    bg = 'var(--color-success-soft)';
                  } else if (isChosen) {
                    border = 'var(--color-error)';
                    bg = 'var(--color-error-soft)';
                  }
                }
                return (
                  <button
                    key={String(opt.val)}
                    type="button"
                    disabled={Boolean(res)}
                    onClick={() => {
                      setRetrySelection((p) => ({ ...p, [m.questionId]: opt.val }));
                      setRetryResult((p) => ({
                        ...p,
                        [m.questionId]: opt.val === Boolean(q.correctJudge) ? 'correct' : 'wrong',
                      }));
                    }}
                    style={{
                      minHeight: 44,
                      padding: '8px 18px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${border}`,
                      backgroundColor: bg,
                      cursor: res ? 'default' : 'pointer',
                      fontSize: 13,
                      color: 'var(--color-ink)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      if (q.type === 'fill') {
        const expectedList = q.correctFill ?? [''];
        const inputs = (retrySelection[m.questionId] as string[] | undefined) ?? [];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
              原地重新填空：
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
                gap: 8,
              }}
            >
              {expectedList.map((_, i) => (
                <input
                  key={i}
                  type="text"
                  className="input-field"
                  style={{ width: '100%' }}
                  disabled={Boolean(res)}
                  value={inputs[i] ?? ''}
                  placeholder={`第 ${i + 1} 空`}
                  onChange={(e) => {
                    const nextArr = [...inputs];
                    nextArr[i] = e.target.value;
                    setRetrySelection((p) => ({ ...p, [m.questionId]: nextArr }));
                  }}
                />
              ))}
            </div>
            {!res && (
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const allMatch = expectedList.every((exp, i) =>
                      matchFillVal(inputs[i] ?? '', exp),
                    );
                    setRetryResult((p) => ({
                      ...p,
                      [m.questionId]: allMatch ? 'correct' : 'wrong',
                    }));
                  }}
                >
                  核对填空
                </button>
              </div>
            )}
          </div>
        );
      }
    }

    // 兜底：无客观原题时提供口述/自测核对
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 13, color: 'var(--color-body)' }}>
          请先独立回忆答案要点，然后自行评估本次是否已完全掌握：
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            style={{
              backgroundColor: 'var(--color-success-soft)',
              color: 'var(--color-success-deep)',
            }}
            onClick={() => setRetryResult((p) => ({ ...p, [m.questionId]: 'correct' }))}
          >
            我已正确回忆
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            style={{
              backgroundColor: 'var(--color-error-soft)',
              color: 'var(--color-error-deep)',
            }}
            onClick={() => setRetryResult((p) => ({ ...p, [m.questionId]: 'wrong' }))}
          >
            仍未记牢
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      {/* 顶部错题概览与筛选栏 */}
      <section
        className="card-cream"
        style={{
          padding: 'clamp(14px, 3vw, 22px) clamp(14px, 3vw, 24px)',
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-error">
                <TriangleAlert size={13} />
                <span>考前清零重点</span>
              </span>
              <span className="badge badge-cream">
                当前待攻克错题 {allMistakes.length} 道
              </span>
            </div>
            <h1 style={{ fontSize: 28 }}>个人错题本与原地重练</h1>
            <p style={{ fontSize: 14, color: 'var(--color-muted)' }}>
              汇集闪电战与仿真考场中的失分题与收藏题，支持按错误次数优先排序、原地重新作答并逐题清零。
            </p>
          </div>
        </div>

        {/* 章节、来源与排序 */}
        <div
          className="scroll-pills"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>章节：</span>
          <button
            type="button"
            className={`tab-pill${chapterFilter === 'all' ? ' active' : ''}`}
            onClick={() => setChapterFilter('all')}
          >
            全部章节 ({allMistakes.length})
          </button>
          {allChapters.map((ch) => {
            const count = allMistakes.filter((m) => m.chapterId === ch.id).length;
            return (
              <button
                key={ch.id}
                type="button"
                className={`tab-pill${chapterFilter === ch.id ? ' active' : ''}`}
                onClick={() => setChapterFilter(ch.id)}
              >
                第{ch.number}章 ({count})
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            className="scroll-pills"
            style={{ display: 'flex', gap: 6, alignItems: 'center', maxWidth: '100%' }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>
              来源：
            </span>
            {(
              [
                { id: 'all', label: '全部来源' },
                { id: 'exam', label: '仿真考场' },
                { id: 'drill', label: '考前闪电战' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`tab-pill${sourceFilter === opt.id ? ' active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 13 }}
                onClick={() => setSourceFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSortBy((s) => (s === 'count' ? 'recent' : 'count'))}
          >
            <ArrowUpDown size={13} />
            <span>{sortBy === 'count' ? '排序：错误次数优先' : '排序：最近出错优先'}</span>
          </button>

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
              placeholder="搜索题干、正解或解析关键词…"
              style={{ height: 36, paddingLeft: 32, paddingRight: searchText ? 30 : 12 }}
            />
            {searchText && (
              <button
                type="button"
                aria-label="清空错题搜索"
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

      {/* 空状态 / 错题卡片列表 */}
      {allMistakes.length === 0 ? (
        <div
          className="card-canvas"
          style={{
            padding: '44px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <CheckCircle2 size={42} color="var(--color-success)" />
          <h2 style={{ fontSize: 24 }}>当前错题本已全部清零！</h2>
          <p style={{ fontSize: 14, color: 'var(--color-muted)', maxWidth: 460 }}>
            你在“考前闪电战”或“仿真考场”答错的题目，以及手动收藏的重点题都会自动出现在这里。
          </p>
        </div>
      ) : filteredMistakes.length === 0 ? (
        <div
          className="card-canvas"
          style={{
            padding: 36,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>
            当前筛选条件下没有匹配的错题记录。
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setChapterFilter('all');
              setSourceFilter('all');
              setSearchText('');
            }}
          >
            恢复显示全部错题
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredMistakes.map((m, idx) => {
            const isExpanded = Boolean(expandedIds[m.questionId]);
            const isPracticing = Boolean(practiceOpenIds[m.questionId]);
            const orig = originalLookup.get(m.questionId);
            const res = retryResult[m.questionId];

            return (
              <article
                key={m.questionId}
                className="card-canvas"
                style={{
                  padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 22px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  borderLeft:
                    m.wrongCount >= 3
                      ? '4px solid var(--color-error)'
                      : '4px solid var(--color-primary)',
                }}
              >
                {/* 头部徽章与时间 */}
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
                    <span className="badge badge-error">错误 {m.wrongCount} 次</span>
                    <span
                      className={`badge ${
                        m.source === 'exam' ? 'badge-coral-soft' : 'badge-amber'
                      }`}
                    >
                      {m.source === 'exam' ? '仿真考场' : '考前闪电战'}
                    </span>
                    <span className="badge badge-cream">
                      {chapterShortMap[m.chapterId] ?? m.chapterId}
                    </span>
                  </div>

                  <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                    最近记录：{new Date(m.lastWrongAt).toLocaleString('zh-CN')}
                  </span>
                </div>

                {/* 题干 */}
                <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.55 }}>
                  <span style={{ color: 'var(--color-primary)', marginRight: 6 }}>
                    #{idx + 1}
                  </span>
                  <RichText text={m.stem} />
                </div>

                {/* 操作按钮栏 */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isPracticing ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => togglePractice(m.questionId)}
                  >
                    <RefreshCw size={13} />
                    <span>{isPracticing ? '收起原地重练' : '原地重新练习'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => toggleExpand(m.questionId)}
                  >
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{isExpanded ? '收起解析与答案' : '展开完整解析'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    style={{
                      backgroundColor: 'var(--color-error-soft)',
                      color: 'var(--color-error-deep)',
                    }}
                    onClick={() => onIncrementMistake(m.questionId)}
                  >
                    <Plus size={13} />
                    <span>再错一次 +1</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    style={{
                      marginLeft: 'auto',
                      backgroundColor: 'var(--color-success-soft)',
                      color: 'var(--color-success-deep)',
                    }}
                    onClick={() => onResolveMistake(m.questionId)}
                  >
                    <Trash2 size={13} />
                    <span>已攻克移出</span>
                  </button>
                </div>

                {/* 原地重练交互区域 */}
                {isPracticing && (
                  <div
                    className="card-soft"
                    style={{
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    {renderInPlacePractice(m, orig)}

                    {res && (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor:
                            res === 'correct'
                              ? 'var(--color-success-soft)'
                              : 'var(--color-error-soft)',
                          color:
                            res === 'correct'
                              ? 'var(--color-success-deep)'
                              : 'var(--color-error-deep)',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          {res === 'correct' ? (
                            <>
                              <CheckCircle2 size={16} />
                              <span>这次答对了！若已彻底掌握，可直接移出错题本。</span>
                            </>
                          ) : (
                            <>
                              <XCircle size={16} />
                              <span>再次做错！建议查看下方解析并点击“再错一次 +1”。</span>
                            </>
                          )}
                        </span>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => resetRetry(m.questionId)}
                          >
                            再测一次
                          </button>
                          {res === 'correct' ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onResolveMistake(m.questionId)}
                            >
                              已攻克移出
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{
                                backgroundColor: 'var(--color-error)',
                                color: '#fff',
                              }}
                              onClick={() => onIncrementMistake(m.questionId)}
                            >
                              再错一次 +1
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 展开完整答案与讲义解析 */}
                {isExpanded && (
                  <div
                    className="card-soft"
                    style={{
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      fontSize: 14,
                    }}
                  >
                    <div style={{ color: 'var(--color-error-deep)' }}>
                      <strong>曾误答记录：</strong>
                      <RichText text={m.yourAnswer || '未作答'} />
                    </div>
                    <div style={{ color: 'var(--color-success-deep)' }}>
                      <strong>标准正确答案：</strong>
                      <RichText text={m.correctAnswer} />
                    </div>
                    <div style={{ color: 'var(--color-body-strong)', lineHeight: 1.65 }}>
                      <strong>完整讲义解析：</strong>
                      <RichText text={m.explanation} />
                    </div>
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

export default MistakesView;
