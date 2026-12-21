import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Download,
  FileText,
  FlaskConical,
  Layers,
  LayoutDashboard,
  Menu,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  TriangleAlert,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { allBlanks, allChapters, allFlashcards } from '../data';
import { ChapterId, TabId, UserProgressState } from '../types/soil';
import { exportProgressJson, importProgressJson } from '../utils/storage';

export interface LayoutProps {
  activeTab: TabId;
  activeChapterId?: ChapterId;
  searchQuery: string;
  progress: UserProgressState;
  onSelectTab: (
    tab: TabId,
    opts?: {
      chapterId?: ChapterId;
      blankId?: string;
      search?: string;
      onlyUserNotes?: boolean;
      lab?: 'texture' | 'water' | 'colloid' | 'nitrogen';
    },
  ) => void;
  onSearchSubmit: (keyword: string) => void;
  onImportProgress: (next: UserProgressState) => void;
  onResetProgress: () => void;
  children: React.ReactNode;
}

interface SearchHit {
  kind: 'kp' | 'blank';
  chapterId: ChapterId;
  title: string;
  sub: string;
  blankId?: string;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  activeChapterId,
  searchQuery,
  progress,
  onSelectTab,
  onSearchSubmit,
  onImportProgress,
  onResetProgress,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 统计各项进度指标
  const stats = useMemo(() => {
    const totalKps = allChapters.reduce(
      (sum, ch) => sum + ch.sections.reduce((s, sec) => s + sec.points.length, 0),
      0,
    );
    const masteredKps = progress.masteredKpIds.length;
    const totalBlanks = allBlanks.length;
    const masteredBlanks = allBlanks.filter((b) => progress.blankRecords[b.id]?.mastered).length;
    const userNotesCount = allBlanks.filter((b) => b.isUserClassNote).length;

    const now = Date.now();
    const dueCards = allFlashcards.filter((card) => {
      const state = progress.sm2[card.id];
      return !state || state.nextReview <= now;
    }).length;

    const mistakeCount = Object.keys(progress.mistakes).length;
    const overallPct =
      totalKps + totalBlanks > 0
        ? Math.round(((masteredKps + masteredBlanks) / (totalKps + totalBlanks)) * 100)
        : 0;

    return {
      totalKps,
      masteredKps,
      totalBlanks,
      masteredBlanks,
      userNotesCount,
      dueCards,
      mistakeCount,
      overallPct,
    };
  }, [progress]);

  // 顶栏实时检索候选
  const liveHits = useMemo<SearchHit[]>(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    for (const ch of allChapters) {
      for (const sec of ch.sections) {
        for (const kp of sec.points) {
          if (
            kp.title.toLowerCase().includes(q) ||
            kp.summary.toLowerCase().includes(q) ||
            (kp.tags ?? []).some((t) => t.toLowerCase().includes(q))
          ) {
            hits.push({
              kind: 'kp',
              chapterId: ch.id,
              title: kp.title,
              sub: `第${ch.number}章 · ${kp.sourcePdf} P${kp.sourcePage}`,
            });
          }
          if (hits.length >= 6) break;
        }
        if (hits.length >= 6) break;
      }
      if (hits.length >= 6) break;
    }

    for (const blank of allBlanks) {
      if (hits.length >= 10) break;
      if (
        blank.prompt.toLowerCase().includes(q) ||
        blank.standardAnswer.toLowerCase().includes(q) ||
        blank.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        hits.push({
          kind: 'blank',
          chapterId: blank.chapterId,
          title: blank.prompt,
          sub: `课堂留白 · ${blank.sourcePdf} P${blank.sourcePage}`,
          blankId: blank.id,
        });
      }
    }

    return hits;
  }, [searchInput]);

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: 'coral' | 'amber' | 'cream';
  }> = [
    { id: 'dashboard', label: '复习总览', icon: <LayoutDashboard size={17} /> },
    { id: 'atlas', label: '知识图谱', icon: <BookOpen size={17} /> },
    {
      id: 'blanks',
      label: '课堂留白重点',
      icon: <Sparkles size={17} />,
      badge: `${stats.masteredBlanks}/${stats.totalBlanks}`,
      badgeTone: 'coral',
    },
    { id: 'labs', label: '交互实验室', icon: <FlaskConical size={17} /> },
    {
      id: 'flashcards',
      label: '记忆闪卡',
      icon: <Layers size={17} />,
      badge: stats.dueCards > 0 ? `${stats.dueCards} 待学` : '已清',
      badgeTone: stats.dueCards > 0 ? 'amber' : 'cream',
    },
    { id: 'drills', label: '考前闪电战', icon: <Zap size={17} /> },
    { id: 'exam', label: '仿真考场', icon: <ClipboardCheck size={17} /> },
    {
      id: 'mistakes',
      label: '错题本',
      icon: <TriangleAlert size={17} />,
      badge: stats.mistakeCount > 0 ? stats.mistakeCount : undefined,
      badgeTone: 'coral',
    },
    { id: 'print', label: '考前 A4 小抄', icon: <Printer size={17} /> },
  ];

  const handleDownloadBackup = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `基础土壤学复习进度_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg({ type: 'ok', text: '已导出 JSON 学习进度备份文件。' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = importProgressJson(String(reader.result ?? ''));
        onImportProgress(parsed);
        setBackupMsg({ type: 'ok', text: `成功恢复备份文件（${file.name}）。` });
      } catch (err) {
        setBackupMsg({
          type: 'err',
          text: err instanceof Error ? err.message : '导入失败，请检查 JSON 文件格式。',
        });
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleImportPaste = () => {
    if (!pasteJson.trim()) {
      setBackupMsg({ type: 'err', text: '请先粘贴导出的 JSON 文本。' });
      return;
    }
    try {
      const parsed = importProgressJson(pasteJson);
      onImportProgress(parsed);
      setPasteJson('');
      setBackupMsg({ type: 'ok', text: '已从文本成功导入学习进度！' });
    } catch (err) {
      setBackupMsg({
        type: 'err',
        text: err instanceof Error ? err.message : '解析 JSON 失败。',
      });
    }
  };

  const handleNavClick = (tab: TabId, chapterId?: ChapterId) => {
    onSelectTab(tab, chapterId ? { chapterId } : undefined);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      {/* 移动端遮罩 */}
      {mobileMenuOpen && (
        <div
          className="no-print"
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 20, 19, 0.35)',
            zIndex: 25,
          }}
        />
      )}

      {/* 左侧导航栏 */}
      <aside className={`app-sidebar no-print${mobileMenuOpen ? ' mobile-open' : ''}`}>
        <div
          style={{
            padding: '20px 18px 16px',
            borderBottom: '1px solid var(--border-hairline)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            {/* 土壤剖面三层标识图形 */}
            <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#181715" />
              <path d="M7 21h18v3.5H7z" fill="#a9583e" />
              <path d="M7 15.5h18v3.5H7z" fill="#cc785c" />
              <path d="M16 6.5c-2.6 0-4.6 2.1-4.6 4.8 0 1 .3 1.9.8 2.6h7.6c.5-.7.8-1.6.8-2.6 0-2.7-2-4.8-4.6-4.8z" fill="#5db8a6" />
            </svg>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 16,
                  color: 'var(--color-ink)',
                  lineHeight: 1.25,
                }}
              >
                基础土壤学
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                2026 期末复习台
              </div>
            </div>
          </button>

          <button
            type="button"
            className="btn-icon-circle mobile-only-btn"
            aria-label="关闭导航"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        {/* 主功能模块列表 */}
        <nav style={{ padding: '14px 12px 10px', display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              color: 'var(--color-muted-soft)',
              padding: '4px 10px 6px',
            }}
          >
            学习工作台
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--border-hairline)' : 'transparent',
                  backgroundColor: isActive ? 'var(--bg-canvas)' : 'transparent',
                  color: isActive ? 'var(--color-ink)' : 'var(--color-body)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: 14,
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxShadow: isActive ? 'var(--shadow-subtle)' : 'none',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ color: isActive ? 'var(--color-primary)' : 'var(--color-muted)' }}>
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`badge ${
                      item.badgeTone === 'coral'
                        ? 'badge-coral-soft'
                        : item.badgeTone === 'amber'
                          ? 'badge-amber'
                          : 'badge-cream'
                    }`}
                    style={{ fontSize: 11, padding: '2px 8px' }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 六章讲义快捷定位 */}
        <div
          style={{
            padding: '10px 12px 20px',
            marginTop: 4,
            borderTop: '1px solid var(--border-hairline-soft)',
            flex: 1,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              color: 'var(--color-muted-soft)',
              padding: '6px 10px 8px',
            }}
          >
            六章讲义直达（16份PDF）
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {allChapters.map((ch) => {
              const total = ch.sections.reduce((s, sec) => s + sec.points.length, 0);
              const done = ch.sections.reduce(
                (s, sec) =>
                  s + sec.points.filter((p) => progress.masteredKpIds.includes(p.id)).length,
                0,
              );
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              const isChapterSelected = activeTab === 'atlas' && activeChapterId === ch.id;

              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleNavClick('atlas', ch.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid',
                    borderColor: isChapterSelected ? 'var(--color-primary)' : 'transparent',
                    backgroundColor: isChapterSelected
                      ? 'var(--bg-canvas)'
                      : 'rgba(250, 249, 245, 0.5)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 13,
                      color: 'var(--color-ink)',
                      fontWeight: 500,
                    }}
                  >
                    <span>
                      第{ch.number}章 · {ch.shortTitle}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>{pct}%</span>
                  </div>
                  <div
                    style={{
                      height: 4,
                      width: '100%',
                      borderRadius: 999,
                      backgroundColor: 'var(--border-hairline)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        backgroundColor:
                          pct === 100 ? 'var(--color-success)' : 'var(--color-primary)',
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* 右侧主区域 */}
      <div className="app-main">
        <header className="app-topbar no-print">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              flex: 1,
              minWidth: 0,
              maxWidth: 560,
            }}
          >
            <button
              type="button"
              className="btn-icon-circle mobile-only-btn"
              aria-label="打开菜单"
              onClick={() => setMobileMenuOpen(true)}
              style={{ flexShrink: 0 }}
            >
              <Menu size={17} />
            </button>

            {/* 全局搜索框 */}
            <form
              style={{ position: 'relative', flex: 1, minWidth: 0 }}
              onSubmit={(e) => {
                e.preventDefault();
                setSearchFocused(false);
                onSearchSubmit(searchInput.trim());
              }}
            >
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
                value={searchInput}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="检索知识点、留白、公式或关键词…"
                style={{ paddingLeft: 36, paddingRight: searchInput ? 34 : 12, height: 38 }}
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => {
                    setSearchInput('');
                    onSearchSubmit('');
                  }}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-muted)',
                    cursor: 'pointer',
                    padding: 2,
                  }}
                >
                  <X size={14} />
                </button>
              )}

              {/* 下拉快速命中面板 */}
              {searchFocused && liveHits.length > 0 && (
                <div
                  className="card-canvas"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    padding: 8,
                    boxShadow: '0 10px 28px rgba(20, 20, 19, 0.14)',
                    zIndex: 50,
                    maxHeight: 360,
                    overflowY: 'auto',
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--color-muted)',
                      padding: '4px 8px 6px',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>匹配结果（点击跳转）</span>
                    <span>回车搜索全文</span>
                  </div>
                  {liveHits.map((hit, i) => (
                    <button
                      key={`${hit.kind}-${i}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        if (hit.kind === 'blank' && hit.blankId) {
                          onSelectTab('blanks', { blankId: hit.blankId });
                        } else {
                          onSelectTab('atlas', {
                            chapterId: hit.chapterId,
                            search: searchInput.trim(),
                          });
                        }
                      }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--bg-surface-soft)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 13,
                          fontWeight: 500,
                          color: 'var(--color-ink)',
                        }}
                      >
                        <span
                          className={`badge ${
                            hit.kind === 'blank' ? 'badge-coral-soft' : 'badge-cream'
                          }`}
                          style={{ fontSize: 10, padding: '1px 6px' }}
                        >
                          {hit.kind === 'blank' ? '留白' : '图谱'}
                        </span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {hit.title}
                        </span>
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--color-muted)' }}>{hit.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* 顶栏右侧：总进度胶囊（桌面） + 备份弹窗按钮 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <div
              className="badge badge-cream hide-mobile"
              style={{
                padding: '6px 12px',
                border: '1px solid var(--border-hairline)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
              title="综合掌握率（知识点 + 课堂留白）"
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor:
                    stats.overallPct >= 80 ? 'var(--color-success)' : 'var(--color-primary)',
                }}
              />
              <span>复习进度 {stats.overallPct}%</span>
              <span style={{ color: 'var(--color-muted)', fontSize: 12 }}>
                留白 {stats.masteredBlanks}/{stats.totalBlanks}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label="进度备份"
              onClick={() => {
                setBackupMsg(null);
                setConfirmReset(false);
                setBackupOpen(true);
              }}
              style={{ flexShrink: 0 }}
            >
              <FileText size={14} />
              <span className="hide-mobile">进度备份</span>
            </button>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      {/* 手机端固定底部五键导航栏 */}
      <nav className="mobile-bottom-nav no-print" aria-label="移动端主导航">
        {[
          {
            key: 'dashboard',
            label: '总览',
            icon: <LayoutDashboard size={18} />,
            active: activeTab === 'dashboard',
            onClick: () => handleNavClick('dashboard'),
          },
          {
            key: 'blanks',
            label: '课堂重点',
            icon: <Sparkles size={18} />,
            badge: stats.userNotesCount > 0 ? stats.userNotesCount : stats.totalBlanks,
            active: activeTab === 'blanks',
            onClick: () => {
              onSelectTab('blanks', { onlyUserNotes: true });
              setMobileMenuOpen(false);
            },
          },
          {
            key: 'atlas',
            label: '图谱',
            icon: <BookOpen size={18} />,
            active: activeTab === 'atlas',
            onClick: () => handleNavClick('atlas'),
          },
          {
            key: 'labs',
            label: '实验室',
            icon: <FlaskConical size={18} />,
            active: activeTab === 'labs',
            onClick: () => handleNavClick('labs'),
          },
          {
            key: 'more',
            label: '更多',
            icon: <Menu size={18} />,
            active:
              mobileMenuOpen ||
              ['flashcards', 'drills', 'exam', 'mistakes', 'print'].includes(activeTab),
            onClick: () => setMobileMenuOpen(true),
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              background: 'transparent',
              border: 'none',
              padding: '4px 2px',
              cursor: 'pointer',
              color: item.active ? 'var(--color-primary)' : 'var(--color-muted)',
              fontWeight: item.active ? 600 : 500,
              fontSize: 11,
            }}
          >
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              {item.icon}
              {item.badge !== undefined && (
                <span
                  style={{
                    position: 'absolute',
                    top: -5,
                    right: -12,
                    minWidth: 16,
                    height: 15,
                    padding: '0 4px',
                    borderRadius: 999,
                    backgroundColor: 'var(--color-primary)',
                    color: '#fff',
                    fontSize: 10,
                    lineHeight: '15px',
                    fontWeight: 600,
                  }}
                >
                  {item.badge}
                </span>
              )}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* JSON 学习进度备份与导入弹窗 */}
      {backupOpen && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 20, 19, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 60,
          }}
          onClick={() => setBackupOpen(false)}
        >
          <div
            className="card-canvas"
            style={{
              width: 'min(560px, calc(100vw - 24px))',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 20px 50px rgba(20, 20, 19, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 18 }}>离线学习进度备份与恢复</h3>
                <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 2 }}>
                  进度自动保存于当前浏览器本地存储（soil_review_2026_v1），建议考前导出 JSON 备份。
                </p>
              </div>
              <button
                type="button"
                className="btn-icon-circle"
                onClick={() => setBackupOpen(false)}
                aria-label="关闭弹窗"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn btn-primary" onClick={handleDownloadBackup}>
                <Download size={16} />
                <span>导出进度 JSON</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} />
                <span>从文件导入恢复</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-body-strong)' }}>
                或粘贴备份 JSON 内容恢复：
              </label>
              <textarea
                className="textarea-field"
                rows={4}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder='{"schema":"soil_review_2026_v1","data":{...}}'
                style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button type="button" className="btn btn-soft btn-sm" onClick={handleImportPaste}>
                  <span>解析并导入文本</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--color-error)' }}
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={13} />
                    <span>清空本地进度</span>
                  </button>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--color-error)' }}>确认清空？</span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{
                        backgroundColor: 'var(--color-error)',
                        color: '#fff',
                      }}
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                        setBackupMsg({ type: 'ok', text: '已清空所有本地学习记录。' });
                      }}
                    >
                      确认清空
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setConfirmReset(false)}
                    >
                      取消
                    </button>
                  </div>
                )}
              </div>
            </div>

            {backupMsg && (
              <div
                className={`badge ${backupMsg.type === 'ok' ? 'badge-success' : 'badge-error'}`}
                style={{ padding: '8px 12px', borderRadius: 'var(--radius-md)' }}
              >
                {backupMsg.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
