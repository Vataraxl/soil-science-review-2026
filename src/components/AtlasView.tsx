import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  FileText,
  Filter,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { allBlanks, allChapters } from '../data';
import {
  ChapterId,
  ClassroomBlank,
  KnowledgePoint,
  UserProgressState,
} from '../types/soil';
import RichText from './RichText';

export interface AtlasViewProps {
  progress: UserProgressState;
  initialChapterId?: ChapterId;
  initialSearch?: string;
  onToggleMastered: (kpId: string) => void;
  onJumpToBlank: (blankId: string) => void;
}

/**
 * 全书知识图谱视图：
 * 1. 支持按 6 章讲义切换、实时关键词检索、仅看含课堂留白知识点、仅看未掌握过滤；
 * 2. 支持一键开启/关闭「挖空背诵（Cloze）」模式并可一键重新全部遮盖；
 * 3. 展示来源 PDF 与原页码、结构化要点、对比表格、深色公式面板与课堂留白直达跳转。
 */
export const AtlasView: React.FC<AtlasViewProps> = ({
  progress,
  initialChapterId,
  initialSearch,
  onToggleMastered,
  onJumpToBlank,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<ChapterId | 'all'>(
    initialChapterId ?? 'all',
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch ?? '');
  const [clozeMode, setClozeMode] = useState<boolean>(false);
  const [clozeResetKey, setClozeResetKey] = useState<number>(0);
  const [onlyBlankRelated, setOnlyBlankRelated] = useState<boolean>(false);
  const [onlyUnmastered, setOnlyUnmastered] = useState<boolean>(false);

  // 响应外部导航（如侧边栏点选章节或顶栏全局搜索）
  useEffect(() => {
    if (initialChapterId) {
      setSelectedChapter(initialChapterId);
    }
  }, [initialChapterId]);

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearchQuery(initialSearch);
      if (initialSearch.trim() !== '' && !initialChapterId) {
        setSelectedChapter('all');
      }
    }
  }, [initialSearch, initialChapterId]);

  // 索引所有课堂留白条目，方便关联跳转
  const blankById = useMemo(() => {
    const map = new Map<string, ClassroomBlank>();
    for (const blank of allBlanks) {
      map.set(blank.id, blank);
    }
    return map;
  }, []);

  const masteredSet = useMemo(
    () => new Set(progress.masteredKpIds),
    [progress.masteredKpIds],
  );

  // 全局与分章统计
  const overallStats = useMemo(() => {
    let totalKps = 0;
    let totalBlankKps = 0;
    const perChapter: Record<string, { total: number; mastered: number }> = {};

    for (const ch of allChapters) {
      let chTotal = 0;
      let chMastered = 0;
      for (const sec of ch.sections) {
        for (const kp of sec.points) {
          totalKps += 1;
          chTotal += 1;
          if (masteredSet.has(kp.id)) {
            chMastered += 1;
          }
          if (kp.isBlankRelated || kp.blankId) {
            totalBlankKps += 1;
          }
        }
      }
      perChapter[ch.id] = { total: chTotal, mastered: chMastered };
    }

    return {
      totalKps,
      masteredKps: progress.masteredKpIds.length,
      totalBlankKps,
      perChapter,
    };
  }, [masteredSet, progress.masteredKpIds.length]);

  const resolveLinkedBlank = (
    kp: KnowledgePoint,
    chapterId: ChapterId,
  ): ClassroomBlank | undefined => {
    if (kp.blankId && blankById.has(kp.blankId)) {
      return blankById.get(kp.blankId);
    }
    if (kp.isBlankRelated) {
      return (
        allBlanks.find(
          (b) => b.chapterId === chapterId && b.sourcePage === kp.sourcePage,
        ) ?? allBlanks.find((b) => b.chapterId === chapterId)
      );
    }
    return undefined;
  };

  // 按章节、留白标记、掌握状态与关键词筛选知识点
  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return allChapters
      .filter((ch) => selectedChapter === 'all' || ch.id === selectedChapter)
      .map((ch) => {
        const sections = ch.sections
          .map((sec) => {
            const points = sec.points.filter((kp) => {
              const isBlank = Boolean(kp.isBlankRelated || kp.blankId);
              if (onlyBlankRelated && !isBlank) return false;
              if (onlyUnmastered && masteredSet.has(kp.id)) return false;

              if (!q) return true;

              const haystacks: string[] = [
                kp.title,
                kp.summary,
                kp.sourcePdf,
                `p${kp.sourcePage}`,
                `第${kp.sourcePage}页`,
                sec.title,
                ch.title,
                ch.shortTitle,
                ...(kp.bullets ?? []),
                ...(kp.tags ?? []),
              ];

              if (kp.formula) {
                haystacks.push(
                  kp.formula.name,
                  kp.formula.expression,
                  kp.formula.meaning,
                  kp.formula.typicalValues ?? '',
                );
              }
              if (kp.table) {
                haystacks.push(
                  kp.table.title,
                  ...kp.table.headers,
                  ...kp.table.rows.flat(),
                  kp.table.note ?? '',
                );
              }

              return haystacks.some((text) => text.toLowerCase().includes(q));
            });

            return { ...sec, points };
          })
          .filter((sec) => sec.points.length > 0);

        return { chapter: ch, sections };
      })
      .filter((entry) => entry.sections.length > 0);
  }, [selectedChapter, searchQuery, onlyBlankRelated, onlyUnmastered, masteredSet]);

  const matchedCount = useMemo(
    () =>
      filteredChapters.reduce(
        (sum, entry) =>
          sum + entry.sections.reduce((s, sec) => s + sec.points.length, 0),
        0,
      ),
    [filteredChapters],
  );

  const handleResetFilters = () => {
    setSelectedChapter('all');
    setSearchQuery('');
    setOnlyBlankRelated(false);
    setOnlyUnmastered(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      {/* 顶部控制台：标题、挖空开关、章节切换与多维筛选 */}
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-coral-soft">
                <BookOpen size={13} />
                <span>2026 讲义全书图谱</span>
              </span>
              <span className="badge badge-cream">
                已掌握 {overallStats.masteredKps} / {overallStats.totalKps} 个知识点
              </span>
              <span className="badge badge-amber">
                含课堂留白关联 {overallStats.totalBlankKps} 项
              </span>
            </div>
            <h1 style={{ fontSize: 28 }}>土壤学知识图谱与挖空背诵</h1>
            <p style={{ fontSize: 14, color: 'var(--color-muted)' }}>
              按 16 份授课讲义原文页码梳理核心概念、对比表格与公式推导，可随时开启一键挖空检验记忆。
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${clozeMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setClozeMode((prev) => !prev)}
            >
              {clozeMode ? <Eye size={16} /> : <EyeOff size={16} />}
              <span>{clozeMode ? '🙈 退出挖空背诵' : '🙈 一键挖空背诵（Cloze）'}</span>
            </button>

            {clozeMode && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setClozeResetKey((k) => k + 1)}
                title="将所有已翻开的术语重新遮盖"
              >
                <RotateCcw size={14} />
                <span>全部重新遮盖</span>
              </button>
            )}
          </div>
        </div>

        {/* 6 章切换胶囊栏 */}
        <div className="scroll-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className={`tab-pill${selectedChapter === 'all' ? ' active' : ''}`}
            onClick={() => setSelectedChapter('all')}
          >
            <span>全部章节</span>
            <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
              ({overallStats.totalKps})
            </span>
          </button>

          {allChapters.map((ch) => {
            const st = overallStats.perChapter[ch.id] ?? { total: 0, mastered: 0 };
            const active = selectedChapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                className={`tab-pill${active ? ' active' : ''}`}
                onClick={() => setSelectedChapter(ch.id)}
              >
                <span>
                  第{ch.number}章 · {ch.shortTitle}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    color:
                      st.mastered === st.total && st.total > 0
                        ? 'var(--color-success-deep)'
                        : 'var(--color-muted)',
                  }}
                >
                  {st.mastered}/{st.total}
                </span>
              </button>
            );
          })}
        </div>

        {/* 关键词实时搜索与专题筛选开关 */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 min(100%, 240px)', minWidth: 0 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              className="input-field"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="实时过滤知识点标题、术语、公式、PDF 文件名或页码…"
              style={{ paddingLeft: 36, paddingRight: searchQuery ? 34 : 14 }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="清除搜索关键词"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`tab-pill${onlyBlankRelated ? ' active' : ''}`}
            style={{
              border: onlyBlankRelated
                ? '1px solid var(--color-primary)'
                : '1px solid var(--border-hairline)',
              backgroundColor: onlyBlankRelated ? 'var(--color-primary-soft)' : 'var(--bg-canvas)',
              color: onlyBlankRelated ? 'var(--color-primary-active)' : 'var(--color-body)',
            }}
            onClick={() => setOnlyBlankRelated((v) => !v)}
          >
            <Sparkles size={14} />
            <span>仅看含课堂留白知识点</span>
          </button>

          <button
            type="button"
            className={`tab-pill${onlyUnmastered ? ' active' : ''}`}
            style={{
              border: onlyUnmastered
                ? '1px solid var(--color-primary)'
                : '1px solid var(--border-hairline)',
              backgroundColor: onlyUnmastered ? 'var(--bg-surface-card)' : 'var(--bg-canvas)',
            }}
            onClick={() => setOnlyUnmastered((v) => !v)}
          >
            <Filter size={14} />
            <span>仅看未掌握</span>
          </button>

          <span style={{ fontSize: 13, color: 'var(--color-muted)', marginLeft: 'auto' }}>
            当前匹配 <strong>{matchedCount}</strong> 项
          </span>
        </div>

        {/* 挖空模式提示条 */}
        {clozeMode && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-primary-soft)',
              border: '1px solid rgba(204, 120, 92, 0.35)',
              color: 'var(--color-primary-active)',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>
              🙈 <strong>挖空背诵模式已激活：</strong>
              讲义中的核心术语已自动转为橙色遮罩胶囊，先在脑中默念，再点击胶囊即可翻开核对。
            </span>
          </div>
        )}
      </section>

      {/* 空结果兜底 */}
      {filteredChapters.length === 0 ? (
        <div
          className="card-canvas"
          style={{
            padding: 'clamp(22px, 4vw, 40px) clamp(16px, 3vw, 24px)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <p style={{ fontSize: 16, fontWeight: 500, color: 'var(--color-ink)' }}>
            没有符合当前筛选条件的知识点
          </p>
          <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>
            可以尝试清空搜索词，或关闭“仅看含课堂留白 / 未掌握”筛选开关。
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
            恢复显示全部知识点
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {filteredChapters.map(({ chapter, sections }) => {
            const chStat = overallStats.perChapter[chapter.id] ?? { total: 0, mastered: 0 };
            return (
              <section
                key={chapter.id}
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                {/* 章节概览卡片 */}
                <div
                  className="card-soft"
                  style={{
                    padding: 'clamp(14px, 3vw, 18px) clamp(14px, 3vw, 22px)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="badge badge-coral">第 {chapter.number} 章</span>
                        <h2 style={{ fontSize: 22 }}>{chapter.title}</h2>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 4 }}>
                        {chapter.subtitle}
                      </p>
                    </div>
                    <span className="badge badge-cream">
                      本章已掌握 {chStat.mastered}/{chStat.total} · 课堂留白 {chapter.blanks.length} 条
                    </span>
                  </div>

                  {/* 对应讲义 PDF 来源与高频考点 */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>讲义来源：</span>
                    {chapter.sourcePdfs.map((pdf) => (
                      <span
                        key={pdf}
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-hairline)',
                          color: 'var(--color-body)',
                          maxWidth: '100%',
                          wordBreak: 'break-word',
                        }}
                      >
                        {pdf}
                      </span>
                    ))}
                  </div>

                  {chapter.examFocus.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--color-primary-active)', fontWeight: 500 }}>
                        高频考点：
                      </span>
                      {chapter.examFocus.map((focus, idx) => (
                        <span key={idx} className="badge badge-coral-soft" style={{ fontSize: 11 }}>
                          {focus}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* 小节与知识点卡片 */}
                {sections.map((sec) => (
                  <div
                    key={sec.id}
                    style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        padding: '4px 4px 2px',
                        borderBottom: '1px solid var(--border-hairline)',
                      }}
                    >
                      <h3 style={{ fontSize: 17 }}>
                        <span style={{ color: 'var(--color-primary)', marginRight: 8 }}>
                          {sec.code}
                        </span>
                        {sec.title}
                      </h3>
                      <span style={{ fontSize: 12, color: 'var(--color-muted)', maxWidth: '100%', wordBreak: 'break-word' }}>
                        {sec.sourcePdfs.join(' · ')}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {sec.points.map((kp) => {
                        const isMastered = masteredSet.has(kp.id);
                        const isBlank = Boolean(kp.isBlankRelated || kp.blankId);
                        const linkedBlank = resolveLinkedBlank(kp, chapter.id);

                        return (
                          <article
                            key={kp.id}
                            className="card-canvas"
                            style={{
                              padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 22px)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 12,
                              minWidth: 0,
                              borderLeft: isBlank
                                ? '4px solid var(--color-primary)'
                                : isMastered
                                  ? '4px solid var(--color-success)'
                                  : '1px solid var(--border-hairline)',
                            }}
                          >
                            {/* 卡片头部：标题 + 来源徽章 + 已掌握按钮 */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                flexWrap: 'wrap',
                                gap: 10,
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 min(100%, 240px)', minWidth: 0 }}>
                                <h4 style={{ fontSize: 18, lineHeight: 1.35 }}>{kp.title}</h4>
                                {kp.tags && kp.tags.length > 0 && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {kp.tags.map((tag, idx) => (
                                      <span
                                        key={idx}
                                        className="badge badge-cream"
                                        style={{ fontSize: 11, padding: '2px 8px' }}
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span
                                  className="badge badge-cream"
                                  style={{
                                    fontSize: 12,
                                    border: '1px solid var(--border-hairline)',
                                    maxWidth: '100%',
                                    wordBreak: 'break-word',
                                  }}
                                  title={`讲义原文件：${kp.sourcePdf}`}
                                >
                                  <FileText size={12} />
                                  <span>
                                    {kp.sourcePdf} · 第 {kp.sourcePage} 页
                                  </span>
                                </span>

                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    isMastered ? 'btn-soft' : 'btn-secondary'
                                  }`}
                                  style={
                                    isMastered
                                      ? {
                                          backgroundColor: 'var(--color-success-soft)',
                                          color: 'var(--color-success-deep)',
                                          borderColor: 'rgba(93, 184, 114, 0.45)',
                                        }
                                      : undefined
                                  }
                                  onClick={() => onToggleMastered(kp.id)}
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

                            {/* 课堂留白重点联动标记条 */}
                            {isBlank && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  flexWrap: 'wrap',
                                  gap: 10,
                                  padding: '9px 14px',
                                  borderRadius: 'var(--radius-md)',
                                  backgroundColor: 'var(--color-primary-soft)',
                                  border: '1px solid rgba(204, 120, 92, 0.35)',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    fontSize: 13,
                                    color: 'var(--color-primary-active)',
                                    fontWeight: 500,
                                    flex: '1 1 min(100%, 220px)',
                                    minWidth: 0,
                                  }}
                                >
                                  <span>📝 课堂留白重点</span>
                                  {linkedBlank && (
                                    <span
                                      style={{
                                        fontWeight: 400,
                                        color: 'var(--color-body-strong)',
                                      }}
                                    >
                                      · {linkedBlank.prompt}
                                    </span>
                                  )}
                                </div>
                                {linkedBlank && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => onJumpToBlank(linkedBlank.id)}
                                  >
                                    <span>前往留白工作台默写</span>
                                    <ArrowRight size={13} />
                                  </button>
                                )}
                              </div>
                            )}

                            {/* 摘要精讲 */}
                            <div style={{ fontSize: 15, color: 'var(--color-body)', lineHeight: 1.7 }}>
                              <RichText
                                key={`${kp.id}-sum-${clozeMode}-${clozeResetKey}`}
                                text={kp.summary}
                                cloze={clozeMode}
                              />
                            </div>

                            {/* 结构化要点清单 */}
                            {kp.bullets && kp.bullets.length > 0 && (
                              <ul
                                style={{
                                  margin: 0,
                                  paddingLeft: 18,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                  fontSize: 14,
                                  color: 'var(--color-body)',
                                }}
                              >
                                {kp.bullets.map((bullet, bIdx) => (
                                  <li key={bIdx} style={{ lineHeight: 1.65 }}>
                                    <RichText
                                      key={`${kp.id}-b-${bIdx}-${clozeMode}-${clozeResetKey}`}
                                      text={bullet}
                                      cloze={clozeMode}
                                    />
                                  </li>
                                ))}
                              </ul>
                            )}

                            {/* 结构化对比表 */}
                            {kp.table && (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                  marginTop: 4,
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: 'var(--color-ink)',
                                  }}
                                >
                                  {kp.table.title}
                                </div>
                                <div className="soil-table-wrap">
                                  <table className="soil-table">
                                    <thead>
                                      <tr>
                                        {kp.table.headers.map((header, hIdx) => (
                                          <th key={hIdx}>{header}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {kp.table.rows.map((row, rIdx) => (
                                        <tr key={rIdx}>
                                          {row.map((cell, cIdx) => (
                                            <td key={cIdx}>
                                              <RichText
                                                key={`${kp.id}-t-${rIdx}-${cIdx}-${clozeMode}-${clozeResetKey}`}
                                                text={cell}
                                                cloze={clozeMode}
                                              />
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                {kp.table.note && (
                                  <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                                    注：
                                    <RichText
                                      key={`${kp.id}-tnote-${clozeMode}-${clozeResetKey}`}
                                      text={kp.table.note}
                                      cloze={clozeMode}
                                    />
                                  </div>
                                )}
                              </div>
                            )}

                            {/* 公式展窗：深炭褐表达式 + 暖色高对比含义说明 */}
                            {kp.formula && (
                              <div
                                style={{
                                  borderRadius: 'var(--radius-md)',
                                  overflow: 'hidden',
                                  border: '1px solid var(--border-dark)',
                                  marginTop: 4,
                                }}
                              >
                                <div
                                  className="formula-panel"
                                  style={{ borderRadius: 0 }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      fontSize: 13,
                                      fontWeight: 600,
                                      color: 'var(--color-on-dark)',
                                    }}
                                  >
                                    <span>公式 · {kp.formula.name}</span>
                                    <span style={{ fontSize: 11, color: 'var(--color-on-dark-soft)' }}>
                                      P{kp.sourcePage}
                                    </span>
                                  </div>
                                  <div className="formula-expr">{kp.formula.expression}</div>
                                </div>
                                <div
                                  style={{
                                    backgroundColor: 'var(--bg-surface-soft)',
                                    padding: '10px 16px',
                                    fontSize: 13,
                                    color: 'var(--color-body)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 4,
                                  }}
                                >
                                  <div>
                                    <strong style={{ color: 'var(--color-ink)' }}>物理意义与参数：</strong>
                                    <RichText
                                      key={`${kp.id}-fm-${clozeMode}-${clozeResetKey}`}
                                      text={kp.formula.meaning}
                                      cloze={clozeMode}
                                    />
                                  </div>
                                  {kp.formula.typicalValues && (
                                    <div style={{ color: 'var(--color-muted)' }}>
                                      <strong style={{ color: 'var(--color-body-strong)' }}>
                                        常见取值参考：
                                      </strong>
                                      <RichText
                                        key={`${kp.id}-fv-${clozeMode}-${clozeResetKey}`}
                                        text={kp.formula.typicalValues}
                                        cloze={clozeMode}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AtlasView;
