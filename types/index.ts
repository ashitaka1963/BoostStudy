// Types for BoostStudy App

export type TaskStatus = 'not_started' | 'in_progress' | 'completed';

export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  dueDate?: string; // ISO date string
  scheduledDate?: string; // ISO date string (YYYY-MM-DD)

  // Review tracking
  nextReviewDate?: string; // ISO date string
  lastReviewDate?: string; // ISO date string
  reviewInterval?: number; // Days until next review
  reviewCount?: number;

  description?: string;
  estimatedMinutes?: number;
  completedAt?: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string; // Hex color
  icon?: string;
  priority: number; // 1 (highest) to 5 (lowest)
  tasks: Task[];
}

export interface StudyPlan {
  id: string;
  name: string;
  description?: string;
  startDate: string; // ISO date string
  targetDate: string; // ISO date string
  subjects: Subject[];
  createdAt: string;
  updatedAt: string;
}

// Helper types
export interface DailyProgress {
  date: string;
  completedTasks: number;
  totalTasks: number;
  studyMinutes: number;
}

export interface PlanSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  daysRemaining: number;
  progressPercentage: number;
  totalMinutes: number;
}
