import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Flame,
  RotateCcw,
  Shuffle,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { allChapters, compareDrills, numberDrills } from '../data';
import {
  ChapterId,
  CompareDrillItem,
  MistakeRecord,
  NumberDrillItem,
  UserProgressState,
} from '../types/soil';
import RichText from './RichText';

export interface DrillsViewProps {
  progress: UserProgressState;
  onRecordMistake: (item: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>) => void;
}

type DrillMode = 'number' | 'compare';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 考前闪电战速刷训练：
 * 1. 精准数字与阈值速刷（粒径、水分常数、容重孔隙度、C/N比、换算系数等）；
 * 2. 易混概念对决（砂土vs黏土、容重vs比重、1:1 vs 2:1、活性酸vs潜性酸等）；
 * 3. 连击 Combo、即时解析，答错自动归入错题本并支持手动一键收藏。
 */
export const DrillsView: React.FC<DrillsViewProps> = ({ progress, onRecordMistake }) => {
  const [mode, setMode] = useState<DrillMode>('number');
  const [chapterFilter, setChapterFilter] = useState<ChapterId | 'all'>('all');
  const [shuffled, setShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);

  // 当前题目作答状态
  const [selectedOption, setSelectedOption] = useState<number | 'A' | 'B' | null>(null);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [answeredCount, setAnsweredCount] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [roundMistakeCount, setRoundMistakeCount] = useState<number>(0);
  const [manuallyBookmarked, setManuallyBookmarked] = useState<Record<string, boolean>>({});

  const chapterShortMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ch of allChapters) {
      map[ch.id] = `第${ch.number}章 · ${ch.shortTitle}`;
    }
    return map;
  }, []);

  // 按模式与章节过滤并生成题单
  const activeList = useMemo<Array<NumberDrillItem | CompareDrillItem>>(() => {
    const base: Array<NumberDrillItem | CompareDrillItem> =
      mode === 'number'
        ? numberDrills.filter((d) => chapterFilter === 'all' || d.chapterId === chapterFilter)
        : compareDrills.filter((d) => chapterFilter === 'all' || d.chapterId === chapterFilter);
    return shuffled ? shuffleArray(base) : base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, chapterFilter, shuffled, shuffleSeed]);

  // 切换模式或过滤条件时重置当前轮次指针
  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setFinished(false);
  }, [mode, chapterFilter, shuffled, shuffleSeed]);

  const currentItem = activeList[currentIdx];
  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const isAnswered = selectedOption !== null;
  const isCurrentCorrect = useMemo(() => {
    if (!currentItem || selectedOption === null) return false;
    if (mode === 'number') {
      return selectedOption === (currentItem as NumberDrillItem).answerIndex;
    }
    return selectedOption === (currentItem as CompareDrillItem).answer;
  }, [currentItem, selectedOption, mode]);

  const handleChooseNumberOption = (optIdx: number) => {
    if (!currentItem || selectedOption !== null || mode !== 'number') return;
    const item = currentItem as NumberDrillItem;
    setSelectedOption(optIdx);
    setAnsweredCount((n) => n + 1);

    if (optIdx === item.answerIndex) {
      setCorrectCount((n) => n + 1);
      setCombo((c) => {
        const next = c + 1;
        setBestCombo((b) => Math.max(b, next));
        return next;
      });
    } else {
      setCombo(0);
      setRoundMistakeCount((n) => n + 1);
      onRecordMistake({
        questionId: item.id,
        source: 'drill',
        chapterId: item.chapterId,
        kpId: item.kpId,
        stem: item.prompt,
        yourAnswer: item.options[optIdx] ?? '',
        correctAnswer: item.options[item.answerIndex] ?? '',
        explanation: item.explanation,
      });
    }
  };

  const handleChooseCompare = (choice: 'A' | 'B') => {
    if (!currentItem || selectedOption !== null || mode !== 'compare') return;
    const item = currentItem as CompareDrillItem;
    setSelectedOption(choice);
    setAnsweredCount((n) => n + 1);

    if (choice === item.answer) {
      setCorrectCount((n) => n + 1);
      setCombo((c) => {
        const next = c + 1;
        setBestCombo((b) => Math.max(b, next));
        return next;
      });
    } else {
      setCombo(0);
      setRoundMistakeCount((n) => n + 1);
      onRecordMistake({
        questionId: item.id,
        source: 'drill',
        chapterId: item.chapterId,
        kpId: item.kpId,
        stem: `[${item.pairTitle}] ${item.statement}`,
        yourAnswer: choice === 'A' ? item.choiceA : item.choiceB,
        correctAnswer: item.answer === 'A' ? item.choiceA : item.choiceB,
        explanation: item.explanation,
      });
    }
  };

  const handleBookmarkCurrent = () => {
    if (!currentItem) return;
    if (mode === 'number') {
      const item = currentItem as NumberDrillItem;
      const chosenText =
        typeof selectedOption === 'number'
          ? item.options[selectedOption]
          : '主动收藏入错题本重点复习';
      onRecordMistake({
        questionId: item.id,
        source: 'drill',
        chapterId: item.chapterId,
        kpId: item.kpId,
        stem: item.prompt,
        yourAnswer: chosenText,
        correctAnswer: item.options[item.answerIndex] ?? '',
        explanation: item.explanation,
      });
    } else {
      const item = currentItem as CompareDrillItem;
      const chosenText =
        selectedOption === 'A'
          ? item.choiceA
          : selectedOption === 'B'
            ? item.choiceB
            : '主动收藏入错题本重点复习';
      onRecordMistake({
        questionId: item.id,
        source: 'drill',
        chapterId: item.chapterId,
        kpId: item.kpId,
        stem: `[${item.pairTitle}] ${item.statement}`,
        yourAnswer: chosenText,
        correctAnswer: item.answer === 'A' ? item.choiceA : item.choiceB,
        explanation: item.explanation,
      });
    }
    setManuallyBookmarked((prev) => ({ ...prev, [currentItem.id]: true }));
  };

  const handleNext = () => {
    if (currentIdx + 1 >= activeList.length) {
      setFinished(true);
      setSelectedOption(null);
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
  };

  const handleRestartRound = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setFinished(false);
    setCombo(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setRoundMistakeCount(0);
    if (shuffled) {
      setShuffleSeed((s) => s + 1);
    }
  };

  const isInMistakeBook = currentItem
    ? Boolean(progress.mistakes[currentItem.id] || manuallyBookmarked[currentItem.id])
    : false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      {/* 顶部黑金连击看板与模式切换 */}
      <section
        className="card-dark"
        style={{
          padding: 'clamp(14px, 3vw, 22px) clamp(14px, 3vw, 24px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <span
              className="badge"
              style={{
                backgroundColor: 'var(--bg-surface-dark-elevated)',
                color: 'var(--color-primary)',
                border: '1px solid var(--border-dark)',
              }}
            >
              <Zap size={13} />
              <span>考前高频闪电战</span>
            </span>
            <h1 style={{ fontSize: 'clamp(22px, 3.2vw, 28px)', color: 'var(--color-on-dark)', marginTop: 8 }}>
              精准数值速刷 & 易混概念对决
            </h1>
            <p style={{ fontSize: 13, color: 'var(--color-on-dark-soft)', marginTop: 4 }}>
              专攻选择、填空与判断最易失分的数字阈值与成对易混概念，答错自动收进错题本。
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'number' ? 'btn-primary' : 'btn-dark'}`}
              onClick={() => setMode('number')}
            >
              <Zap size={14} />
              <span>精准数字与阈值速刷 ({numberDrills.length})</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'compare' ? 'btn-primary' : 'btn-dark'}`}
              onClick={() => setMode('compare')}
            >
              <Flame size={14} />
              <span>易混概念对决 ({compareDrills.length})</span>
            </button>
          </div>
        </div>

        {/* 实时连击与正确率四宫格 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
            gap: 12,
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-surface-dark-soft)',
              border: '1px solid var(--border-dark)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>当前连击 (Combo)</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent-amber)' }}>
              {combo}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                连胜（最高 {bestCombo}）
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-surface-dark-soft)',
              border: '1px solid var(--border-dark)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>本轮正确率</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-success)' }}>
              {accuracyPct}%{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                ({correctCount}/{answeredCount})
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-surface-dark-soft)',
              border: '1px solid var(--border-dark)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>题组进度</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-on-dark)' }}>
              {activeList.length > 0 ? Math.min(currentIdx + 1, activeList.length) : 0}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                / {activeList.length} 题
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-surface-dark-soft)',
              border: '1px solid var(--border-dark)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>错题本累计</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent-teal)' }}>
              {Object.keys(progress.mistakes).length}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                道待攻克
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 章节过滤与出题顺序栏 */}
      <section
        className="card-cream"
        style={{
          padding: 'clamp(12px, 3vw, 14px) clamp(14px, 3vw, 18px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div
          className="scroll-pills"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', maxWidth: '100%' }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>章节：</span>
          <button
            type="button"
            className={`tab-pill${chapterFilter === 'all' ? ' active' : ''}`}
            onClick={() => setChapterFilter('all')}
          >
            全部章节
          </button>
          {allChapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`tab-pill${chapterFilter === ch.id ? ' active' : ''}`}
              onClick={() => setChapterFilter(ch.id)}
            >
              第{ch.number}章
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${shuffled ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setShuffled((s) => !s);
              setShuffleSeed((n) => n + 1);
            }}
          >
            <Shuffle size={14} />
            <span>{shuffled ? '已开启随机打乱' : '切换随机乱序'}</span>
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={handleRestartRound}>
            <RotateCcw size={14} />
            <span>重开本轮</span>
          </button>
        </div>
      </section>

      {/* 主体答题区 */}
      {activeList.length === 0 ? (
        <div className="card-canvas" style={{ padding: 36, textAlign: 'center' }}>
          <p style={{ fontSize: 15, color: 'var(--color-muted)' }}>
            当前章节暂无该模式的题目，请切换“全部章节”或另一种闪电战模式。
          </p>
        </div>
      ) : finished ? (
        <div
          className="card-canvas"
          style={{
            padding: '40px 28px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <Trophy size={42} color="var(--color-primary)" />
          <h2 style={{ fontSize: 26 }}>本轮闪电战通关！</h2>
          <p style={{ fontSize: 15, color: 'var(--color-body)' }}>
            共作答 <strong>{answeredCount}</strong> 题，答对{' '}
            <strong style={{ color: 'var(--color-success-deep)' }}>{correctCount}</strong> 题（正确率{' '}
            <strong>{accuracyPct}%</strong>），最高连击 <strong>{bestCombo}</strong>，新增/触发错题{' '}
            <strong style={{ color: 'var(--color-error-deep)' }}>{roundMistakeCount}</strong> 道。
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={handleRestartRound}>
              <RotateCcw size={15} />
              <span>再刷一轮</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMode(mode === 'number' ? 'compare' : 'number')}
            >
              <span>切换为{mode === 'number' ? '易混概念对决' : '精准数字速刷'}</span>
            </button>
          </div>
        </div>
      ) : (
        <article
          className="card-canvas"
          style={{
            padding: 'clamp(14px, 3vw, 24px) clamp(14px, 3vw, 28px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          {/* 题头徽章与收藏入错题本按钮 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-coral-soft">
                第 {currentIdx + 1} / {activeList.length} 题
              </span>
              <span className="badge badge-cream">
                {chapterShortMap[currentItem.chapterId] ?? currentItem.chapterId}
              </span>
              {mode === 'compare' && (
                <span className="badge badge-amber">
                  {(currentItem as CompareDrillItem).pairTitle}
                </span>
              )}
            </div>

            <button
              type="button"
              className={`btn btn-sm ${isInMistakeBook ? 'btn-soft' : 'btn-secondary'}`}
              style={
                isInMistakeBook
                  ? {
                      backgroundColor: 'var(--color-primary-soft)',
                      color: 'var(--color-primary-active)',
                    }
                  : undefined
              }
              onClick={handleBookmarkCurrent}
            >
              <BookmarkPlus size={14} />
              <span>{isInMistakeBook ? '✓ 已在错题本' : '手动收藏入错题本'}</span>
            </button>
          </div>

          {/* 题干与作答选项 */}
          {mode === 'number' ? (
            (() => {
              const item = currentItem as NumberDrillItem;
              return (
                <>
                  <h2 style={{ fontSize: 21, lineHeight: 1.5 }}>
                    <RichText text={item.prompt} />
                  </h2>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                      gap: 12,
                    }}
                  >
                    {item.options.map((opt, optIdx) => {
                      const chosen = selectedOption === optIdx;
                      const isRightOpt = optIdx === item.answerIndex;

                      let borderColor = 'var(--border-hairline)';
                      let bgColor = 'var(--bg-canvas)';
                      let textColor = 'var(--color-ink)';

                      if (isAnswered) {
                        if (isRightOpt) {
                          borderColor = 'var(--color-success)';
                          bgColor = 'var(--color-success-soft)';
                          textColor = 'var(--color-success-deep)';
                        } else if (chosen) {
                          borderColor = 'var(--color-error)';
                          bgColor = 'var(--color-error-soft)';
                          textColor = 'var(--color-error-deep)';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleChooseNumberOption(optIdx)}
                          style={{
                            textAlign: 'left',
                            minHeight: 48,
                            padding: '12px 16px',
                            borderRadius: 'var(--radius-md)',
                            border: `1.5px solid ${borderColor}`,
                            backgroundColor: bgColor,
                            color: textColor,
                            cursor: isAnswered ? 'default' : 'pointer',
                            fontSize: 15,
                            fontWeight: chosen || (isAnswered && isRightOpt) ? 600 : 400,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            transition: 'all 140ms ease',
                          }}
                        >
                          <span>
                            <strong style={{ marginRight: 8 }}>
                              {String.fromCharCode(65 + optIdx)}.
                            </strong>
                            <RichText text={opt} />
                          </span>
                          {isAnswered && isRightOpt && <CheckCircle2 size={18} />}
                          {isAnswered && chosen && !isRightOpt && <XCircle size={18} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()
          ) : (
            (() => {
              const item = currentItem as CompareDrillItem;
              return (
                <>
                  <div
                    style={{
                      padding: '14px 18px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-surface-soft)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 4 }}>
                      请判断下列特征描述属于哪一方：
                    </div>
                    <h2 style={{ fontSize: 20, lineHeight: 1.5 }}>
                      <RichText text={item.statement} />
                    </h2>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                      gap: 14,
                    }}
                  >
                    {(['A', 'B'] as const).map((side) => {
                      const labelText = side === 'A' ? item.choiceA : item.choiceB;
                      const chosen = selectedOption === side;
                      const isRight = item.answer === side;

                      let borderColor = 'var(--border-hairline)';
                      let bgColor = 'var(--bg-canvas)';
                      let textColor = 'var(--color-ink)';

                      if (isAnswered) {
                        if (isRight) {
                          borderColor = 'var(--color-success)';
                          bgColor = 'var(--color-success-soft)';
                          textColor = 'var(--color-success-deep)';
                        } else if (chosen) {
                          borderColor = 'var(--color-error)';
                          bgColor = 'var(--color-error-soft)';
                          textColor = 'var(--color-error-deep)';
                        }
                      }

                      return (
                        <button
                          key={side}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleChooseCompare(side)}
                          style={{
                            textAlign: 'left',
                            minHeight: 56,
                            padding: '16px 18px',
                            borderRadius: 'var(--radius-lg)',
                            border: `1.5px solid ${borderColor}`,
                            backgroundColor: bgColor,
                            color: textColor,
                            cursor: isAnswered ? 'default' : 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            transition: 'all 140ms ease',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span className="badge badge-cream">阵营 {side}</span>
                            {isAnswered && isRight && <CheckCircle2 size={18} />}
                            {isAnswered && chosen && !isRight && <XCircle size={18} />}
                          </div>
                          <div style={{ fontSize: 17, fontWeight: 600 }}>
                            <RichText text={labelText} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()
          )}

          {/* 即时判分解析与下一题 */}
          {isAnswered && (
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: isCurrentCorrect
                  ? 'var(--color-success-soft)'
                  : 'var(--color-error-soft)',
                border: isCurrentCorrect
                  ? '1px solid rgba(93, 184, 114, 0.45)'
                  : '1px solid rgba(198, 69, 69, 0.4)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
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
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: 15,
                    color: isCurrentCorrect
                      ? 'var(--color-success-deep)'
                      : 'var(--color-error-deep)',
                  }}
                >
                  {isCurrentCorrect
                    ? `✓ 回答正确！当前连击 ${combo} 题`
                    : '✗ 回答有误（已自动加入错题本，便于考前集中清零）'}
                </span>

                <button type="button" className="btn btn-primary btn-sm" onClick={handleNext}>
                  <span>
                    {currentIdx + 1 >= activeList.length ? '查看本轮战报' : '下一题'}
                  </span>
                  <ArrowRight size={14} />
                </button>
              </div>

              <div style={{ fontSize: 14, color: 'var(--color-body-strong)', lineHeight: 1.65 }}>
                <strong>讲义依据与解析：</strong>
                <RichText text={currentItem.explanation} />
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
};

export default DrillsView;
