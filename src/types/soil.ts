// 基础土壤学复习平台核心领域模型与持久化状态类型定义

export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6';

export type TabId =
  | 'dashboard'
  | 'atlas'
  | 'blanks'
  | 'labs'
  | 'flashcards'
  | 'drills'
  | 'exam'
  | 'mistakes'
  | 'print';

export type BlankType = 'definition' | 'mechanism' | 'formula' | 'comparison' | 'list';

export interface ClassroomBlank {
  id: string;
  chapterId: ChapterId;
  sectionTitle: string;
  sourcePdf: string;
  sourcePage: number;
  blankType: BlankType;
  prompt: string;
  contextBefore?: string;
  standardAnswer: string;
  keywords: string[];
  examTip?: string;
  importance: 'high' | 'core';
  isUserClassNote?: boolean;
  teacherNote?: string;
  classNoteIndex?: number;
}

export interface KnowledgeTable {
  title: string;
  headers: string[];
  rows: string[][];
  note?: string;
}

export interface KnowledgeFormula {
  name: string;
  expression: string;
  meaning: string;
  typicalValues?: string;
}

export interface KnowledgePoint {
  id: string;
  title: string;
  summary: string;
  bullets?: string[];
  sourcePdf: string;
  sourcePage: number;
  tags?: string[];
  isBlankRelated?: boolean;
  blankId?: string;
  table?: KnowledgeTable;
  formula?: KnowledgeFormula;
}

export interface LectureSection {
  id: string;
  code: string;
  title: string;
  sourcePdfs: string[];
  points: KnowledgePoint[];
}

export interface FlashcardItem {
  id: string;
  chapterId: ChapterId;
  kpId?: string;
  category: 'concept' | 'blank' | 'formula' | 'comparison';
  front: string;
  back: string;
  hint?: string;
  sourceRef?: string;
}

export interface ChapterData {
  id: ChapterId;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  sourcePdfs: string[];
  examFocus: string[];
  sections: LectureSection[];
  blanks: ClassroomBlank[];
  flashcards: FlashcardItem[];
}

export interface NumberDrillItem {
  id: string;
  chapterId: ChapterId;
  kpId?: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface CompareDrillItem {
  id: string;
  chapterId: ChapterId;
  kpId?: string;
  pairTitle: string;
  statement: string;
  choiceA: string;
  choiceB: string;
  answer: 'A' | 'B';
  explanation: string;
}

export type ExamQuestionType = 'single' | 'multi' | 'judge' | 'fill' | 'term' | 'short' | 'essay';

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  score: number;
  chapterId: ChapterId;
  kpId?: string;
  isBlankPoint?: boolean;
  stem: string;
  options?: string[];
  correctSingle?: number;
  correctMulti?: number[];
  correctJudge?: boolean;
  correctFill?: string[];
  referenceAnswer?: string;
  rubricKeywords?: string[];
  explanation: string;
}

export interface ExamPaper {
  id: 'A' | 'B';
  title: string;
  subtitle: string;
  durationMinutes: number;
  totalScore: number;
  questions: ExamQuestion[];
}

// 持久化状态类型（localStorage + JSON 导入导出）

export interface Sm2CardState {
  interval: number;
  ease: number;
  reps: number;
  nextReview: number;
  lastRatedAt?: number;
}

export interface BlankPracticeRecord {
  note?: string;
  mastered?: boolean;
  bestScorePct?: number;
  lastPracticedAt?: number;
}

export interface MistakeRecord {
  questionId: string;
  source: 'exam' | 'drill';
  chapterId: ChapterId;
  kpId?: string;
  stem: string;
  yourAnswer: string;
  correctAnswer: string;
  explanation: string;
  wrongCount: number;
  lastWrongAt: number;
}

export interface ExamAttemptRecord {
  paperId: 'A' | 'B';
  submittedAt: number;
  autoScore: number;
  subjectiveSelfScore: number;
  totalScore: number;
  maxScore: number;
  chapterBreakdown: Record<string, { earned: number; total: number }>;
}

export interface UserProgressState {
  masteredKpIds: string[];
  blankRecords: Record<string, BlankPracticeRecord>;
  sm2: Record<string, Sm2CardState>;
  mistakes: Record<string, MistakeRecord>;
  examHistory: ExamAttemptRecord[];
}
