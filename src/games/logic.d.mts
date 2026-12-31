export function shuffle<T>(list: T[], rng?: () => number): T[]
export function baseSyllable(s: string): string
export function scoreGain(streak: number): number
export const DAILY_CHARS: string[]
export function toCjk(s: unknown): string
export function dailyKey(date?: Date): string
export function dailyFeihuaChar(day: string): string
export function feihuaPool(lines: any[], char: string): any[]
export function judgeFeihua(input: string, char: string, lines: any[], used?: Set<string>): any
export function feihuaHint(lines: any[], char: string, used?: Set<string>, rng?: () => number): any
export function chengyuMeta(words: any[]): Map<string, { firstSyl: string; lastSyl: string }>
export function linkKind(prev: any, next: any, meta: Map<string, any>): string | null
export function chengyuSuccessors(words: any[], word: any, meta?: Map<string, any>): any[]
export function buildChengyuRound(words: any[], current: any, rng?: () => number, minStepsAfter?: number, meta?: Map<string, any>): any
export function buildChengyuRounds(words: any[], rng?: () => number, count?: number): any[]
export function buildXiehouyuRound(items: any[], rng?: () => number, used?: Set<string>): any
export function buildXiehouyuRounds(items: any[], rng?: () => number, count?: number): any[]
export function buildDuilianRound(items: any[], rng?: () => number, used?: Set<string>): any
export function buildDuilianRounds(items: any[], rng?: () => number, count?: number): any[]
export function buildChaiziRound(items: any[], rng?: () => number, used?: Set<string>): any
export function buildChaiziRounds(items: any[], rng?: () => number, count?: number): any[]
export function buildJiejuRound(items: any[], rng?: () => number, used?: Set<string>): any
export function buildJiejuRounds(items: any[], rng?: () => number, count?: number): any[]
export function buildCuoziRounds(items: any[], rng?: () => number, count?: number): any[]
export function buildPianpangRounds(items: any[], rng?: () => number, count?: number): any[]
export function bestKey(game: string): string
export function historyKey(game: string): string
export function summarize(answers: any[], rounds: any[]): any
export const QUIZ_ZONES: { id: 'all' | 'mainline' | 'traditional'; label: string; note: string }[]
export const QUIZ_DAILY_COUNT: number
export const QUIZ_CHALLENGE_COUNT: number
export const QUIZ_SECONDS: number
export function seedFrom(text: unknown): number
export function seededRng(seed: number | string): () => number
export function quizPool(bank: any[], zone?: string): any[]
export function selectDailyQuestions(bank: any[], zone: string, day: string, count?: number): any[]
export function selectChallengeQuestions(bank: any[], zone: string, count?: number, rng?: () => number): any[]
export function judgeQuizAnswer(question: any, choice: number): boolean
export function summarizeQuiz(answers: any[], total: number): any
export function quizVerdict(correct: number, total: number): { badge: string; title: string; text: string }