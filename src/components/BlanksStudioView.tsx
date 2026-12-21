import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  FileText,
  PenLine,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { allBlanks, allChapters } from '../data';
import { BlankType, ChapterId, ClassroomBlank, UserProgressState } from '../types/soil';
import RichText from './RichText';

export interface BlanksStudioViewProps {
  progress: UserProgressState;
  initialBlankId?: string;
  initialOnlyUserNotes?: boolean;
  onSaveBlankNote: (blankId: string, note: string) => void;
  onToggleBlankMastered: (blankId: string, mastered: boolean) => void;
  onRecordBlankPractice: (blankId: string, scorePct: number) => void;
}

const BLANK_TYPE_LABELS: Record<BlankType, string> = {
  definition: '定义概念',
  mechanism: '过程机制',
  formula: '公式推导',
  comparison: '对比辨析',
  list: '要点归纳',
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

function normalizeTextForKeyword(raw: string): string {
  return raw
    .replace(/[₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => SUB_SUP_MAP[ch] ?? ch)
    .replace(/\*\*/g, '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function evaluateBlankKeywords(input: string, keywords: string[]) {
  const normInput = normalizeTextForKeyword(input);
  const matched: string[] = [];
  const missed: string[] = [];

  for (const kw of keywords) {
    const normKw = normalizeTextForKeyword(kw);
    if (normKw && normInput.includes(normKw)) {
      matched.push(kw);
    } else {
      missed.push(kw);
    }
  }

  const total = keywords.length;
  const scorePct = total > 0 ? Math.round((matched.length / total) * 100) : 100;
  return { matched, missed, scorePct, total };
}

/**
 * 课堂留白重点攻克工作台：
 * 一站式完成 16 份讲义课堂留白的筛选、全部遮罩/展开、在线默写采分、权威补全再挖空及课堂板书手记保存。
 */
export const BlanksStudioView: React.FC<BlanksStudioViewProps> = ({
  progress,
  initialBlankId,
  initialOnlyUserNotes,
  onSaveBlankNote,
  onToggleBlankMastered,
  onRecordBlankPractice,
}) => {
  const [scopeMode, setScopeMode] = useState<'userNotes' | 'all'>(
    initialOnlyUserNotes ? 'userNotes' : 'all',
  );
  const [chapterFilter, setChapterFilter] = useState<ChapterId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<BlankType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unmastered' | 'mastered'>('all');
  const [searchText, setSearchText] = useState<string>('');

  // 全局展开模式：false 为「全部遮罩默写」，true 为「全部展开」
  const [globalRevealAll, setGlobalRevealAll] = useState<boolean>(false);
  const [cardAnswerOpen, setCardAnswerOpen] = useState<Record<string, boolean>>({});
  const [cardAnswerCloze, setCardAnswerCloze] = useState<Record<string, boolean>>({});

  // 默写区草稿与核对状态
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  // 个人手记草稿与保存提示
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [highlightedBlankId, setHighlightedBlankId] = useState<string | undefined>(initialBlankId);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const chapterShortMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ch of allChapters) {
      map[ch.id] = `第${ch.number}章 · ${ch.shortTitle}`;
    }
    return map;
  }, []);

  // 响应外部「我的课堂原版重点」直达参数变化
  useEffect(() => {
    if (initialOnlyUserNotes !== undefined) {
      setScopeMode(initialOnlyUserNotes ? 'userNotes' : 'all');
      if (initialOnlyUserNotes) {
        setChapterFilter('all');
        setTypeFilter('all');
        setStatusFilter('all');
        setSearchText('');
      }
    }
  }, [initialOnlyUserNotes]);

  // 响应外部跳转至特定留白条目
  useEffect(() => {
    if (!initialBlankId) return;
    setHighlightedBlankId(initialBlankId);
    const target = allBlanks.find((b) => b.id === initialBlankId);
    if (target) {
      if (!initialOnlyUserNotes) {
        setScopeMode('all');
      }
      setChapterFilter('all');
      setTypeFilter('all');
      setStatusFilter('all');
      setSearchText('');
      window.setTimeout(() => {
        const el = cardRefs.current[initialBlankId];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    }
  }, [initialBlankId, initialOnlyUserNotes]);

  // 课堂原版重点列表（按 classNoteIndex 1→29 升序）
  const userClassNoteBlanks = useMemo(
    () =>
      allBlanks
        .filter((b) => b.isUserClassNote === true)
        .sort((a, b) => (a.classNoteIndex ?? 999) - (b.classNoteIndex ?? 999)),
    [],
  );

  // 总体留白统计
  const stats = useMemo(() => {
    const total = allBlanks.length;
    const mastered = allBlanks.filter((b) => progress.blankRecords[b.id]?.mastered).length;
    const practiced = allBlanks.filter(
      (b) => progress.blankRecords[b.id]?.bestScorePct !== undefined,
    ).length;
    const coreCount = allBlanks.filter((b) => b.importance === 'core').length;
    const userNotesTotal = userClassNoteBlanks.length;
    const userNotesMastered = userClassNoteBlanks.filter(
      (b) => progress.blankRecords[b.id]?.mastered,
    ).length;
    return { total, mastered, practiced, coreCount, userNotesTotal, userNotesMastered };
  }, [progress.blankRecords, userClassNoteBlanks]);

  // 多条件过滤（我的课堂重点模式默认按 classNoteIndex 升序）
  const filteredBlanks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const sourceList = scopeMode === 'userNotes' ? userClassNoteBlanks : allBlanks;
    return sourceList.filter((b) => {
      if (chapterFilter !== 'all' && b.chapterId !== chapterFilter) return false;
      if (typeFilter !== 'all' && b.blankType !== typeFilter) return false;
      const isMastered = Boolean(progress.blankRecords[b.id]?.mastered);
      if (statusFilter === 'mastered' && !isMastered) return false;
      if (statusFilter === 'unmastered' && isMastered) return false;

      if (!q) return true;
      return (
        b.prompt.toLowerCase().includes(q) ||
        (b.teacherNote ?? '').toLowerCase().includes(q) ||
        b.sectionTitle.toLowerCase().includes(q) ||
        b.sourcePdf.toLowerCase().includes(q) ||
        b.standardAnswer.toLowerCase().includes(q) ||
        b.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
        `p${b.sourcePage}`.includes(q)
      );
    });
  }, [
    scopeMode,
    userClassNoteBlanks,
    chapterFilter,
    typeFilter,
    statusFilter,
    searchText,
    progress.blankRecords,
  ]);

  const handleToggleGlobalReveal = () => {
    const next = !globalRevealAll;
    setGlobalRevealAll(next);
    // 切换全局模式时清空单卡临时覆盖，保证全局一键生效
    setCardAnswerOpen({});
  };

  const handleCheckBlank = (blank: ClassroomBlank) => {
    const input = draftAnswers[blank.id] ?? '';
    const { scorePct } = evaluateBlankKeywords(input, blank.keywords);
    setCheckedMap((prev) => ({ ...prev, [blank.id]: true }));
    onRecordBlankPractice(blank.id, scorePct);
  };

  const handleResetBlankPractice = (blankId: string) => {
    setDraftAnswers((prev) => ({ ...prev, [blankId]: '' }));
    setCheckedMap((prev) => ({ ...prev, [blankId]: false }));
  };

  const handleSaveNote = (blankId: string) => {
    const currentText =
      noteDrafts[blankId] ?? progress.blankRecords[blankId]?.note ?? '';
    onSaveBlankNote(blankId, currentText);
    setSavedToastId(blankId);
    window.setTimeout(() => {
      setSavedToastId((prev) => (prev === blankId ? null : prev));
    }, 2000);
  };

  const resetAllFilters = () => {
    setChapterFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
    setSearchText('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      {/* 顶部工作台总览与筛选面板 */}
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
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 min(100%, 300px)', minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-coral">
                <Sparkles size={13} />
                <span>讲义高频留白攻克</span>
              </span>
              <span className="badge badge-cream">
                留白已掌握 {stats.mastered} / {stats.total} 条
              </span>
              <span className="badge badge-amber">
                课堂重点 {stats.userNotesMastered} / {stats.userNotesTotal} 条
              </span>
              <span className="badge badge-teal">
                已实练 {stats.practiced} 条 · 核心必考 {stats.coreCount} 条
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(22px, 3.2vw, 28px)' }}>课堂留白重点攻克工作台</h1>
            <p style={{ fontSize: 14, color: 'var(--color-muted)' }}>
              覆盖老师课堂原版 29 条重点与全书讲义留白。支持一键切换“我的课堂原版重点”，在线默写采分并记录课堂板书。
            </p>
          </div>

          <button
            type="button"
            className={`btn ${globalRevealAll ? 'btn-secondary' : 'btn-primary'}`}
            onClick={handleToggleGlobalReveal}
          >
            {globalRevealAll ? <EyeOff size={16} /> : <Eye size={16} />}
            <span>{globalRevealAll ? '🙈 全部遮罩默写' : '👁️ 全部展开'}</span>
          </button>
        </div>

        {/* 范围切换：我的课堂原版重点 vs 全部讲义留白 */}
        <div
          className="scroll-pills"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <button
            type="button"
            className={`btn btn-sm ${scopeMode === 'userNotes' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setScopeMode('userNotes')}
          >
            <span>⭐ 我的课堂原版重点（共 {stats.userNotesTotal} 条）</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${scopeMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setScopeMode('all')}
          >
            <span>全部讲义留白（共 {stats.total} 条）</span>
          </button>
        </div>

        {/* 按章节筛选 */}
        <div
          className="scroll-pills"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}
        >
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)', marginRight: 4 }}>
            章节：
          </span>
          <button
            type="button"
            className={`tab-pill${chapterFilter === 'all' ? ' active' : ''}`}
            onClick={() => setChapterFilter('all')}
          >
            全部章节 ({scopeMode === 'userNotes' ? stats.userNotesTotal : stats.total})
          </button>
          {allChapters.map((ch) => {
            const count =
              scopeMode === 'userNotes'
                ? ch.blanks.filter((b) => b.isUserClassNote).length
                : ch.blanks.length;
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

        {/* 按类型与掌握状态筛选 + 搜索 */}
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
            style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', maxWidth: '100%' }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>
              类型：
            </span>
            <button
              type="button"
              className={`tab-pill${typeFilter === 'all' ? ' active' : ''}`}
              style={{ padding: '5px 10px', fontSize: 13 }}
              onClick={() => setTypeFilter('all')}
            >
              全部
            </button>
            {(Object.keys(BLANK_TYPE_LABELS) as BlankType[]).map((bt) => (
              <button
                key={bt}
                type="button"
                className={`tab-pill${typeFilter === bt ? ' active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 13 }}
                onClick={() => setTypeFilter(bt)}
              >
                {BLANK_TYPE_LABELS[bt]}
              </button>
            ))}
          </div>

          <div
            className="scroll-pills"
            style={{ display: 'flex', gap: 6, alignItems: 'center', maxWidth: '100%' }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-muted)' }}>
              状态：
            </span>
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'unmastered', label: '未掌握' },
                { id: 'mastered', label: '已掌握' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`tab-pill${statusFilter === opt.id ? ' active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 13 }}
                onClick={() => setStatusFilter(opt.id)}
              >
                {opt.label}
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
              placeholder="搜索题干、采分关键词或 PDF 页码…"
              style={{ height: 36, paddingLeft: 32, paddingRight: searchText ? 30 : 12 }}
            />
            {searchText && (
              <button
                type="button"
                aria-label="清空留白搜索"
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

          <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
            显示 <strong>{filteredBlanks.length}</strong> 条
          </span>
        </div>
      </section>

      {/* 留白条目列表 */}
      {filteredBlanks.length === 0 ? (
        <div
          className="card-canvas"
          style={{
            padding: 'clamp(22px, 4vw, 36px) clamp(14px, 3vw, 24px)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <p style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)' }}>
            当前筛选条件下暂无课堂留白条目
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetAllFilters}>
            重置全部筛选
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {filteredBlanks.map((blank, idx) => {
            const record = progress.blankRecords[blank.id];
            const isMastered = Boolean(record?.mastered);
            const isAnswerOpen =
              blank.id in cardAnswerOpen ? cardAnswerOpen[blank.id] : globalRevealAll;
            const isAnswerCloze = Boolean(cardAnswerCloze[blank.id]);

            const draft = draftAnswers[blank.id] ?? '';
            const isChecked = Boolean(checkedMap[blank.id]);
            const evalResult = evaluateBlankKeywords(draft, blank.keywords);

            const noteValue = noteDrafts[blank.id] ?? record?.note ?? '';
            const isHighlighted = highlightedBlankId === blank.id;

            return (
              <article
                key={blank.id}
                ref={(el) => {
                  cardRefs.current[blank.id] = el;
                }}
                className="card-canvas"
                style={{
                  padding: 'clamp(14px, 3vw, 22px) clamp(14px, 3vw, 24px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  borderColor: isHighlighted ? 'var(--color-primary)' : undefined,
                  boxShadow: isHighlighted ? 'var(--shadow-focus)' : undefined,
                  borderLeft: isMastered
                    ? '4px solid var(--color-success)'
                    : blank.importance === 'core'
                      ? '4px solid var(--color-primary)'
                      : '4px solid var(--color-accent-amber)',
                }}
              >
                {/* 卡片顶部信息栏 */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    {blank.isUserClassNote && (
                      <span
                        className="badge"
                        style={{
                          backgroundColor: 'var(--color-accent-amber-soft)',
                          color: '#875516',
                          border: '1px solid rgba(232, 165, 90, 0.7)',
                          fontWeight: 600,
                        }}
                      >
                        ⭐ 课堂重点 #{blank.classNoteIndex ?? idx + 1}
                      </span>
                    )}
                    <span
                      className={`badge ${
                        blank.importance === 'core' ? 'badge-coral' : 'badge-amber'
                      }`}
                    >
                      {blank.importance === 'core' ? '★ 核心必考留白' : '高频留白'}
                    </span>
                    <span className="badge badge-cream">
                      {BLANK_TYPE_LABELS[blank.blankType]}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                      {chapterShortMap[blank.chapterId] ?? blank.chapterId} · {blank.sectionTitle}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      className="badge badge-cream"
                      style={{
                        fontSize: 12,
                        border: '1px solid var(--border-hairline)',
                        maxWidth: '100%',
                        wordBreak: 'break-word',
                      }}
                    >
                      <FileText size={12} />
                      <span>
                        {blank.sourcePdf} · 第 {blank.sourcePage} 页
                      </span>
                    </span>

                    {record?.bestScorePct !== undefined && (
                      <span
                        className={`badge ${
                          record.bestScorePct >= 80
                            ? 'badge-success'
                            : record.bestScorePct >= 50
                              ? 'badge-amber'
                              : 'badge-coral-soft'
                        }`}
                      >
                        最佳采分 {record.bestScorePct}%
                      </span>
                    )}

                    <button
                      type="button"
                      className={`btn btn-sm ${isMastered ? 'btn-soft' : 'btn-secondary'}`}
                      style={
                        isMastered
                          ? {
                              backgroundColor: 'var(--color-success-soft)',
                              color: 'var(--color-success-deep)',
                              borderColor: 'rgba(93, 184, 114, 0.45)',
                            }
                          : undefined
                      }
                      onClick={() => onToggleBlankMastered(blank.id, !isMastered)}
                    >
                      {isMastered ? (
                        <>
                          <CheckCircle2 size={14} />
                          <span>已掌握</span>
                        </>
                      ) : (
                        <>
                          <Circle size={14} />
                          <span>标记已掌握</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 讲义上下文与留白题干 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {blank.contextBefore && (
                    <div
                      style={{
                        fontSize: 13,
                        color: 'var(--color-muted)',
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-surface-soft)',
                        borderLeft: '2px solid var(--border-hairline)',
                      }}
                    >
                      <strong>讲义上下文：</strong>
                      <RichText text={blank.contextBefore} />
                    </div>
                  )}

                  <h3 style={{ fontSize: 18, lineHeight: 1.45, color: 'var(--color-ink)' }}>
                    <span style={{ color: 'var(--color-primary)', marginRight: 6 }}>
                      #{idx + 1}
                    </span>
                    <RichText text={blank.prompt} />
                  </h3>
                </div>

                {/* 交互 ①：在线默写区与实时关键词采分扫描 */}
                <div
                  className="card-soft"
                  style={{
                    padding: 16,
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
                    <label
                      htmlFor={`blank-input-${blank.id}`}
                      style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}
                    >
                      在线默写作答（支持实时关键词扫描，共 {blank.keywords.length} 个采分点）：
                    </label>
                    {draft.trim().length > 0 && (
                      <span
                        className={`badge ${
                          evalResult.scorePct >= 80
                            ? 'badge-success'
                            : evalResult.scorePct > 0
                              ? 'badge-amber'
                              : 'badge-cream'
                        }`}
                      >
                        实时命中 {evalResult.matched.length} / {evalResult.total} 个关键词（
                        {evalResult.scorePct}%）
                      </span>
                    )}
                  </div>

                  <textarea
                    id={`blank-input-${blank.id}`}
                    className="textarea-field"
                    rows={3}
                    value={draft}
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({
                        ...prev,
                        [blank.id]: e.target.value,
                      }))
                    }
                    placeholder="在此默写答案要点（不必逐字一致，命中核心术语与数值即可自动采分）…"
                  />

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleCheckBlank(blank)}
                      >
                        <Check size={14} />
                        <span>核对采分点</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setCardAnswerOpen((prev) => ({
                            ...prev,
                            [blank.id]: !isAnswerOpen,
                          }))
                        }
                      >
                        {isAnswerOpen ? <EyeOff size={14} /> : <Eye size={14} />}
                        <span>{isAnswerOpen ? '隐藏权威答案' : '展开权威答案'}</span>
                      </button>

                      {(draft || isChecked) && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => handleResetBlankPractice(blank.id)}
                        >
                          <RotateCcw size={13} />
                          <span>清空重练</span>
                        </button>
                      )}
                    </div>

                    {!isChecked && draft.trim().length > 0 && evalResult.matched.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {evalResult.matched.map((kw, kIdx) => (
                          <span key={kIdx} className="badge badge-success" style={{ fontSize: 11 }}>
                            ✓ {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 点击「核对采分点」后展示完整绿/红采分结果 */}
                  {isChecked && (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-hairline)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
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
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
                          采分点核对结果：关键词匹配度{' '}
                          <span
                            style={{
                              color:
                                evalResult.scorePct >= 80
                                  ? 'var(--color-success-deep)'
                                  : evalResult.scorePct >= 50
                                    ? 'var(--color-warning-deep)'
                                    : 'var(--color-error-deep)',
                            }}
                          >
                            {evalResult.scorePct}%
                          </span>{' '}
                          （命中 {evalResult.matched.length} / {evalResult.total}）
                        </span>
                        {evalResult.scorePct === 100 && !isMastered && (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            style={{
                              backgroundColor: 'var(--color-success-soft)',
                              color: 'var(--color-success-deep)',
                            }}
                            onClick={() => onToggleBlankMastered(blank.id, true)}
                          >
                            <CheckCircle2 size={13} />
                            <span>全部命中 · 设为已掌握</span>
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {blank.keywords.map((kw, kIdx) => {
                          const hit = evalResult.matched.includes(kw);
                          return (
                            <span
                              key={kIdx}
                              className={`badge ${hit ? 'badge-success' : 'badge-error'}`}
                              style={{
                                fontSize: 12,
                                border: hit
                                  ? '1px solid rgba(93, 184, 114, 0.45)'
                                  : '1px solid rgba(198, 69, 69, 0.4)',
                              }}
                            >
                              {hit ? '✓ 命中：' : '✗ 漏答：'}
                              {kw}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* 交互 ②：老师课堂原话 + 权威补全答案（支持 RichText 再挖空） */}
                {isAnswerOpen && (
                  <div
                    style={{
                      padding: 'clamp(12px, 3vw, 14px) clamp(12px, 3vw, 16px)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-surface-card)',
                      border: '1px solid var(--border-hairline)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    {blank.teacherNote && (
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--color-accent-amber-soft)',
                          border: '1.5px solid rgba(232, 165, 90, 0.72)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: '#875516',
                          }}
                        >
                          📌 老师课堂原话
                          {blank.classNoteIndex ? `（重点 #${blank.classNoteIndex}）` : ''}
                        </span>
                        <div
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            color: 'var(--color-ink)',
                            lineHeight: 1.65,
                          }}
                        >
                          <RichText text={blank.teacherNote} />
                        </div>
                      </div>
                    )}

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
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--color-primary-active)',
                        }}
                      >
                        {blank.teacherNote ? '教材权威拓展与采分解析' : '权威讲义补全答案'}
                      </span>

                      <button
                        type="button"
                        className={`btn btn-sm ${isAnswerCloze ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() =>
                          setCardAnswerCloze((prev) => ({
                            ...prev,
                            [blank.id]: !isAnswerCloze,
                          }))
                        }
                      >
                        <span>{isAnswerCloze ? '👁️ 显示完整术语' : '🙈 答案术语再挖空'}</span>
                      </button>
                    </div>

                    <div style={{ fontSize: 15, color: 'var(--color-ink)', lineHeight: 1.7 }}>
                      <RichText text={blank.standardAnswer} cloze={isAnswerCloze} />
                    </div>

                    {blank.examTip && (
                      <div
                        style={{
                          fontSize: 13,
                          color: 'var(--color-body-strong)',
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-hairline-soft)',
                        }}
                      >
                        <strong>💡 命题与易错提示：</strong>
                        <RichText text={blank.examTip} />
                      </div>
                    )}
                  </div>
                )}

                {/* 交互 ③：我的课堂手记 */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    paddingTop: 6,
                    borderTop: '1px dashed var(--border-hairline)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <label
                      htmlFor={`blank-note-${blank.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 500,
                        color: 'var(--color-body-strong)',
                      }}
                    >
                      <PenLine size={14} color="var(--color-primary)" />
                      <span>我的课堂手记（板书补充 / 口诀记忆，将同步写入考前 A4 小抄）</span>
                    </label>
                    {savedToastId === blank.id && (
                      <span className="badge badge-success" style={{ fontSize: 11 }}>
                        ✓ 手记已保存
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <textarea
                      id={`blank-note-${blank.id}`}
                      className="textarea-field"
                      rows={2}
                      style={{ flex: '1 1 min(100%, 240px)', minWidth: 0 }}
                      value={noteValue}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [blank.id]: e.target.value,
                        }))
                      }
                      placeholder="记录老师课上补充的口诀、例子或易混提醒…"
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ height: 40 }}
                      onClick={() => handleSaveNote(blank.id)}
                    >
                      <Save size={14} />
                      <span>保存手记</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BlanksStudioView;
