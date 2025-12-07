import { PlanSummary, StudyPlan, Subject, Task } from '@/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PLANS_KEY = 'study_plans';

// Generate unique ID
export const generateId = (): string => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Get all study plans
export const getStudyPlans = async (): Promise<StudyPlan[]> => {
    try {
        const data = await AsyncStorage.getItem(PLANS_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error getting study plans:', error);
        return [];
    }
};

// Get a single study plan by ID
export const getStudyPlan = async (id: string): Promise<StudyPlan | null> => {
    const plans = await getStudyPlans();
    return plans.find(plan => plan.id === id) || null;
};

// Save a new study plan
export const createStudyPlan = async (plan: Omit<StudyPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<StudyPlan> => {
    const plans = await getStudyPlans();
    const newPlan: StudyPlan = {
        ...plan,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    plans.push(newPlan);
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(plans));
    return newPlan;
};

// Update a study plan
export const updateStudyPlan = async (id: string, updates: Partial<StudyPlan>): Promise<StudyPlan | null> => {
    console.log('Updating plan:', id, Object.keys(updates));
    const plans = await getStudyPlans();
    const index = plans.findIndex(plan => plan.id === id);
    if (index === -1) {
        console.error('Plan not found for update:', id);
        return null;
    }

    plans[index] = {
        ...plans[index],
        ...updates,
        updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(plans));
    console.log('Plan updated successfully');
    return plans[index];
};



// Add subject to plan
export const addSubjectToPlan = async (
    planId: string,
    subject: Omit<Subject, 'id'>
): Promise<StudyPlan | null> => {
    console.log('Adding subject to plan:', planId, subject.name);
    try {
        const plan = await getStudyPlan(planId);
        if (!plan) {
            console.error('Plan not found in addSubjectToPlan:', planId);
            return null;
        }

        const newSubject: Subject = {
            ...subject,
            id: generateId(),
        };

        // Create a new array to ensure we're not just modifying a reference that might be lost
        const updatedSubjects = [...plan.subjects, newSubject];
        console.log('New subjects count:', updatedSubjects.length);

        await updateStudyPlan(planId, { subjects: updatedSubjects });

        // Return the updated plan
        return await getStudyPlan(planId);
    } catch (error) {
        console.error('Error in addSubjectToPlan:', error);
        throw error;
    }
};

// Delete a study plan
export const deleteStudyPlan = async (id: string): Promise<boolean> => {
    const plans = await getStudyPlans();
    const filtered = plans.filter(plan => plan.id !== id);
    if (filtered.length === plans.length) return false;
    await AsyncStorage.setItem(PLANS_KEY, JSON.stringify(filtered));
    return true;
};

// Update task status
export const updateTaskStatus = async (
    planId: string,
    subjectId: string,
    taskId: string,
    status: Task['status']
): Promise<boolean> => {
    const plan = await getStudyPlan(planId);
    if (!plan) return false;

    const subject = plan.subjects.find(s => s.id === subjectId);
    if (!subject) return false;

    const task = subject.tasks.find(t => t.id === taskId);
    if (!task) return false;

    task.status = status;
    task.completedAt = status === 'completed' ? new Date().toISOString() : undefined;

    await updateStudyPlan(planId, plan);
    return true;
};

// Add task to subject
export const addTaskToSubject = async (
    planId: string,
    subjectId: string,
    task: Omit<Task, 'id'>
): Promise<Task | null> => {
    const plan = await getStudyPlan(planId);
    if (!plan) return null;

    const subject = plan.subjects.find(s => s.id === subjectId);
    if (!subject) return null;

    const newTask: Task = {
        ...task,
        id: generateId(),
    };
    subject.tasks.push(newTask);

    await updateStudyPlan(planId, plan);
    return newTask;
};

// Delete task
export const deleteTask = async (
    planId: string,
    subjectId: string,
    taskId: string
): Promise<boolean> => {
    console.log('Deleting task:', taskId, 'from subject:', subjectId);
    const plan = await getStudyPlan(planId);
    if (!plan) return false;

    const subject = plan.subjects.find(s => s.id === subjectId);
    if (!subject) return false;

    const initialLength = subject.tasks.length;
    subject.tasks = subject.tasks.filter(t => t.id !== taskId);

    if (subject.tasks.length === initialLength) {
        console.error('Task not found');
        return false;
    }

    await updateStudyPlan(planId, plan);
    console.log('Task deleted successfully');
    return true;
};



// Delete subject from plan
export const deleteSubject = async (
    planId: string,
    subjectId: string
): Promise<boolean> => {
    console.log('Deleting subject:', subjectId, 'from plan:', planId);
    const plan = await getStudyPlan(planId);
    if (!plan) {
        console.error('Plan not found in deleteSubject');
        return false;
    }

    const initialLength = plan.subjects.length;
    const newSubjects = plan.subjects.filter(s => s.id !== subjectId);

    if (newSubjects.length === initialLength) {
        console.error('Subject not found in plan');
        return false;
    }

    await updateStudyPlan(planId, { subjects: newSubjects });
    console.log('Subject deleted successfully. New count:', newSubjects.length);
    return true;
};

// Calculate plan summary
export const calculatePlanSummary = (plan: StudyPlan): PlanSummary => {
    let totalTasks = 0;
    let completedTasks = 0;
    let inProgressTasks = 0;
    let totalMinutes = 0;

    plan.subjects.forEach(subject => {
        subject.tasks.forEach(task => {
            totalTasks++;
            totalMinutes += task.estimatedMinutes || 0;
            if (task.status === 'completed') completedTasks++;
            if (task.status === 'in_progress') inProgressTasks++;
        });
    });

    const today = new Date();
    const targetDate = new Date(plan.targetDate);
    const daysRemaining = Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));

    return {
        totalTasks,
        completedTasks,
        inProgressTasks,
        daysRemaining,
        progressPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        totalMinutes,
    };
};

// Get tasks due today
export const getTasksDueToday = async (): Promise<{ task: Task; subject: Subject; plan: StudyPlan }[]> => {
    const plans = await getStudyPlans();
    const today = new Date().toISOString().split('T')[0];
    const results: { task: Task; subject: Subject; plan: StudyPlan }[] = [];

    plans.forEach(plan => {
        plan.subjects.forEach(subject => {
            subject.tasks.forEach(task => {
                if (task.dueDate?.split('T')[0] === today && task.status !== 'completed') {
                    results.push({ task, subject, plan });
                }
            });
        });
    });

    return results;
};

// Update a task
export const updateTask = async (
    planId: string,
    subjectId: string,
    taskId: string,
    updates: Partial<Task>
): Promise<boolean> => {
    const plan = await getStudyPlan(planId);
    if (!plan) return false;

    const subject = plan.subjects.find(s => s.id === subjectId);
    if (!subject) return false;

    const taskIndex = subject.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return false;

    subject.tasks[taskIndex] = {
        ...subject.tasks[taskIndex],
        ...updates,
    };

    await updateStudyPlan(planId, plan);
    return true;
};

// Study Sessions for statistics
const SESSIONS_KEY = 'study_sessions';

export interface StudySession {
    id: string;
    date: string; // ISO date string
    planId: string;
    subjectId: string;
    taskId?: string;
    durationMinutes: number;
    completedAt: string;
}

export const getStudySessions = async (): Promise<StudySession[]> => {
    try {
        const data = await AsyncStorage.getItem(SESSIONS_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Error getting study sessions:', error);
        return [];
    }
};

export const addStudySession = async (
    session: Omit<StudySession, 'id' | 'completedAt'>
): Promise<StudySession> => {
    const sessions = await getStudySessions();
    const newSession: StudySession = {
        ...session,
        id: generateId(),
        completedAt: new Date().toISOString(),
    };
    sessions.push(newSession);
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    return newSession;
};

export const getSessionsForDateRange = async (
    startDate: Date,
    endDate: Date
): Promise<StudySession[]> => {
    const sessions = await getStudySessions();
    return sessions.filter(session => {
        const sessionDate = new Date(session.date);
        return sessionDate >= startDate && sessionDate <= endDate;
    });
};

export const getWeeklyStats = async (): Promise<{
    dailyMinutes: { date: string; minutes: number }[];
    totalMinutes: number;
    completedTasks: number;
}> => {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 6);
    weekAgo.setHours(0, 0, 0, 0);

    const sessions = await getSessionsForDateRange(weekAgo, today);
    const plans = await getStudyPlans();

    // Calculate daily minutes
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < 7; i++) {
        const date = new Date(weekAgo);
        date.setDate(date.getDate() + i);
        dailyMap.set(date.toISOString().split('T')[0], 0);
    }

    sessions.forEach(session => {
        const dateKey = session.date.split('T')[0];
        if (dailyMap.has(dateKey)) {
            dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + session.durationMinutes);
        }
    });

    const dailyMinutes = Array.from(dailyMap.entries()).map(([date, minutes]) => ({
        date,
        minutes,
    }));

    // Count completed tasks from the week
    let completedTasks = 0;
    plans.forEach(plan => {
        plan.subjects.forEach(subject => {
            subject.tasks.forEach(task => {
                if (task.completedAt) {
                    const completedDate = new Date(task.completedAt);
                    if (completedDate >= weekAgo && completedDate <= today) {
                        completedTasks++;
                    }
                }
            });
        });
    });

    return {
        dailyMinutes,
        totalMinutes: sessions.reduce((sum, s) => sum + s.durationMinutes, 0),
        completedTasks,
    };
};

// Create sample data for testing
export const createSampleData = async (): Promise<void> => {
    const existingPlans = await getStudyPlans();
    if (existingPlans.length > 0) return;

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const targetDate = new Date(today);
    targetDate.setMonth(targetDate.getMonth() + 2);

    await createStudyPlan({
        name: 'FP3級 合格計画',
        description: 'ファイナンシャルプランナー3級の試験対策',
        startDate: today.toISOString(),
        targetDate: targetDate.toISOString(),
        subjects: [
            {
                id: generateId(),
                name: 'ライフプランニング',
                color: '#4F46E5',
                priority: 1,
                tasks: [
                    {
                        id: generateId(),
                        name: 'テキスト第1章を読む',
                        status: 'completed',
                        estimatedMinutes: 60,
                        scheduledDate: today.toISOString(),
                        reviewCount: 1,
                        lastReviewDate: today.toISOString(),
                        nextReviewDate: tomorrow.toISOString()
                    },
                    {
                        id: generateId(),
                        name: '練習問題を解く',
                        status: 'in_progress',
                        estimatedMinutes: 45,
                        scheduledDate: today.toISOString(),
                        reviewCount: 0
                    },
                    {
                        id: generateId(),
                        name: '過去問5年分',
                        status: 'not_started',
                        estimatedMinutes: 120,
                        scheduledDate: tomorrow.toISOString(),
                        reviewCount: 0
                    },
                ],
            },
            {
                id: generateId(),
                name: 'リスク管理',
                color: '#10B981',
                priority: 2,
                tasks: [
                    {
                        id: generateId(),
                        name: 'テキスト第2章を読む',
                        status: 'not_started',
                        estimatedMinutes: 60,
                        scheduledDate: nextWeek.toISOString(),
                        reviewCount: 0
                    },
                    {
                        id: generateId(),
                        name: '保険の種類まとめ',
                        status: 'not_started',
                        estimatedMinutes: 30,
                        reviewCount: 0
                    },
                ],
            },
            {
                id: generateId(),
                name: '金融資産運用',
                color: '#F59E0B',
                priority: 2,
                tasks: [
                    { id: generateId(), name: '株式の基礎', status: 'not_started', estimatedMinutes: 45 },
                    { id: generateId(), name: '債券の基礎', status: 'not_started', estimatedMinutes: 45 },
                    { id: generateId(), name: '投資信託', status: 'not_started', estimatedMinutes: 45 },
                ],
            },
            {
                id: generateId(),
                name: 'タックスプランニング',
                color: '#EF4444',
                priority: 3,
                tasks: [
                    { id: generateId(), name: '所得税の基本', status: 'not_started', estimatedMinutes: 60 },
                    { id: generateId(), name: '確定申告', status: 'not_started', estimatedMinutes: 30 },
                ],
            },
        ],
    });
};
