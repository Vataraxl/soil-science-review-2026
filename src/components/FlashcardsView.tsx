import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  Keyboard,
  Layers,
  LayoutGrid,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { allChapters, allFlashcards } from '../data';
import { ChapterId, FlashcardItem, UserProgressState } from '../types/soil';
import RichText from './RichText';

export interface FlashcardsViewProps {
  progress: UserProgressState;
  onRateCard: (cardId: string, quality: 1 | 2 | 3 | 4) => void;
}

type CategoryFilter = 'all' | FlashcardItem['category'];

const CATEGORY_LABELS: Record<FlashcardItem['category'], string> = {
  blank: '📝 课堂留白',
  concept: '概念名解',
  formula: '核心公式',
  comparison: '易混对比',
};

const RATING_OPTIONS: Array<{
  quality: 1 | 2 | 3 | 4;
  label: string;
  desc: string;
  badgeStyle: React.CSSProperties;
}> = [
  {
    quality: 1,
    label: '1 · 忘了',
    desc: '本轮队尾重测',
    badgeStyle: {
      backgroundColor: 'var(--color-error-soft)',
      color: 'var(--color-error-deep)',
      borderColor: 'rgba(198, 69, 69, 0.4)',
    },
  },
  {
    quality: 2,
    label: '2 · 模糊',
    desc: '缩短复习间隔',
    badgeStyle: {
      backgroundColor: 'var(--color-accent-amber-soft)',
      color: '#875516',
      borderColor: 'rgba(232, 165, 90, 0.5)',
    },
  },
  {
    quality: 3,
    label: '3 · 记住',
    desc: '按 SM-2 递进',
    badgeStyle: {
      backgroundColor: 'var(--color-accent-teal-soft)',
      color: '#216b5d',
      borderColor: 'rgba(93, 184, 166, 0.5)',
    },
  },
  {
    quality: 4,
    label: '4 · 秒懂',
    desc: '长间隔巩固',
    badgeStyle: {
      backgroundColor: 'var(--color-success-soft)',
      color: 'var(--color-success-deep)',
      borderColor: 'rgba(93, 184, 114, 0.5)',
    },
  },
];

/**
 * SM-2 间隔记忆闪卡工作台：
 * 1. 实时统计今日到期复习、未学新卡与已掌握数量；
 * 2. 支持章节与分类筛选（含「仅课堂留白」专题）；
 * 3. 提供专注抽卡模式（空格翻面 + 1-4 快捷键评分）与卡片平铺浏览模式。
 */
export const FlashcardsView: React.FC<FlashcardsViewProps> = ({ progress, onRateCard }) => {
  const [chapterFilter, setChapterFilter] = useState<ChapterId | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [viewMode, setViewMode] = useState<'focus' | 'grid'>('focus');
  const [queueScope, setQueueScope] = useState<'due' | 'all'>('due');

  // 专注模式会话队列
  const [deckIds, setDeckIds] = useState<string[]>([]);
  const [deckIndex, setDeckIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [sessionRatedCount, setSessionRatedCount] = useState<number>(0);

  // 平铺浏览模式单卡翻面状态
  const [gridFlipped, setGridFlipped] = useState<Record<string, boolean>>({});
  const [gridRevealAll, setGridRevealAll] = useState<boolean>(false);

  const chapterMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ch of allChapters) {
      map[ch.id] = `第${ch.number}章 · ${ch.shortTitle}`;
    }
    return map;
  }, []);

  const cardById = useMemo(() => {
    const map = new Map<string, FlashcardItem>();
    for (const c of allFlashcards) {
      map.set(c.id, c);
    }
    return map;
  }, []);

  // 全局 SM-2 记忆调度统计
  const sm2Stats = useMemo(() => {
    const now = Date.now();
    let dueReview = 0;
    let newCards = 0;
    let mastered = 0;

    for (const card of allFlashcards) {
      const state = progress.sm2[card.id];
      if (!state) {
        newCards += 1;
      } else {
        if (state.nextReview <= now) {
          dueReview += 1;
        }
        if (state.reps >= 2) {
          mastered += 1;
        }
      }
    }

    return {
      total: allFlashcards.length,
      dueTotal: dueReview + newCards,
      dueReview,
      newCards,
      mastered,
    };
  }, [progress.sm2]);

  // 筛选匹配的闪卡列表
  const filteredCards = useMemo(() => {
    return allFlashcards.filter((c) => {
      if (chapterFilter !== 'all' && c.chapterId !== chapterFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      return true;
    });
  }, [chapterFilter, categoryFilter]);

  // 根据当前筛选与队列范围重建专注会话队列
  const rebuildSessionDeck = useCallback(
    (scope: 'due' | 'all' = queueScope) => {
      const now = Date.now();
      const targetCards =
        scope === 'due'
          ? filteredCards.filter((c) => {
              const s = progress.sm2[c.id];
              return !s || s.nextReview <= now;
            })
          : filteredCards;

      setDeckIds(targetCards.map((c) => c.id));
      setDeckIndex(0);
      setIsFlipped(false);
      setShowHint(false);
    },
    [filteredCards, progress.sm2, queueScope],
  );

  // 仅当筛选条件、队列范围或进度被重置时刷新队列
  useEffect(() => {
    rebuildSessionDeck(queueScope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterFilter, categoryFilter, queueScope]);

  // 如果外部清空了 SM-2 记录，确保队列恢复
  const sm2Count = Object.keys(progress.sm2).length;
  useEffect(() => {
    if (sm2Count === 0) {
      rebuildSessionDeck(queueScope);
      setSessionRatedCount(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sm2Count]);

  const currentCard = useMemo(() => {
    if (deckIds.length === 0) return undefined;
    const safeIdx = Math.min(deckIndex, deckIds.length - 1);
    return cardById.get(deckIds[safeIdx]);
  }, [deckIds, deckIndex, cardById]);

  const handleRateCurrent = useCallback(
    (quality: 1 | 2 | 3 | 4) => {
      if (!currentCard) return;
      onRateCard(currentCard.id, quality);
      setSessionRatedCount((n) => n + 1);
      setIsFlipped(false);
      setShowHint(false);

      setDeckIds((prev) => {
        if (prev.length === 0) return prev;
        const safeIdx = Math.min(deckIndex, prev.length - 1);
        const currentId = prev[safeIdx];

        if (quality === 1) {
          // 忘了：移至当前队列末尾稍后再次强化
          const without = prev.filter((_, i) => i !== safeIdx);
          const nextArr = [...without, currentId];
          setDeckIndex((idx) => (idx >= nextArr.length ? 0 : idx));
          return nextArr;
        }

        if (queueScope === 'due') {
          // 到期模式：评分 2/3/4 后从当前待刷队列移除
          const nextArr = prev.filter((_, i) => i !== safeIdx);
          setDeckIndex((idx) => (nextArr.length === 0 ? 0 : Math.min(idx, nextArr.length - 1)));
          return nextArr;
        }

        // 全部循环模式：步进到下一张
        setDeckIndex((idx) => (idx + 1 >= prev.length ? 0 : idx + 1));
        return prev;
      });
    },
    [currentCard, deckIndex, onRateCard, queueScope],
  );

  // 键盘快捷键：Space 翻面，1-4 评分，左右箭头切卡
  useEffect(() => {
    if (viewMode !== 'focus') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (currentCard) {
          setIsFlipped((f) => !f);
        }
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        if (currentCard) {
          e.preventDefault();
          handleRateCurrent(Number(e.key) as 1 | 2 | 3 | 4);
        }
      } else if (e.key === 'ArrowRight' && deckIds.length > 1) {
        setIsFlipped(false);
        setShowHint(false);
        setDeckIndex((idx) => (idx + 1) % deckIds.length);
      } else if (e.key === 'ArrowLeft' && deckIds.length > 1) {
        setIsFlipped(false);
        setShowHint(false);
        setDeckIndex((idx) => (idx - 1 + deckIds.length) % deckIds.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, currentCard, deckIds.length, handleRateCurrent]);

  const toggleGridRevealAll = () => {
    const next = !gridRevealAll;
    setGridRevealAll(next);
    setGridFlipped({});
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      <style>{`
        .flashcard-rating-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 640px) {
          .flashcard-rating-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
      {/* 顶部 SM-2 调度统计区 */}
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
            gap: 12,
          }}
        >
          <div>
            <span
              className="badge"
              style={{
                backgroundColor: 'var(--bg-surface-dark-elevated)',
                color: 'var(--color-accent-amber)',
                border: '1px solid var(--border-dark)',
              }}
            >
              <Flame size={13} />
              <span>SM-2 间隔重复算法</span>
            </span>
            <h1 style={{ fontSize: 'clamp(22px, 3.2vw, 28px)', color: 'var(--color-on-dark)', marginTop: 8 }}>
              高频概念与课堂留白记忆闪卡
            </h1>
            <p style={{ fontSize: 13, color: 'var(--color-on-dark-soft)', marginTop: 4 }}>
              支持空格键翻面与 1–4 数字键极速评分，系统自动规划下次最佳复习时间。
            </p>
          </div>

          {/* 模式切换 */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'focus' ? 'btn-primary' : 'btn-dark'}`}
              onClick={() => setViewMode('focus')}
            >
              <Layers size={14} />
              <span>专注抽卡模式</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-dark'}`}
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid size={14} />
              <span>卡片平铺浏览</span>
            </button>
          </div>
        </div>

        {/* 四格统计指标 */}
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
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>今日待学总量</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent-amber)' }}>
              {sm2Stats.dueTotal}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                张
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
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>
              到期重温 / 未学新卡
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-on-dark)' }}>
              {sm2Stats.dueReview}{' '}
              <span style={{ fontSize: 14, color: 'var(--color-on-dark-soft)' }}>
                / {sm2Stats.newCards}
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
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>
              已稳固掌握（≥2轮）
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-success)' }}>
              {sm2Stats.mastered}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                / {sm2Stats.total}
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
            <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>本次已评卡片</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent-teal)' }}>
              {sessionRatedCount}{' '}
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                张
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 章节与分类筛选栏 */}
      <section
        className="card-cream"
        style={{
          padding: 'clamp(12px, 3vw, 16px) clamp(14px, 3vw, 20px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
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
            全部章节 ({allFlashcards.length})
          </button>
          {allChapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`tab-pill${chapterFilter === ch.id ? ' active' : ''}`}
              onClick={() => setChapterFilter(ch.id)}
            >
              第{ch.number}章 ({ch.flashcards.length})
            </button>
          ))}
        </div>

        <div
          style={{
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
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>
              卡片类型：
            </span>
            <button
              type="button"
              className={`tab-pill${categoryFilter === 'all' ? ' active' : ''}`}
              style={{ padding: '5px 10px', fontSize: 13 }}
              onClick={() => setCategoryFilter('all')}
            >
              全部类型
            </button>
            {(['blank', 'concept', 'formula', 'comparison'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`tab-pill${categoryFilter === cat ? ' active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 13 }}
                onClick={() => setCategoryFilter(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {viewMode === 'focus' ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${queueScope === 'due' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setQueueScope('due')}
              >
                仅练到期与新卡
              </button>
              <button
                type="button"
                className={`btn btn-sm ${queueScope === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setQueueScope('all')}
              >
                练习全部筛选 ({filteredCards.length})
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={toggleGridRevealAll}
            >
              <Eye size={14} />
              <span>{gridRevealAll ? '全部翻回题面' : '全部展开背面答案'}</span>
            </button>
          )}
        </div>
      </section>

      {/* 主体区域：专注模式 / 平铺模式 */}
      {viewMode === 'focus' ? (
        deckIds.length === 0 || !currentCard ? (
          <div
            className="card-canvas"
            style={{
              padding: '44px 28px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <CheckCircle2 size={40} color="var(--color-success)" />
            <h2 style={{ fontSize: 24 }}>
              {filteredCards.length === 0
                ? '当前筛选条件下暂无闪卡'
                : '当前筛选下的今日到期闪卡已全部清零！'}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--color-muted)', maxWidth: 460 }}>
              {filteredCards.length === 0
                ? '请调整章节或类型筛选条件继续背诵。'
                : '太棒了！你可以切换“练习全部筛选卡片”继续巩固，或前往“考前闪电战”刷题。'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {filteredCards.length > 0 && queueScope === 'due' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setQueueScope('all')}
                >
                  切换到练习全部 {filteredCards.length} 张卡片
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setChapterFilter('all');
                  setCategoryFilter('all');
                  rebuildSessionDeck('all');
                  setQueueScope('all');
                }}
              >
                <RotateCcw size={14} />
                <span>重置筛选并全量练习</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 专注闪卡主体 */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setIsFlipped((f) => !f);
                }
              }}
              className="card-canvas"
              style={{
                minHeight: 'clamp(240px, 40vh, 320px)',
                padding: 'clamp(16px, 3.5vw, 28px) clamp(14px, 3.5vw, 32px)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 18,
                border: isFlipped
                  ? '1px solid var(--color-primary)'
                  : '1px solid var(--border-hairline)',
                backgroundColor: isFlipped ? 'var(--bg-surface-soft)' : 'var(--bg-canvas)',
                transition: 'background-color 180ms ease, border-color 180ms ease',
              }}
            >
              {/* 卡片顶栏 */}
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
                  <span
                    className={`badge ${
                      currentCard.category === 'blank' ? 'badge-coral' : 'badge-cream'
                    }`}
                  >
                    {currentCard.category === 'blank' && <Sparkles size={12} />}
                    <span>{CATEGORY_LABELS[currentCard.category]}</span>
                  </span>
                  <span className="badge badge-cream">
                    {chapterMap[currentCard.chapterId] ?? currentCard.chapterId}
                  </span>
                  {currentCard.sourceRef && (
                    <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                      来源：{currentCard.sourceRef}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-cream">
                    第 {Math.min(deckIndex + 1, deckIds.length)} / {deckIds.length} 张
                  </span>
                  {progress.sm2[currentCard.id] ? (
                    <span className="badge badge-teal" style={{ fontSize: 11 }}>
                      已复习 {progress.sm2[currentCard.id].reps} 次 · 间隔{' '}
                      {progress.sm2[currentCard.id].interval} 天
                    </span>
                  ) : (
                    <span className="badge badge-amber" style={{ fontSize: 11 }}>
                      未学新卡
                    </span>
                  )}
                </div>
              </div>

              {/* 卡片核心正文 */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: 16,
                  padding: '10px 4px',
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    color: isFlipped ? 'var(--color-primary-active)' : 'var(--color-muted)',
                  }}
                >
                  {isFlipped ? '背面权威解答（点击卡片可翻回正面）' : '正面提问（点击卡片或按空格翻面）'}
                </div>

                <div
                  style={{
                    fontFamily: isFlipped ? 'var(--font-sans)' : 'var(--font-display)',
                    fontSize: isFlipped ? 'clamp(15px, 3.6vw, 17px)' : 'clamp(19px, 4.5vw, 24px)',
                    lineHeight: 1.6,
                    color: 'var(--color-ink)',
                  }}
                >
                  <RichText text={isFlipped ? currentCard.back : currentCard.front} />
                </div>

                {currentCard.hint && !isFlipped && (
                  <div onClick={(e) => e.stopPropagation()}>
                    {!showHint ? (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => setShowHint(true)}
                      >
                        <HelpCircle size={13} />
                        <span>查看记忆提示</span>
                      </button>
                    ) : (
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-surface-card)',
                          fontSize: 13,
                          color: 'var(--color-body-strong)',
                        }}
                      >
                        💡 提示：<RichText text={currentCard.hint} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 卡片底栏翻面提示 */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  fontSize: 12,
                  color: 'var(--color-muted)',
                  borderTop: '1px solid var(--border-hairline-soft)',
                  paddingTop: 12,
                }}
              >
                <span className="hide-mobile" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Keyboard size={14} />
                  <span>快捷键：空格翻面 · 数字键 1–4 评分 · ← / → 切换</span>
                </span>
                <span style={{ fontWeight: 500, color: 'var(--color-primary-active)' }}>
                  {isFlipped ? '请根据记忆清晰度评分 ↓' : '点击翻面查看答案 ↻'}
                </span>
              </div>
            </div>

            {/* 评分按钮与前后切换 */}
            <div
              className="card-cream"
              style={{
                padding: 'clamp(12px, 3vw, 16px) clamp(14px, 3vw, 20px)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div className="flashcard-rating-grid">
                {RATING_OPTIONS.map((opt) => (
                  <button
                    key={opt.quality}
                    type="button"
                    className="btn"
                    style={{
                      height: 'auto',
                      minHeight: 52,
                      padding: '10px 14px',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 3,
                      border: '1px solid',
                      ...opt.badgeStyle,
                    }}
                    onClick={() => handleRateCurrent(opt.quality)}
                  >
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{opt.label}</span>
                    <span style={{ fontSize: 11, opacity: 0.85 }}>{opt.desc}</span>
                  </button>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={deckIds.length <= 1}
                  onClick={() => {
                    setIsFlipped(false);
                    setShowHint(false);
                    setDeckIndex((idx) => (idx - 1 + deckIds.length) % deckIds.length);
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>上一张</span>
                </button>

                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setIsFlipped((f) => !f)}
                >
                  <span>{isFlipped ? '翻回正面' : '立即翻面查看答案'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={deckIds.length <= 1}
                  onClick={() => {
                    setIsFlipped(false);
                    setShowHint(false);
                    setDeckIndex((idx) => (idx + 1) % deckIds.length);
                  }}
                >
                  <span>跳过下一张</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        /* 平铺浏览模式 */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
            gap: 14,
          }}
        >
          {filteredCards.map((card) => {
            const flipped =
              card.id in gridFlipped ? gridFlipped[card.id] : gridRevealAll;
            const sm2 = progress.sm2[card.id];
            const isMastered = (sm2?.reps ?? 0) >= 2;

            return (
              <div
                key={card.id}
                className="card-canvas"
                onClick={() =>
                  setGridFlipped((prev) => ({
                    ...prev,
                    [card.id]: !flipped,
                  }))
                }
                style={{
                  padding: 18,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                  backgroundColor: flipped ? 'var(--bg-surface-soft)' : 'var(--bg-canvas)',
                  borderColor: flipped ? 'var(--color-primary)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    className={`badge ${
                      card.category === 'blank' ? 'badge-coral-soft' : 'badge-cream'
                    }`}
                    style={{ fontSize: 11 }}
                  >
                    {CATEGORY_LABELS[card.category]}
                  </span>
                  <span
                    className={`badge ${
                      isMastered ? 'badge-success' : sm2 ? 'badge-teal' : 'badge-amber'
                    }`}
                    style={{ fontSize: 11 }}
                  >
                    {isMastered
                      ? `已掌握 (${sm2?.reps}轮)`
                      : sm2
                        ? `学习中 (${sm2.reps}轮)`
                        : '新卡'}
                  </span>
                </div>

                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-ink)', lineHeight: 1.5 }}>
                  <RichText text={card.front} />
                </div>

                {flipped ? (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      fontSize: 14,
                      color: 'var(--color-body)',
                      lineHeight: 1.6,
                    }}
                  >
                    <RichText text={card.back} />
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: 'var(--color-primary-active)' }}>
                    点击卡片展开答案 ↻
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 11,
                    color: 'var(--color-muted)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span>
                    {chapterMap[card.chapterId]} {card.sourceRef ? `· ${card.sourceRef}` : ''}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                      onClick={() => onRateCard(card.id, 1)}
                    >
                      忘了
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      style={{
                        height: 24,
                        padding: '0 8px',
                        fontSize: 11,
                        backgroundColor: 'var(--color-success-soft)',
                        color: 'var(--color-success-deep)',
                      }}
                      onClick={() => onRateCard(card.id, 3)}
                    >
                      记住
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FlashcardsView;
