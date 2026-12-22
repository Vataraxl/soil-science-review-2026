import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Download,
  FlaskConical,
  Layers,
  MapPin,
  Printer,
  Sparkles,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import { allBlanks, allChapters, allFlashcards } from '../data';
import { ChapterId, TabId, UserProgressState } from '../types/soil';

export interface DashboardViewProps {
  progress: UserProgressState;
  onNavigate: (
    tab: TabId,
    opts?: {
      chapterId?: ChapterId;
      search?: string;
      blankId?: string;
      onlyUserNotes?: boolean;
      lab?: 'texture' | 'water' | 'colloid' | 'nitrogen';
    },
  ) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ progress, onNavigate }) => {
  const summary = useMemo(() => {
    const totalKps = allChapters.reduce(
      (sum, ch) => sum + ch.sections.reduce((s, sec) => s + sec.points.length, 0),
      0,
    );
    const masteredKps = progress.masteredKpIds.length;
    const totalBlanks = allBlanks.length;
    const masteredBlanks = allBlanks.filter((b) => progress.blankRecords[b.id]?.mastered).length;
    const practicedBlanks = allBlanks.filter(
      (b) => progress.blankRecords[b.id]?.bestScorePct !== undefined,
    ).length;

    const now = Date.now();
    const dueCards = allFlashcards.filter((c) => {
      const state = progress.sm2[c.id];
      return !state || state.nextReview <= now;
    }).length;
    const masteredCards = allFlashcards.filter((c) => (progress.sm2[c.id]?.reps ?? 0) >= 2).length;

    const mistakesList = Object.values(progress.mistakes).sort(
      (a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt,
    );
    const latestExam =
      progress.examHistory.length > 0
        ? progress.examHistory[progress.examHistory.length - 1]
        : null;

    const nextPendingBlank = allBlanks.find((b) => !progress.blankRecords[b.id]?.mastered);
    const userNotesTotal = allBlanks.filter((b) => b.isUserClassNote).length;
    const userNotesMastered = allBlanks.filter(
      (b) => b.isUserClassNote && progress.blankRecords[b.id]?.mastered,
    ).length;

    return {
      totalKps,
      masteredKps,
      totalBlanks,
      masteredBlanks,
      practicedBlanks,
      dueCards,
      masteredCards,
      totalCards: allFlashcards.length,
      mistakesList,
      latestExam,
      nextPendingBlank,
      userNotesTotal,
      userNotesMastered,
    };
  }, [progress]);

  const overallPct =
    summary.totalKps + summary.totalBlanks > 0
      ? Math.round(
          ((summary.masteredKps + summary.masteredBlanks) /
            (summary.totalKps + summary.totalBlanks)) *
            100,
        )
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Hero 纵览横幅：暖象牙编辑风 + 深炭褐实时备考面板 */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: 18,
          alignItems: 'stretch',
        }}
      >
        <div
          className="card-canvas mobile-card-pad"
          style={{
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-coral">2026 秋季学期 · 考纲全覆盖</span>
              <span className="badge badge-cream">6 章核心体系 · 离线单文件</span>
            </div>
            <h1 style={{ fontSize: 'clamp(28px, 3.2vw, 38px)', lineHeight: 1.15 }}>
              基础土壤学期末高分复习台
            </h1>
            <p style={{ fontSize: 15, color: 'var(--color-body)', maxWidth: 560 }}>
              系统整合第 1 至第 6 章知识图谱、核心重点问答、4 套物理化学交互实验室、SM-2
              记忆闪卡与双套百分制模拟考卷。支持纯离线双击运行与打印小抄。
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                onNavigate(
                  'blanks',
                  summary.nextPendingBlank
                    ? { blankId: summary.nextPendingBlank.id }
                    : undefined,
                )
              }
            >
              <Sparkles size={16} />
              <span>攻克核心重点问答</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('exam')}
            >
              <ClipboardCheck size={16} />
              <span>进入仿真考场（A/B卷）</span>
            </button>
          </div>
        </div>

        {/* 深炭褐备考态势面板 */}
        <div
          className="card-dark mobile-card-pad"
          style={{
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)', letterSpacing: '0.06em' }}>
                当前备考准备度
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 40,
                  lineHeight: 1.1,
                  color: 'var(--color-on-dark)',
                  marginTop: 6,
                }}
              >
                {overallPct}%
              </div>
            </div>
            <span
              className="badge"
              style={{
                backgroundColor: 'var(--bg-surface-dark-elevated)',
                color: 'var(--color-accent-teal)',
                border: '1px solid var(--border-dark)',
              }}
            >
              ● 本地实时自动存档
            </span>
          </div>

          <div
            style={{
              height: 8,
              borderRadius: 999,
              backgroundColor: 'var(--bg-surface-dark-elevated)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${overallPct}%`,
                background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent-amber))',
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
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
              <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>核心问答已掌握</div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>
                {summary.masteredBlanks}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                  / {summary.totalBlanks} 条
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
              <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>知识点已过关</div>
              <div style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>
                {summary.masteredKps}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                  / {summary.totalKps} 项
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
              <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>今日待复习闪卡</div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  marginTop: 2,
                  color: summary.dueCards > 0 ? 'var(--color-accent-amber)' : 'var(--color-success)',
                }}
              >
                {summary.dueCards}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                  / {summary.totalCards} 张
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
              <div style={{ fontSize: 12, color: 'var(--color-on-dark-soft)' }}>待清零错题</div>
              <div
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  marginTop: 2,
                  color:
                    summary.mistakesList.length > 0 ? '#f08a8a' : 'var(--color-accent-teal)',
                }}
              >
                {summary.mistakesList.length}{' '}
                <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-on-dark-soft)' }}>
                  题
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 期中小测薄弱项急救包 & 核心重点直达 */}
      <section
        className="card-cream mobile-card-pad"
        style={{
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          border: '1.5px solid var(--color-primary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="badge badge-coral">🩺 期中小测薄弱项急救包</span>
              <span className="badge badge-cream">
                核心问答 {summary.masteredBlanks}/{summary.totalBlanks} 已攻克（含重点笔记 {summary.userNotesTotal} 条）
              </span>
            </div>
            <h2 style={{ fontSize: 21 }}>针对期中失分点：胶体双电层四层构造 × 蒙脱石/高岭石秒判</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('labs', { lab: 'colloid' })}
            >
              <FlaskConical size={15} />
              <span>进入胶体急救实验室</span>
            </button>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => onNavigate('blanks')}
            >
              <Sparkles size={15} />
              <span>攻克全书 {summary.totalBlanks} 条核心重点问答</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: 12,
          }}
        >
          <div
            className="card-canvas"
            style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)' }}>
              ① 胶体构造（双电层四层结构）
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-body)', lineHeight: 1.55 }}>
              从内到外：<strong>胶核</strong> → <strong>决定电位离子层</strong>（带负电来源） →{' '}
              <strong>补偿离子层内圈（非活性层/紧密层）</strong> →{' '}
              <strong>外圈（扩散层，决定交换与凝聚）</strong> → 本体溶液。
            </p>
          </div>

          <div
            className="card-canvas"
            style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-ink)' }}>
              ② 蒙脱石（2:1）vs 高岭石（1:1）辨析
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-body)', lineHeight: 1.55 }}>
              <strong>高岭石</strong>（1:1 氢键固定·0.72nm·不膨胀·CEC 5–15·南方多）；
              <strong>蒙脱石</strong>（2:1 分子间力·强同晶置换·强膨胀·CEC 80–100·北方多）。
            </p>
          </div>
        </div>
      </section>

      {/* 2026 期末官方考情与题型配分卡 */}
      <section
        className="card-canvas mobile-card-pad"
        style={{
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          borderLeft: '4px solid var(--color-primary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <span className="badge badge-coral">2026 期末官方考情与题型配分</span>
              <span className="badge badge-cream">百分制 · 严格对接A/B仿真卷</span>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 18,
                fontSize: 14,
                color: 'var(--color-ink)',
                fontWeight: 500,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CalendarClock size={16} color="var(--color-primary)" />
                <span>期末考试时间：2026年12月3日 下午15:20</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color="var(--color-primary)" />
                <span>考试地点：待定</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate('exam')}
          >
            <ClipboardCheck size={15} />
            <span>进入仿真考场</span>
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))',
            gap: 10,
          }}
        >
          {[
            { title: '一、名词解释', score: '15 分', detail: '共 5 题 · 每题 3 分' },
            { title: '二、判断题', score: '10 分', detail: '共 10 题 · 每题 1 分' },
            { title: '三、填空题', score: '20 分', detail: '共 10 空 · 每空 2 分' },
            {
              title: '四、选择题',
              score: '15 分',
              detail: '1–5单选(1分) + 6–10多选(2分)',
            },
            { title: '五、简答题', score: '25 分', detail: '共 5 题 · 每题 5 分' },
            { title: '六、论述题', score: '15 分', detail: '共 1 题 · 每题 15 分' },
          ].map((item) => (
            <div
              key={item.title}
              style={{
                backgroundColor: 'var(--bg-surface-soft)',
                border: '1px solid var(--border-hairline)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
                  {item.title}
                </span>
                <span
                  className="badge badge-coral-soft"
                  style={{ fontSize: 11, padding: '1px 7px' }}
                >
                  {item.score}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>{item.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 个核心复习工具快捷区 */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
          gap: 16,
        }}
      >
        <div
          className="card-cream"
          style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-coral-soft">核心高频必考</span>
            <Sparkles size={18} color="var(--color-primary)" />
          </div>
          <h3 style={{ fontSize: 17 }}>核心重点默写工作台</h3>
          <p style={{ fontSize: 13, color: 'var(--color-muted)', flex: 1 }}>
            已实练 {summary.practicedBlanks} 条重点问答，支持关键词自动扫描采分与保存个人笔记。
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('blanks')}
          >
            <span>立即默写</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div
          className="card-cream"
          style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-teal">四大 SVG 交互沙盒</span>
            <FlaskConical size={18} color="#216b5d" />
          </div>
          <h3 style={{ fontSize: 17 }}>物理 · 化学 · 地带性实验室</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, flex: 1, alignContent: 'start' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('labs', { lab: 'texture' })}
            >
              质地三角图
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('labs', { lab: 'water' })}
            >
              水分与三相
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('labs', { lab: 'colloid' })}
            >
              胶体与缓冲
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('labs', { lab: 'nitrogen' })}
            >
              氮素与地带性
            </button>
          </div>
        </div>

        <div
          className="card-cream"
          style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-amber">SM-2 间隔记忆</span>
            <Layers size={18} color="#875516" />
          </div>
          <h3 style={{ fontSize: 17 }}>记忆闪卡与考前闪电战</h3>
          <p style={{ fontSize: 13, color: 'var(--color-muted)', flex: 1 }}>
            已稳固 {summary.masteredCards} 张核心闪卡；另可切换精准数值与易混概念快问快答。
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('flashcards')}
            >
              <span>刷闪卡 ({summary.dueCards})</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('drills')}
            >
              <Zap size={13} />
              <span>闪电战</span>
            </button>
          </div>
        </div>

        <div
          className="card-cream"
          style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="badge badge-error">考前查漏补缺</span>
            <TriangleAlert size={18} color="var(--color-error)" />
          </div>
          <h3 style={{ fontSize: 17 }}>错题本与模考记录</h3>
          <p style={{ fontSize: 13, color: 'var(--color-muted)', flex: 1 }}>
            {summary.latestExam
              ? `最近模考（${summary.latestExam.paperId}卷）：${summary.latestExam.totalScore}/${summary.latestExam.maxScore} 分。`
              : '尚未完成仿真模考，已内置 A/B 仿真卷与历年模拟题 2合1（78 题）。'}
            {summary.mistakesList.length > 0
              ? ` 当前有 ${summary.mistakesList.length} 道待重练错题。`
              : ' 当前错题已全部清零。'}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('mistakes')}
            >
              <span>错题本 ({summary.mistakesList.length})</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('exam')}
            >
              <span>模拟考场</span>
            </button>
          </div>
        </div>
      </section>

      {/* 六章核心知识矩阵 */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ fontSize: 26 }}>六章核心知识矩阵</h2>
            <p style={{ fontSize: 14, color: 'var(--color-muted)', marginTop: 4 }}>
              按 2026 年基础土壤学课程大纲六章体系编排，点击章节直接进入对应知识图谱或核心重点默写。
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('atlas')}
          >
            <BookOpen size={14} />
            <span>浏览全书知识图谱</span>
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
            gap: 16,
          }}
        >
          {allChapters.map((ch) => {
            const totalPoints = ch.sections.reduce((s, sec) => s + sec.points.length, 0);
            const donePoints = ch.sections.reduce(
              (s, sec) =>
                s + sec.points.filter((p) => progress.masteredKpIds.includes(p.id)).length,
              0,
            );
            const kpPct = totalPoints > 0 ? Math.round((donePoints / totalPoints) * 100) : 0;

            const totalBlanks = ch.blanks.length;
            const doneBlanks = ch.blanks.filter((b) => progress.blankRecords[b.id]?.mastered).length;
            const blankPct = totalBlanks > 0 ? Math.round((doneBlanks / totalBlanks) * 100) : 0;

            return (
              <div
                key={ch.id}
                className="card-canvas"
                style={{
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span className="badge badge-cream">第 {ch.number} 章 · {ch.sourcePdfs.length} 讲</span>
                    <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                      {ch.flashcards.length} 张闪卡
                    </span>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 18 }}>{ch.title}</h3>
                    <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 4 }}>
                      {ch.subtitle}
                    </p>
                  </div>

                  {/* 高频考核要点 */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {ch.examFocus.slice(0, 4).map((focus, idx) => (
                      <span
                        key={idx}
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-surface-soft)',
                          color: 'var(--color-body)',
                          border: '1px solid var(--border-hairline-soft)',
                        }}
                      >
                        {focus}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 双进度条 */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--color-muted)',
                        marginBottom: 4,
                      }}
                    >
                      <span>知识点掌握 ({donePoints}/{totalPoints})</span>
                      <span>{kpPct}%</span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: 'var(--bg-surface-soft)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${kpPct}%`,
                          backgroundColor: 'var(--color-accent-teal)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--color-muted)',
                        marginBottom: 4,
                      }}
                    >
                      <span>重点问答攻克 ({doneBlanks}/{totalBlanks})</span>
                      <span>{blankPct}%</span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: 'var(--bg-surface-soft)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${blankPct}%`,
                          backgroundColor: 'var(--color-primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onNavigate('atlas', { chapterId: ch.id })}
                    >
                      进入章节图谱
                    </button>
                    {ch.blanks[0] && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          onNavigate('blanks', { blankId: ch.blanks[0].id })
                        }
                      >
                        重点 ({totalBlanks})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 底部暖陶土红横幅：考前 A4 救命小抄 */}
      <section
        className="card-coral mobile-card-pad"
        style={{
          padding: '28px 32px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <h2 style={{ fontSize: 26, color: 'var(--color-on-primary)' }}>
            考前冲刺 · 动态生成 A4 纸质救命小抄
          </h2>
          <p style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginTop: 6 }}>
            一键汇聚全部 6 章核心重点问答、个人学习笔记、核心计算公式、高频对比表格及个人错题清单，支持自定义勾选后直接打印或另存为 PDF。
          </p>
        </div>
        <button
          type="button"
          className="btn"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--color-ink)',
            fontWeight: 600,
          }}
          onClick={() => onNavigate('print')}
        >
          <Printer size={16} />
          <span>打开考前 A4 小抄</span>
        </button>
      </section>

      {/* 纸质打印 PDF 资料包下载条 */}
      <section
        className="card-canvas mobile-card-pad"
        style={{
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16 }}>纸质打印 PDF 资料包下载</h3>
            <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 2 }}>
              手机与电脑均支持直接预览或下载打印（黑白双面打印推荐先下高频精编背诵手册）
            </p>
          </div>
          <span className="badge badge-cream">A4 高清矢量 · 离线可用</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: 10,
          }}
        >
          <a
            href="./downloads/soil-notes-bw-2026.pdf"
            download="2026基础土壤学_高频知识点精背手册_黑白打印版.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>高频知识点精背手册（12 页黑白打印版）</span>
          </a>

          <a
            href="./downloads/soil-exam-A-2026.pdf"
            download="2026基础土壤学期末仿真试卷_A卷_试题版.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>仿真 A 卷 · 空白试题版（6 页）</span>
          </a>

          <a
            href="./downloads/soil-exam-A-answers-2026.pdf"
            download="2026基础土壤学期末仿真试卷_A卷_参考答案与解析.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>仿真 A 卷 · 参考答案与解析（7 页）</span>
          </a>

          <a
            href="./downloads/soil-exam-B-2026.pdf"
            download="2026基础土壤学期末仿真试卷_B卷_试题版.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>仿真 B 卷 · 空白试题版（6 页）</span>
          </a>

          <a
            href="./downloads/soil-exam-B-answers-2026.pdf"
            download="2026基础土壤学期末仿真试卷_B卷_参考答案与解析.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>仿真 B 卷 · 参考答案与解析（7 页）</span>
          </a>

          <a
            href="./downloads/soil-past-mocks-2in1-2026.pdf"
            download="2026基础土壤学_历年模拟题精编_2合1含答案.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', whiteSpace: 'normal', height: 'auto', minHeight: 42, padding: '10px 14px', textAlign: 'center', lineHeight: 1.35 }}
          >
            <Download size={15} style={{ flexShrink: 0 }} />
            <span>历年模拟题精编（2合1 含答案 · 13 页）</span>
          </a>
        </div>
      </section>
    </div>
  );
};

export default DashboardView;
