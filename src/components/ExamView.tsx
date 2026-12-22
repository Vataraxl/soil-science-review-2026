import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { allChapters, examPapers } from '../data';
import {
  ChapterId,
  ExamAttemptRecord,
  ExamPaper,
  ExamQuestion,
  MistakeRecord,
  UserProgressState,
} from '../types/soil';
import RichText from './RichText';
import PastMocksPanel from './PastMocksPanel';

export interface ExamViewProps {
  progress: UserProgressState;
  onSubmitExam: (
    attempt: ExamAttemptRecord,
    newMistakes: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>[],
  ) => void;
  onRecordMistake?: (item: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>) => void;
}

type ExamSectionKey = 'term' | 'judge' | 'fill' | 'choice' | 'short' | 'essay';

interface OfficialSectionMeta {
  key: ExamSectionKey;
  title: string;
  navLabel: string;
  pillLabel: string;
  specLabel: string;
}

const OFFICIAL_SECTIONS: OfficialSectionMeta[] = [
  {
    key: 'term',
    title: '一、名词解释',
    navLabel: '一、名解',
    pillLabel: '一、名词解释 15分',
    specLabel: '共 5 题 · 每题 3 分 · 合计 15 分',
  },
  {
    key: 'judge',
    title: '二、判断题',
    navLabel: '二、判断',
    pillLabel: '二、判断题 10分',
    specLabel: '共 10 题 · 每题 1 分 · 合计 10 分',
  },
  {
    key: 'fill',
    title: '三、填空题',
    navLabel: '三、填空',
    pillLabel: '三、填空题 20分/10空',
    specLabel: '共 10 空 · 每题/每空 2 分 · 合计 20 分',
  },
  {
    key: 'choice',
    title: '四、选择题',
    navLabel: '四、选择',
    pillLabel: '四、选择题 15分/5单+5多',
    specLabel: '共 10 题 · 合计 15 分（1–5 单选每题 1 分，6–10 多选每题 2 分）',
  },
  {
    key: 'short',
    title: '五、简答题',
    navLabel: '五、简答',
    pillLabel: '五、简答题 25分',
    specLabel: '共 5 题 · 每题 5 分 · 合计 25 分',
  },
  {
    key: 'essay',
    title: '六、论述题',
    navLabel: '六、论述',
    pillLabel: '六、论述题 15分',
    specLabel: '共 1 题 · 每题 15 分 · 合计 15 分',
  },
];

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

function normalizeAnswerText(raw: string): string {
  return raw
    .replace(/[₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, (ch) => SUB_SUP_MAP[ch] ?? ch)
    .replace(/\*\*/g, '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function matchFillBlank(userInput: string, expectedRaw: string): boolean {
  const normUser = normalizeAnswerText(userInput);
  if (!normUser) return false;

  // 支持以 | 或 ｜ 分隔的等价答案（不拆分 /，避免误伤 g/cm³、mol/kg、C/N 等单位与比值）
  const pipeCandidates = expectedRaw
    .split(/[｜|]/)
    .map((s) => normalizeAnswerText(s))
    .filter(Boolean);
  if (pipeCandidates.includes(normUser)) return true;

  return normUser === normalizeAnswerText(expectedRaw);
}

function evaluateRubricKeywords(answer: string, keywords: string[]) {
  const normAns = normalizeAnswerText(answer);
  const matched: string[] = [];
  const missed: string[] = [];

  for (const kw of keywords) {
    const normKw = normalizeAnswerText(kw);
    if (normKw && normAns.includes(normKw)) {
      matched.push(kw);
    } else {
      missed.push(kw);
    }
  }

  return { matched, missed };
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function roundScore(val: number): number {
  return Math.round(val * 10) / 10;
}

interface AnswerSheetState {
  single: Record<string, number>;
  multi: Record<string, number[]>;
  judge: Record<string, boolean>;
  fill: Record<string, string[]>;
  text: Record<string, string>;
}

const EMPTY_ANSWERS: AnswerSheetState = {
  single: {},
  multi: {},
  judge: {},
  fill: {},
  text: {},
};

interface NumberedExamItem {
  q: ExamQuestion;
  num: number;
  sectionIdx: number;
}

/**
 * 仿真模拟考场（A/B 卷）：
 * 1. 严格对接 2026 期末官方 6 大题型结构（名解15 → 判断10 → 填空20/10空 → 选择15/5单+5多 → 简答25 → 论述15）；
 * 2. 支持 90 分钟倒计时（暂停/自由模式）、考情结构胶囊快跳与题号快速导航；
 * 3. 客观题交卷自动判分并记入错题本，主观题支持关键词扫描标绿/标红与分章掌握柱状诊断图。
 */
export const ExamView: React.FC<ExamViewProps> = ({ progress, onSubmitExam, onRecordMistake }) => {
  const [viewMode, setViewMode] = useState<'A' | 'B' | 'past'>('A');
  const [paperId, setPaperId] = useState<'A' | 'B'>(examPapers[0]?.id ?? 'A');
  const paper: ExamPaper | undefined = useMemo(
    () => examPapers.find((p) => p.id === paperId) ?? examPapers[0],
    [paperId],
  );

  const [answers, setAnswers] = useState<AnswerSheetState>(EMPTY_ANSWERS);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [selfScores, setSelfScores] = useState<Record<string, number>>({});

  // 倒计时与自由模式状态
  const [freeMode, setFreeMode] = useState<boolean>(false);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    (paper?.durationMinutes ?? 90) * 60,
  );

  const questionRefs = useRef<Record<string, HTMLElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const chapterMap = useMemo(() => {
    const map: Record<ChapterId, string> = {
      ch1: '第1章',
      ch2: '第2章',
      ch3: '第3章',
      ch4: '第4章',
      ch5: '第5章',
      ch6: '第6章',
    };
    for (const ch of allChapters) {
      map[ch.id] = `第${ch.number}章·${ch.shortTitle}`;
    }
    return map;
  }, []);

  // 按官方 6 大题型顺序分组并分配全卷连续题号与大题内序号
  const { groupedSections, orderedQuestions } = useMemo(() => {
    if (!paper) {
      return {
        groupedSections: [] as Array<{
          meta: OfficialSectionMeta;
          items: NumberedExamItem[];
        }>,
        orderedQuestions: [] as NumberedExamItem[],
      };
    }

    const byKey: Record<ExamSectionKey, ExamQuestion[]> = {
      term: [],
      judge: [],
      fill: [],
      choice: [],
      short: [],
      essay: [],
    };

    const singleList: ExamQuestion[] = [];
    const multiList: ExamQuestion[] = [];

    for (const q of paper.questions) {
      if (q.type === 'single') {
        singleList.push(q);
      } else if (q.type === 'multi') {
        multiList.push(q);
      } else {
        byKey[q.type].push(q);
      }
    }
    // 选择题大题内部严格保持 1–5 单选在前、6–10 多选在后
    byKey.choice = [...singleList, ...multiList];

    let runningNum = 1;
    const sections: Array<{
      meta: OfficialSectionMeta;
      items: NumberedExamItem[];
    }> = [];
    const flat: NumberedExamItem[] = [];

    for (const meta of OFFICIAL_SECTIONS) {
      const list = byKey[meta.key];
      if (list.length === 0) continue;
      const items: NumberedExamItem[] = list.map((q, idx) => {
        const entry: NumberedExamItem = {
          q,
          num: runningNum++,
          sectionIdx: idx + 1,
        };
        flat.push(entry);
        return entry;
      });
      sections.push({ meta, items });
    }

    return { groupedSections: sections, orderedQuestions: flat };
  }, [paper]);

  // 切换试卷时重置作答与计时器
  const switchPaper = (nextId: 'A' | 'B') => {
    const nextPaper = examPapers.find((p) => p.id === nextId);
    setViewMode(nextId);
    setPaperId(nextId);
    setAnswers(EMPTY_ANSWERS);
    setSubmitted(false);
    setSelfScores({});
    setSecondsLeft((nextPaper?.durationMinutes ?? 90) * 60);
    setTimerRunning(true);
  };

  const resetCurrentPaper = () => {
    setAnswers(EMPTY_ANSWERS);
    setSubmitted(false);
    setSelfScores({});
    setSecondsLeft((paper?.durationMinutes ?? 90) * 60);
    setTimerRunning(true);
  };

  // 倒计时心跳
  useEffect(() => {
    if (viewMode === 'past' || freeMode || !timerRunning || submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [viewMode, freeMode, timerRunning, submitted]);

  const isQuestionAnswered = (q: ExamQuestion): boolean => {
    switch (q.type) {
      case 'single':
        return answers.single[q.id] !== undefined;
      case 'multi':
        return (answers.multi[q.id]?.length ?? 0) > 0;
      case 'judge':
        return answers.judge[q.id] !== undefined;
      case 'fill':
        return (answers.fill[q.id] ?? []).some((s) => s.trim().length > 0);
      case 'term':
      case 'short':
      case 'essay':
        return (answers.text[q.id] ?? '').trim().length > 0;
    }
  };

  const answeredTotal = useMemo(
    () => orderedQuestions.filter(({ q }) => isQuestionAnswered(q)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orderedQuestions, answers],
  );

  // 单题客观判分工具
  const gradeObjectiveQuestion = (q: ExamQuestion) => {
    if (q.type === 'single') {
      const chosen = answers.single[q.id];
      const correct = q.correctSingle ?? 0;
      const earned = chosen === correct ? q.score : 0;
      return {
        isObjective: true,
        isCorrect: earned === q.score,
        earned,
        yourAnswerText:
          chosen !== undefined ? q.options?.[chosen] ?? `选项${chosen + 1}` : '未作答',
        correctAnswerText: q.options?.[correct] ?? '',
      };
    }

    if (q.type === 'multi') {
      const chosenArr = [...(answers.multi[q.id] ?? [])].sort((a, b) => a - b);
      const correctArr = [...(q.correctMulti ?? [])].sort((a, b) => a - b);
      const exactMatch =
        chosenArr.length === correctArr.length &&
        chosenArr.every((val, idx) => val === correctArr[idx]);
      const earned = exactMatch ? q.score : 0;
      return {
        isObjective: true,
        isCorrect: exactMatch,
        earned,
        yourAnswerText:
          chosenArr.length > 0
            ? chosenArr.map((i) => q.options?.[i] ?? '').join('；')
            : '未作答',
        correctAnswerText: correctArr.map((i) => q.options?.[i] ?? '').join('；'),
      };
    }

    if (q.type === 'judge') {
      const chosen = answers.judge[q.id];
      const correct = Boolean(q.correctJudge);
      const earned = chosen === correct ? q.score : 0;
      return {
        isObjective: true,
        isCorrect: chosen === correct,
        earned,
        yourAnswerText: chosen === true ? '正确' : chosen === false ? '错误' : '未作答',
        correctAnswerText: correct ? '正确' : '错误',
      };
    }

    if (q.type === 'fill') {
      const expectedList = q.correctFill ?? [];
      const blankCount = Math.max(1, expectedList.length);
      const userList = answers.fill[q.id] ?? [];
      let matchedCount = 0;
      for (let i = 0; i < expectedList.length; i += 1) {
        if (matchFillBlank(userList[i] ?? '', expectedList[i] ?? '')) {
          matchedCount += 1;
        }
      }
      const earned = roundScore((q.score * matchedCount) / blankCount);
      return {
        isObjective: true,
        isCorrect: matchedCount === expectedList.length,
        earned,
        yourAnswerText: userList.some((v) => v.trim())
          ? expectedList.map((_, i) => userList[i]?.trim() || '（空）').join(' ｜ ')
          : '未作答',
        correctAnswerText: expectedList.join(' ｜ '),
      };
    }

    return {
      isObjective: false,
      isCorrect: false,
      earned: 0,
      yourAnswerText: '',
      correctAnswerText: q.referenceAnswer ?? '',
    };
  };

  // 计算交卷或当前实时自评后的分章诊断数据
  const diagnosticSummary = useMemo(() => {
    if (!paper) return null;

    let autoScore = 0;
    let autoMax = 0;
    let subjectiveSelf = 0;
    let subjectiveMax = 0;

    const chapterBreakdown: Record<string, { earned: number; total: number }> = {};
    for (const ch of allChapters) {
      chapterBreakdown[ch.id] = { earned: 0, total: 0 };
    }

    for (const { q } of orderedQuestions) {
      if (!chapterBreakdown[q.chapterId]) {
        chapterBreakdown[q.chapterId] = { earned: 0, total: 0 };
      }
      chapterBreakdown[q.chapterId].total += q.score;

      const obj = gradeObjectiveQuestion(q);
      if (obj.isObjective) {
        autoMax += q.score;
        autoScore = roundScore(autoScore + obj.earned);
        chapterBreakdown[q.chapterId].earned = roundScore(
          chapterBreakdown[q.chapterId].earned + obj.earned,
        );
      } else {
        subjectiveMax += q.score;
        const subEarned = selfScores[q.id] ?? 0;
        subjectiveSelf = roundScore(subjectiveSelf + subEarned);
        chapterBreakdown[q.chapterId].earned = roundScore(
          chapterBreakdown[q.chapterId].earned + subEarned,
        );
      }
    }

    return {
      autoScore,
      autoMax,
      subjectiveSelf,
      subjectiveMax,
      totalScore: roundScore(autoScore + subjectiveSelf),
      maxScore: paper.totalScore,
      chapterBreakdown,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, orderedQuestions, answers, selfScores]);

  // 提交试卷并回调持久化
  const handleSubmitExam = () => {
    if (!paper || submitted) return;

    const initialSelfScores: Record<string, number> = {};
    const newMistakes: Omit<MistakeRecord, 'wrongCount' | 'lastWrongAt'>[] = [];
    const chapterBreakdown: Record<string, { earned: number; total: number }> = {};
    for (const ch of allChapters) {
      chapterBreakdown[ch.id] = { earned: 0, total: 0 };
    }

    let autoScore = 0;
    let subjectiveSelfScore = 0;

    for (const { q } of orderedQuestions) {
      if (!chapterBreakdown[q.chapterId]) {
        chapterBreakdown[q.chapterId] = { earned: 0, total: 0 };
      }
      chapterBreakdown[q.chapterId].total += q.score;

      const obj = gradeObjectiveQuestion(q);
      if (obj.isObjective) {
        autoScore = roundScore(autoScore + obj.earned);
        chapterBreakdown[q.chapterId].earned = roundScore(
          chapterBreakdown[q.chapterId].earned + obj.earned,
        );
        if (!obj.isCorrect) {
          newMistakes.push({
            questionId: q.id,
            source: 'exam',
            chapterId: q.chapterId,
            kpId: q.kpId,
            stem: q.stem,
            yourAnswer: obj.yourAnswerText,
            correctAnswer: obj.correctAnswerText,
            explanation: q.explanation,
          });
        }
      } else {
        const userText = answers.text[q.id] ?? '';
        const kws = q.rubricKeywords ?? [];
        let suggested = 0;
        if (userText.trim().length > 0 && kws.length > 0) {
          const { matched } = evaluateRubricKeywords(userText, kws);
          // 按 0.5 分步长估算关键词建议分
          suggested = Math.round(((matched.length / kws.length) * q.score) * 2) / 2;
        }
        initialSelfScores[q.id] = suggested;
        subjectiveSelfScore = roundScore(subjectiveSelfScore + suggested);
        chapterBreakdown[q.chapterId].earned = roundScore(
          chapterBreakdown[q.chapterId].earned + suggested,
        );
      }
    }

    setSelfScores(initialSelfScores);
    setSubmitted(true);
    setTimerRunning(false);

    const attempt: ExamAttemptRecord = {
      paperId: paper.id,
      submittedAt: Date.now(),
      autoScore,
      subjectiveSelfScore,
      totalScore: roundScore(autoScore + subjectiveSelfScore),
      maxScore: paper.totalScore,
      chapterBreakdown,
    };

    onSubmitExam(attempt, newMistakes);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavButton = ({ q, num }: NumberedExamItem) => {
    const answered = isQuestionAnswered(q);
    const obj = submitted ? gradeObjectiveQuestion(q) : null;

    let bg = answered ? 'var(--color-primary-soft)' : 'var(--bg-canvas)';
    let color = answered ? 'var(--color-primary-active)' : 'var(--color-body)';
    let border = answered
      ? '1px solid rgba(204, 120, 92, 0.5)'
      : '1px solid var(--border-hairline)';

    if (submitted && obj) {
      if (obj.isObjective) {
        bg = obj.isCorrect ? 'var(--color-success-soft)' : 'var(--color-error-soft)';
        color = obj.isCorrect ? 'var(--color-success-deep)' : 'var(--color-error-deep)';
        border = obj.isCorrect
          ? '1px solid rgba(93, 184, 114, 0.5)'
          : '1px solid rgba(198, 69, 69, 0.45)';
      } else {
        bg = 'var(--color-accent-amber-soft)';
        color = '#875516';
        border = '1px solid rgba(232, 165, 90, 0.5)';
      }
    }

    return (
      <button
        key={q.id}
        type="button"
        onClick={() => {
          questionRefs.current[q.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }}
        style={{
          minWidth: 34,
          height: 30,
          padding: '0 8px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: bg,
          color,
          border,
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
        }}
        title={q.isBlankPoint ? '核心高频考点' : undefined}
      >
        {num}
        {q.isBlankPoint ? '★' : ''}
      </button>
    );
  };

  const renderQuestionCard = ({ q, num, sectionIdx }: NumberedExamItem, isChoiceSection: boolean) => {
    const obj = submitted ? gradeObjectiveQuestion(q) : null;
    const userText = answers.text[q.id] ?? '';
    const rubric = evaluateRubricKeywords(userText, q.rubricKeywords ?? []);
    const currentSelfScore = selfScores[q.id] ?? 0;

    return (
      <article
        key={q.id}
        ref={(el) => {
          questionRefs.current[q.id] = el;
        }}
        className="card-canvas"
        style={{
          padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 22px)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* 题头信息 */}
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
            {isChoiceSection ? (
              <>
                <span className="badge badge-cream">
                  选择题第 {sectionIdx} 题（总第 {num} 题）
                </span>
                <span
                  className={`badge ${
                    q.type === 'single' ? 'badge-teal' : 'badge-amber'
                  }`}
                >
                  {q.type === 'single' ? `单选 · ${q.score}分` : `多选 · ${q.score}分`}
                </span>
              </>
            ) : (
              <span className="badge badge-cream">
                第 {num} 题（本大题第 {sectionIdx} 题）· {q.score} 分
              </span>
            )}
            <span className="badge badge-cream">
              {chapterMap[q.chapterId] ?? q.chapterId}
            </span>
            {q.isBlankPoint && (
              <span className="badge badge-coral-soft">
                <Sparkles size={12} />
                <span>核心高频考点</span>
              </span>
            )}
          </div>

          {submitted && obj && obj.isObjective && (
            <span
              className={`badge ${obj.isCorrect ? 'badge-success' : 'badge-error'}`}
            >
              {obj.isCorrect ? (
                <>
                  <CheckCircle2 size={13} />
                  <span>得分 +{obj.earned}</span>
                </>
              ) : (
                <>
                  <XCircle size={13} />
                  <span>
                    得分 {obj.earned} / {q.score}
                  </span>
                </>
              )}
            </span>
          )}

          {submitted && obj && !obj.isObjective && (
            <span className="badge badge-amber">
              自评得分：{currentSelfScore} / {q.score} 分
            </span>
          )}
        </div>

        {/* 题干 */}
        <div
          style={{
            fontSize: 16,
            fontWeight: 500,
            color: 'var(--color-ink)',
            lineHeight: 1.6,
          }}
        >
          <RichText text={q.stem} />
        </div>

        {/* 题型对应作答区 */}
        {q.type === 'single' && q.options && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {q.options.map((opt, optIdx) => {
              const selected = answers.single[q.id] === optIdx;
              const isCorrectOpt = q.correctSingle === optIdx;
              let bg = selected ? 'var(--color-primary-soft)' : 'var(--bg-surface-soft)';
              let border = selected
                ? '1.5px solid var(--color-primary)'
                : '1px solid var(--border-hairline)';

              if (submitted) {
                if (isCorrectOpt) {
                  bg = 'var(--color-success-soft)';
                  border = '1.5px solid var(--color-success)';
                } else if (selected) {
                  bg = 'var(--color-error-soft)';
                  border = '1.5px solid var(--color-error)';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={submitted}
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      single: { ...prev.single, [q.id]: optIdx },
                    }))
                  }
                  style={{
                    textAlign: 'left',
                    minHeight: 44,
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: bg,
                    border,
                    cursor: submitted ? 'default' : 'pointer',
                    fontSize: 14,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong style={{ marginRight: 8 }}>
                    {String.fromCharCode(65 + optIdx)}.
                  </strong>
                  <RichText text={opt} />
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'multi' && q.options && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>
              （多选题：可点击选择多项，少选、多选或错选均不得分）
            </div>
            {q.options.map((opt, optIdx) => {
              const chosenSet = new Set(answers.multi[q.id] ?? []);
              const selected = chosenSet.has(optIdx);
              const isCorrectOpt = (q.correctMulti ?? []).includes(optIdx);

              let bg = selected ? 'var(--color-primary-soft)' : 'var(--bg-surface-soft)';
              let border = selected
                ? '1.5px solid var(--color-primary)'
                : '1px solid var(--border-hairline)';

              if (submitted) {
                if (isCorrectOpt) {
                  bg = 'var(--color-success-soft)';
                  border = '1.5px solid var(--color-success)';
                } else if (selected) {
                  bg = 'var(--color-error-soft)';
                  border = '1.5px solid var(--color-error)';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={submitted}
                  onClick={() => {
                    setAnswers((prev) => {
                      const cur = new Set(prev.multi[q.id] ?? []);
                      if (cur.has(optIdx)) {
                        cur.delete(optIdx);
                      } else {
                        cur.add(optIdx);
                      }
                      return {
                        ...prev,
                        multi: {
                          ...prev.multi,
                          [q.id]: Array.from(cur).sort((a, b) => a - b),
                        },
                      };
                    });
                  }}
                  style={{
                    textAlign: 'left',
                    minHeight: 44,
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: bg,
                    border,
                    cursor: submitted ? 'default' : 'pointer',
                    fontSize: 14,
                    color: 'var(--color-ink)',
                  }}
                >
                  <strong style={{ marginRight: 8 }}>
                    [{selected ? '✓' : ' '}] {String.fromCharCode(65 + optIdx)}.
                  </strong>
                  <RichText text={opt} />
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'judge' && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[
              { val: true, label: '✓ 正确' },
              { val: false, label: '✗ 错误' },
            ].map((opt) => {
              const selected = answers.judge[q.id] === opt.val;
              const isCorrectOpt = q.correctJudge === opt.val;

              let bg = selected ? 'var(--color-primary-soft)' : 'var(--bg-surface-soft)';
              let border = selected
                ? '1.5px solid var(--color-primary)'
                : '1px solid var(--border-hairline)';

              if (submitted) {
                if (isCorrectOpt) {
                  bg = 'var(--color-success-soft)';
                  border = '1.5px solid var(--color-success)';
                } else if (selected) {
                  bg = 'var(--color-error-soft)';
                  border = '1.5px solid var(--color-error)';
                }
              }

              return (
                <button
                  key={String(opt.val)}
                  type="button"
                  disabled={submitted}
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      judge: { ...prev.judge, [q.id]: opt.val },
                    }))
                  }
                  style={{
                    minHeight: 44,
                    padding: '10px 22px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: bg,
                    border,
                    cursor: submitted ? 'default' : 'pointer',
                    fontSize: 14,
                    fontWeight: 500,
                    color: 'var(--color-ink)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'fill' && (() => {
          const blankCount = Math.max(1, q.correctFill?.length ?? 1);
          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  blankCount === 1
                    ? 'minmax(0, 1fr)'
                    : 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                gap: 10,
              }}
            >
              {Array.from({ length: blankCount }).map((_, blankIdx) => {
                const val = answers.fill[q.id]?.[blankIdx] ?? '';
                const expected = q.correctFill?.[blankIdx] ?? '';
                const ok = submitted ? matchFillBlank(val, expected) : null;

                return (
                  <div
                    key={blankIdx}
                    style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                  >
                    <label style={{ fontSize: 12, color: 'var(--color-muted)' }}>
                      {blankCount === 1
                        ? `填空作答（共 1 空，命中即得 ${q.score} 分）`
                        : `第 ${blankIdx + 1} 空`}
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      disabled={submitted}
                      value={val}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setAnswers((prev) => {
                          const cur = [...(prev.fill[q.id] ?? [])];
                          cur[blankIdx] = nextVal;
                          return {
                            ...prev,
                            fill: { ...prev.fill, [q.id]: cur },
                          };
                        });
                      }}
                      placeholder={
                        blankCount === 1
                          ? '请输入核心填空答案（支持规范同义表述）…'
                          : `请输入第 ${blankIdx + 1} 空答案…`
                      }
                      style={
                        submitted
                          ? {
                              width: '100%',
                              borderColor: ok
                                ? 'var(--color-success)'
                                : 'var(--color-error)',
                              backgroundColor: ok
                                ? 'var(--color-success-soft)'
                                : 'var(--color-error-soft)',
                            }
                          : { width: '100%' }
                      }
                    />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {(q.type === 'term' || q.type === 'short' || q.type === 'essay') && (
          <textarea
            className="textarea-field"
            disabled={submitted}
            rows={q.type === 'term' ? 3 : q.type === 'short' ? 4 : 6}
            value={userText}
            onChange={(e) =>
              setAnswers((prev) => ({
                ...prev,
                text: { ...prev.text, [q.id]: e.target.value },
              }))
            }
            placeholder="请输入作答要点（交卷后将按采分关键词自动标绿/标红并辅助自评得分）…"
          />
        )}

        {/* 交卷后解析与主观题关键词辅助自评 */}
        {submitted && (
          <div
            className="card-soft"
            style={{
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {obj && obj.isObjective ? (
              <div style={{ fontSize: 13, color: 'var(--color-ink)' }}>
                <strong>参考答案：</strong>
                <span style={{ color: 'var(--color-success-deep)', fontWeight: 600 }}>
                  <RichText text={obj.correctAnswerText} />
                </span>
                {!obj.isCorrect && (
                  <span style={{ marginLeft: 12, color: 'var(--color-error-deep)' }}>
                    你的作答：{obj.yourAnswerText}
                  </span>
                )}
              </div>
            ) : (
              <>
                {q.rubricKeywords && q.rubricKeywords.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-ink)' }}>
                      采分关键词自动扫描（命中 {rubric.matched.length} /{' '}
                      {q.rubricKeywords.length} 项）：
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {q.rubricKeywords.map((kw, kIdx) => {
                        const hit = rubric.matched.includes(kw);
                        return (
                          <span
                            key={kIdx}
                            className={`badge ${hit ? 'badge-success' : 'badge-error'}`}
                            style={{ fontSize: 12 }}
                          >
                            {hit ? '✓ 命中：' : '✗ 漏答：'}
                            {kw}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {q.referenceAnswer && (
                  <div
                    style={{
                      fontSize: 14,
                      color: 'var(--color-ink)',
                      lineHeight: 1.65,
                    }}
                  >
                    <strong style={{ color: 'var(--color-primary-active)' }}>
                      标准参考答案：
                    </strong>
                    <RichText text={q.referenceAnswer} />
                  </div>
                )}

                {/* 学生自评得分校准 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
                    本题自评得分：
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={q.score}
                    step={0.5}
                    value={currentSelfScore}
                    onChange={(e) =>
                      setSelfScores((prev) => ({
                        ...prev,
                        [q.id]: Number(e.target.value),
                      }))
                    }
                    style={{ accentColor: 'var(--color-primary)', width: 'min(140px, 100%)', flex: '1 1 110px' }}
                  />
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--color-primary-active)',
                    }}
                  >
                    {currentSelfScore} / {q.score} 分
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, roundScore(q.score / 2), q.score].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                        onClick={() =>
                          setSelfScores((prev) => ({
                            ...prev,
                            [q.id]: preset,
                          }))
                        }
                      >
                        {preset}分
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div style={{ fontSize: 13, color: 'var(--color-body)', lineHeight: 1.6 }}>
              <strong>参考解析与考点定位：</strong>
              <RichText text={q.explanation} />
            </div>
          </div>
        )}
      </article>
    );
  };

  if (!paper) {
    return (
      <div className="card-canvas" style={{ padding: 32 }}>
        暂无可用模拟试卷数据。
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
      {/* 顶部考场控制栏、2026 期末官方考情与计时器 */}
      <section
        className="card-dark"
        style={{
          padding: 'clamp(14px, 3vw, 20px) clamp(14px, 3vw, 24px)',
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className="badge"
                style={{
                  backgroundColor: 'var(--bg-surface-dark-elevated)',
                  color: 'var(--color-accent-amber)',
                  border: '1px solid var(--border-dark)',
                }}
              >
                <ClipboardCheck size={13} />
                <span>
                  {viewMode === 'past'
                    ? '2 合 1 题答合一 · 78 题'
                    : `满分 ${paper.totalScore} 分 · 全真模拟考试`}
                </span>
              </span>
              {progress.examHistory.length > 0 && (
                <span
                  className="badge"
                  style={{
                    backgroundColor: 'var(--bg-surface-dark-elevated)',
                    color: 'var(--color-accent-teal)',
                    border: '1px solid var(--border-dark)',
                  }}
                >
                  已考 {progress.examHistory.length} 次 · 最近{' '}
                  {progress.examHistory[progress.examHistory.length - 1].paperId}卷{' '}
                  {progress.examHistory[progress.examHistory.length - 1].totalScore} 分
                </span>
              )}
            </div>
            <h1 style={{ fontSize: 'clamp(21px, 3.2vw, 28px)', color: 'var(--color-on-dark)', marginTop: 8 }}>
              {viewMode === 'past' ? '历年模拟题精编（2 合 1）' : paper.title}
            </h1>
            <p style={{ fontSize: 13, color: 'var(--color-on-dark-soft)', marginTop: 4 }}>
              {viewMode === 'past'
                ? '历年模拟卷（一）40 题 + 历年模拟卷（二）38 题，已合并去重并配齐规范参考答案与采分关键词'
                : paper.subtitle}
            </p>
          </div>

          {/* A/B 卷与历年模拟题切换按钮 */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {examPapers.map((ep) => (
              <button
                key={ep.id}
                type="button"
                className={`btn btn-sm ${viewMode === ep.id ? 'btn-primary' : 'btn-dark'}`}
                onClick={() => switchPaper(ep.id)}
              >
                模拟 {ep.id} 卷 ({ep.totalScore}分)
              </button>
            ))}
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'past' ? 'btn-primary' : 'btn-dark'}`}
              onClick={() => {
                setViewMode('past');
                setTimerRunning(false);
              }}
            >
              历年模拟题（2合1 · 78题）
            </button>
          </div>
        </div>

        {viewMode !== 'past' && (
          <>
            {/* 2026 期末官方考情与 6 大题型结构快跳条 */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface-dark-elevated)',
            border: '1px solid var(--border-dark)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              fontSize: 13,
              color: 'var(--color-on-dark)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color="var(--color-primary)" />
              <strong>期末考试时间：2026年12月3日 下午15:20</strong>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={14} color="var(--color-accent-teal)" />
              <span>考试地点：待定</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Award size={14} color="var(--color-accent-amber)" />
              <span>满分：100 分</span>
            </span>
          </div>

          <div className="scroll-pills" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {OFFICIAL_SECTIONS.map((secMeta) => (
              <button
                key={secMeta.key}
                type="button"
                className="btn btn-dark btn-sm"
                style={{
                  height: 32,
                  padding: '0 11px',
                  fontSize: 12,
                  borderRadius: 'var(--radius-pill)',
                  flexShrink: 0,
                }}
                onClick={() =>
                  sectionRefs.current[secMeta.key]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  })
                }
              >
                {secMeta.pillLabel}
              </button>
            ))}
          </div>
        </div>

        {/* 计时与交卷控制条 */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface-dark-soft)',
            border: '1px solid var(--border-dark)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock
                size={18}
                color={
                  freeMode
                    ? 'var(--color-accent-teal)'
                    : secondsLeft <= 300
                      ? '#f08a8a'
                      : 'var(--color-accent-amber)'
                }
              />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'clamp(18px, 4vw, 22px)',
                  fontWeight: 600,
                  color: freeMode ? 'var(--color-accent-teal)' : 'var(--color-on-dark)',
                }}
              >
                {freeMode ? '自由练习中' : formatTimer(secondsLeft)}
              </span>
            </div>

            {!submitted && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {!freeMode && (
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    onClick={() => setTimerRunning((r) => !r)}
                  >
                    {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                    <span>{timerRunning ? '暂停计时' : '继续计时'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => setFreeMode((f) => !f)}
                >
                  <span>{freeMode ? '切换回 90 分钟限时' : '切换自由模式'}</span>
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: 'var(--color-on-dark-soft)' }}>
              已作答 <strong style={{ color: 'var(--color-on-dark)' }}>{answeredTotal}</strong> /{' '}
              {orderedQuestions.length} 题
            </span>

            {!submitted ? (
              <button type="button" className="btn btn-primary" onClick={handleSubmitExam}>
                <Send size={15} />
                <span>交卷自动判分</span>
              </button>
            ) : (
              <button type="button" className="btn btn-dark" onClick={resetCurrentPaper}>
                <RotateCcw size={15} />
                <span>重考本卷</span>
              </button>
            )}
          </div>
        </div>
          </>
        )}
      </section>

      {viewMode === 'past' ? (
        <PastMocksPanel onRecordMistake={onRecordMistake} />
      ) : (
        <>
          {/* 交卷诊断报告与分章柱状图 */}
          {submitted && diagnosticSummary && (
        <section
          className="card-canvas"
          style={{
            padding: 'clamp(16px, 3vw, 24px) clamp(14px, 3vw, 26px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            borderColor: 'var(--color-primary)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div>
              <span className="badge badge-coral">交卷诊断报告 · {paper.id}卷</span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10 }}>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 44,
                    color: 'var(--color-ink)',
                    lineHeight: 1,
                  }}
                >
                  {diagnosticSummary.totalScore}
                </span>
                <span style={{ fontSize: 16, color: 'var(--color-muted)' }}>
                  / {diagnosticSummary.maxScore} 分
                </span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--color-muted)', marginTop: 6 }}>
                客观题自动得分：{diagnosticSummary.autoScore} / {diagnosticSummary.autoMax} 分 ｜
                主观题关键词自评分：{diagnosticSummary.subjectiveSelf} /{' '}
                {diagnosticSummary.subjectiveMax} 分（可在下方各主观题调整自评得分，图表实时联动）。
              </p>
            </div>

            <div
              className="card-soft"
              style={{
                padding: '12px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                maxWidth: '100%',
                flex: '1 1 min(100%, 260px)',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
                错题同步提示
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-body)' }}>
                所有客观题失分项已自动收录至“错题本”，可前往错题本原地重做并逐一清零。
              </div>
            </div>
          </div>

          {/* 分章掌握柱状诊断图 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={17} color="var(--color-primary)" />
              <h3 style={{ fontSize: 16 }}>分章掌握情况诊断柱状图</h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: 12,
              }}
            >
              {allChapters.map((ch) => {
                const stat = diagnosticSummary.chapterBreakdown[ch.id] ?? {
                  earned: 0,
                  total: 0,
                };
                if (stat.total === 0) return null;
                const pct = Math.round((stat.earned / stat.total) * 100);
                const barColor =
                  pct >= 80
                    ? 'var(--color-success)'
                    : pct >= 60
                      ? 'var(--color-accent-amber)'
                      : 'var(--color-primary)';

                return (
                  <div
                    key={ch.id}
                    className="card-soft"
                    style={{
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        fontWeight: 500,
                      }}
                    >
                      <span style={{ color: 'var(--color-ink)' }}>
                        第{ch.number}章 · {ch.shortTitle}
                      </span>
                      <span style={{ color: 'var(--color-body)' }}>
                        {stat.earned} / {stat.total} 分 ({pct}%)
                      </span>
                    </div>
                    <div
                      style={{
                        height: 10,
                        borderRadius: 999,
                        backgroundColor: 'var(--bg-surface-cream-strong)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          backgroundColor: barColor,
                          transition: 'width 260ms ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 题型导航跳转面板（严格按 6 大题分组，选择区分 1-5 单选与 6-10 多选） */}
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
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-ink)' }}>
            题型快速导航（点击题号跳转）
          </span>
          <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>
            带 ★ 标识为核心高频必考题
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {groupedSections.map((sec) => {
            if (sec.meta.key === 'choice') {
              const singleItems = sec.items.filter((it) => it.q.type === 'single');
              const multiItems = sec.items.filter((it) => it.q.type === 'multi');
              return (
                <div
                  key={sec.meta.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--color-muted)',
                      minWidth: 62,
                    }}
                  >
                    {sec.meta.navLabel}：
                  </span>

                  {singleItems.length > 0 && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                      }}
                    >
                      <span
                        className="badge badge-teal"
                        style={{ fontSize: 11, padding: '2px 8px' }}
                      >
                        1-5单选
                      </span>
                      {singleItems.map((it) => renderNavButton(it))}
                    </div>
                  )}

                  {multiItems.length > 0 && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                      }}
                    >
                      <span
                        className="badge badge-amber"
                        style={{ fontSize: 11, padding: '2px 8px' }}
                      >
                        6-10多选
                      </span>
                      {multiItems.map((it) => renderNavButton(it))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div
                key={sec.meta.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--color-muted)',
                    minWidth: 62,
                  }}
                >
                  {sec.meta.navLabel}：
                </span>
                {sec.items.map((it) => renderNavButton(it))}
              </div>
            );
          })}
        </div>
      </section>

      {/* 严格 6 大题型试题清单 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {groupedSections.map((sec) => {
          const sectionScore = sec.items.reduce((s, it) => s + it.q.score, 0);
          const isChoice = sec.meta.key === 'choice';

          if (!isChoice) {
            return (
              <section
                key={sec.meta.key}
                ref={(el) => {
                  sectionRefs.current[sec.meta.key] = el;
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    borderBottom: '1px solid var(--border-hairline)',
                    paddingBottom: 6,
                  }}
                >
                  <h2 style={{ fontSize: 22 }}>{sec.meta.title}</h2>
                  <span className="badge badge-cream" style={{ maxWidth: '100%' }}>
                    {sec.meta.specLabel}（实计 {sectionScore} 分）
                  </span>
                </div>

                {sec.items.map((item) => renderQuestionCard(item, false))}
              </section>
            );
          }

          // 四、选择题：统一大题下分两部分渲染「1-5单选」与「6-10多选」
          const singleItems = sec.items.filter((it) => it.q.type === 'single');
          const multiItems = sec.items.filter((it) => it.q.type === 'multi');

          return (
            <section
              key={sec.meta.key}
              ref={(el) => {
                sectionRefs.current[sec.meta.key] = el;
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  borderBottom: '1px solid var(--border-hairline)',
                  paddingBottom: 6,
                }}
              >
                <h2 style={{ fontSize: 22 }}>{sec.meta.title}</h2>
                <span className="badge badge-cream" style={{ maxWidth: '100%' }}>
                  {sec.meta.specLabel}（实计 {sectionScore} 分）
                </span>
              </div>

              {singleItems.length > 0 && (
                <>
                  <div
                    className="card-soft"
                    style={{
                      padding: '10px 14px',
                      borderLeft: '4px solid var(--color-accent-teal)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 14, color: 'var(--color-ink)' }}>
                      第一部分 · 单项选择题（第 1–{singleItems.length} 题，每题 1 分）
                    </strong>
                    <span className="badge badge-teal">单选 · 每题 1 分</span>
                  </div>
                  {singleItems.map((item) => renderQuestionCard(item, true))}
                </>
              )}

              {multiItems.length > 0 && (
                <>
                  <div
                    className="card-soft"
                    style={{
                      padding: '10px 14px',
                      marginTop: 6,
                      borderLeft: '4px solid var(--color-primary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 14, color: 'var(--color-ink)' }}>
                      第二部分 · 多项选择题（第 {singleItems.length + 1}–
                      {singleItems.length + multiItems.length} 题，每题 2 分，多选/少选/错选均不得分）
                    </strong>
                    <span className="badge badge-amber">多选 · 每题 2 分</span>
                  </div>
                  {multiItems.map((item) => renderQuestionCard(item, true))}
                </>
              )}
            </section>
          );
        })}
      </div>

      {/* 底部交卷按钮 */}
      {!submitted && (
        <div
          className="card-cream"
          style={{
            padding: '18px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <AlertCircle size={16} color="var(--color-primary)" />
            <span>
              已完成 {answeredTotal} / {orderedQuestions.length} 题，未作答的客观题交卷后将记为 0 分并纳入错题本。
            </span>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleSubmitExam}>
            <Send size={15} />
            <span>确认交卷并生成诊断报告</span>
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default ExamView;
