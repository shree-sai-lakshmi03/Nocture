export type PrimaryNav = 'home' | 'focus' | 'timeline' | 'insights' | 'more';

export type MoreChamber =
  | 'menu'
  | 'journal'
  | 'tasks'
  | 'habits'
  | 'goals'
  | 'trackers'
  | 'records'
  | 'profile'
  | 'settings'
  | 'data';

export type InsightsCategory =
  | 'productivity'
  | 'time'
  | 'habits'
  | 'wellness'
  | 'learning'
  | 'digital'
  | 'growth'
  | 'finance';

export type TimerMode = 'countdown' | 'stopwatch' | 'overtime' | 'countup' | 'custom_window';
export type TimerTheme = 'velvet_sanctuary' | 'blood_moon' | 'antique_library' | 'obsidian_void';
export type AlarmSoundId =
  | 'cathedral_bell'
  | 'velvet_chime'
  | 'midnight_harp'
  | 'pocket_watch_gong'
  | 'candlelight_drone';

export type VampirePersonality =
  | 'romantic'
  | 'flirty'
  | 'mysterious'
  | 'sarcastic'
  | 'strict'
  | 'comforting';

export type MessageFrequency = 'rare' | 'balanced' | 'frequent' | 'silent';

export type DistractionCategory =
  | 'Phone'
  | 'Social media'
  | 'Random browsing'
  | 'Daydreaming'
  | 'Unnecessary conversations'
  | 'Hunger'
  | 'Sleepiness'
  | 'Anxiety'
  | 'Procrastination'
  | 'Environmental interruption'
  | 'Other';

export const DISTRACTION_CATEGORIES: DistractionCategory[] = [
  'Phone',
  'Social media',
  'Random browsing',
  'Daydreaming',
  'Unnecessary conversations',
  'Hunger',
  'Sleepiness',
  'Anxiety',
  'Procrastination',
  'Environmental interruption',
  'Other',
];

export const DEFAULT_ACTIVITY_CATEGORIES = [
  'Studying',
  'Working',
  'Reading',
  'Exercise',
  'Sleeping',
  'Eating',
  'Cooking',
  'Cleaning',
  'Skincare',
  'Personal care',
  'Entertainment',
  'Social media',
  'Gaming',
  'Socializing',
  'Travelling',
  'Hobbies',
  'Rest',
  'Self-improvement',
  'Unproductive time',
];

export interface DistractionInterval {
  id: string;
  sessionId: string;
  startTime: number; // epoch ms
  endTime: number | null;
  durationMs: number;
  focusTimeBeforeMs: number;
  category: DistractionCategory;
  notes: string;
}

export interface StopwatchLap {
  id: string;
  index: number;
  splitMs: number; // total focus elapsed at lap
  lapMs: number; // delta since previous lap
  timestamp: number;
  label?: string;
}

export interface FocusSession {
  id: string;
  name: string;
  taskId?: string;
  taskTitle?: string;
  mode: TimerMode;
  theme: TimerTheme;
  startTime: number;
  expectedEndTime: number | null;
  actualEndTime: number | null;
  targetDurationMs: number | null;
  pausedTotalMs: number;
  totalFocusMs: number;
  totalDistractedMs: number;
  overtimeMs?: number;
  laps?: StopwatchLap[];
  distractions: DistractionInterval[];
  focusQuality: number; // 0-100
  notes: string;
  completed: boolean;
  isDemo?: boolean;
}

export interface ActiveTimerState {
  sessionId: string;
  name: string;
  taskId?: string;
  taskTitle?: string;
  mode: TimerMode;
  theme: TimerTheme;
  status: 'running' | 'paused' | 'distracted' | 'completed';
  startTime: number; // epoch ms
  expectedEndTime: number | null;
  targetDurationMs: number | null;
  pausedAt: number | null;
  pausedTotalMs: number;
  distractions: DistractionInterval[];
  activeDistractionStart: number | null;
  activeDistractionCategory: DistractionCategory;
  activeDistractionNotes: string;
  laps: StopwatchLap[];
  sessionNotes: string;
  alarmFired: boolean;
  overtimeEnabled: boolean;
}

export interface ActivityEntry {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  category: string;
  subcategory: string;
  notes: string;
  mood: string;
  energyLevel: number;
  productivityRating: number;
  tags: string[];
  allowOverlap?: boolean;
  isDemo?: boolean;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  scope: 'daily' | 'weekly' | 'monthly' | 'long_term';
  priority: 'low' | 'medium' | 'high' | 'critical';
  deadline: string;
  category: string;
  estimatedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  completedAt: string | null;
  recurring: 'none' | 'daily' | 'weekly' | 'monthly';
  subtasks: Subtask[];
  notes: string;
  reminderTime: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  category: string;
  targetCount: number;
  reminderTime: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  count: number;
}

export interface MoodEntry {
  id: string;
  date: string;
  timestamp: number;
  mood: string;
  emotionalState: string;
  stressLevel: number;
  anxietyLevel: number;
  motivation: number;
  energy: number;
  mentalClarity: number;
  notes: string;
  isDemo?: boolean;
}

export type JournalType =
  | 'Daily Diary'
  | 'Morning Journal'
  | 'Evening Journal'
  | 'Gratitude Journal'
  | 'Brain Dump'
  | 'Emotional Reflection'
  | 'Focus Session Note'
  | 'Weekly Reflection'
  | 'Monthly Retrospective';

export interface JournalEntry {
  id: string;
  date: string;
  createdAt: number;
  type: JournalType;
  title: string;
  content: string;
  mood: string;
  tags: string[];
  locked?: boolean;
  isDemo?: boolean;
}

export interface HealthEntry {
  id: string;
  date: string;
  sleepHours: number;
  sleepQuality: number;
  waterMl: number;
  mealsNotes: string;
  exerciseMinutes: number;
  walkingSteps: number;
  restMinutes: number;
  skincareDone: boolean;
  personalCareNotes: string;
  customGoalNotes: string;
  isDemo?: boolean;
}

export interface LearningEntry {
  id: string;
  date: string;
  subject: string;
  minutesSpent: number;
  topicCompleted: string;
  bookTitle: string;
  pagesRead: number;
  courseName: string;
  skillLearned: string;
  isRevision: boolean;
  notes: string;
  isDemo?: boolean;
}

export interface DigitalLifeEntry {
  id: string;
  date: string;
  socialMediaMinutes: number;
  entertainmentMinutes: number;
  gamingMinutes: number;
  browsingMinutes: number;
  digitalDistractionsCount: number;
  screenTimeTotalMinutes: number;
  appNotes: string;
  isDemo?: boolean;
}

export interface FinanceEntry {
  id: string;
  date: string;
  type: 'expense' | 'income' | 'savings';
  amount: number;
  category: string;
  description: string;
  isDemo?: boolean;
}

export interface GrowthEntry {
  id: string;
  date: string;
  title: string;
  type: 'goal' | 'milestone' | 'achievement' | 'challenge' | 'reflection';
  status: 'active' | 'achieved' | 'paused';
  targetDate: string;
  progress: number;
  thingsLearned: string;
  thingsImproved: string;
  thingsToChange: string;
  notes: string;
  isDemo?: boolean;
}

export interface AlarmItem {
  id: string;
  label: string;
  time: string;
  category: 'timer' | 'task' | 'habit' | 'planning' | 'bedtime' | 'wakeup' | 'custom';
  sound: AlarmSoundId;
  enabled: boolean;
  recurringDays: number[];
}

export interface ModuleToggles {
  productivity: boolean;
  habits: boolean;
  mood: boolean;
  health: boolean;
  learning: boolean;
  digitalLife: boolean;
  finance: boolean;
  growth: boolean;
}

export interface UserSettings {
  name: string;
  title: string;
  dailyFocusGoalMinutes: number;
  weeklyFocusGoalMinutes: number;
  dailyTaskGoal: number;
  monthlyBudgetLimit: number;
  preferredTimeFormat: '12h' | '24h';
  timerTheme: TimerTheme;
  alarmSound: AlarmSoundId;
  alarmVolume: number;
  gradualEscalation: boolean;
  enableVibration: boolean;
  enableSystemNotifications: boolean;
  keepScreenAwake: boolean;
  customCategories: string[];
  modules: ModuleToggles;
  journalPinHash: string;
  fontStyle: 'cormorant' | 'classic';
  vampirePersonality: VampirePersonality;
  messageFrequency: MessageFrequency;
  silentMode: boolean;
  onboardingDismissed?: boolean;
}

export interface NocturneDatabase {
  settings: UserSettings;
  sessions: FocusSession[];
  activities: ActivityEntry[];
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  moods: MoodEntry[];
  journals: JournalEntry[];
  health: HealthEntry[];
  learning: LearningEntry[];
  digitalLife: DigitalLifeEntry[];
  finances: FinanceEntry[];
  growth: GrowthEntry[];
  alarms: AlarmItem[];
}
