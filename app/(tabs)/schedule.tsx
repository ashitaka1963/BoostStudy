import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TaskItem } from '@/components/TaskItem';
import {
    getStudyPlans,
    updateTaskStatus
} from '@/lib/storage';
import { StudyPlan, Subject, Task } from '@/types';

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];
const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

export default function Schedule() {
    const [plans, setPlans] = useState<StudyPlan[]>([]);
    const [selectedDate, setSelectedDate] = useState(new Date());

    const loadData = async () => {
        const data = await getStudyPlans();
        setPlans(data);
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const handleToggleTask = async (planId: string, subjectId: string, task: Task) => {
        const newStatus = task.status === 'completed' ? 'not_started' : 'completed';
        await updateTaskStatus(planId, subjectId, task.id, newStatus);
        await loadData();
    };

    // Get week dates around selected date
    const getWeekDates = () => {
        const dates: Date[] = [];
        const start = new Date(selectedDate);
        start.setDate(start.getDate() - start.getDay()); // Start from Sunday

        for (let i = 0; i < 7; i++) {
            const date = new Date(start);
            date.setDate(start.getDate() + i);
            dates.push(date);
        }
        return dates;
    };

    // Get all tasks for display (since we don't have specific due dates set)
    const getAllTasks = (): { task: Task; subject: Subject; plan: StudyPlan }[] => {
        const results: { task: Task; subject: Subject; plan: StudyPlan }[] = [];
        plans.forEach(plan => {
            plan.subjects.forEach(subject => {
                subject.tasks.forEach(task => {
                    results.push({ task, subject, plan });
                });
            });
        });
        return results;
    };

    const weekDates = getWeekDates();
    const allTasks = getAllTasks();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const completedTasks = allTasks.filter(t => t.task.status === 'completed');
    const inProgressTasks = allTasks.filter(t => t.task.status === 'in_progress');
    const notStartedTasks = allTasks.filter(t => t.task.status === 'not_started');

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Header */}
            <LinearGradient
                colors={['#10B981', '#059669', '#047857']}
                style={styles.header}
            >
                <SafeAreaView edges={['top']}>
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>スケジュール</Text>
                        <Text style={styles.headerMonth}>
                            {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}年
                        </Text>
                    </View>

                    {/* Week calendar */}
                    <View style={styles.weekContainer}>
                        {weekDates.map((date, index) => {
                            const isToday = date.toDateString() === today.toDateString();
                            const isSelected = date.toDateString() === selectedDate.toDateString();

                            return (
                                <Pressable
                                    key={index}
                                    style={[
                                        styles.dayItem,
                                        isSelected && styles.dayItemSelected,
                                    ]}
                                    onPress={() => setSelectedDate(date)}
                                >
                                    <Text style={[
                                        styles.dayName,
                                        isSelected && styles.dayTextSelected,
                                    ]}>
                                        {DAYS[index]}
                                    </Text>
                                    <Text style={[
                                        styles.dayNumber,
                                        isSelected && styles.dayTextSelected,
                                        isToday && !isSelected && styles.dayToday,
                                    ]}>
                                        {date.getDate()}
                                    </Text>
                                    {isToday && (
                                        <View style={[
                                            styles.todayDot,
                                            isSelected && styles.todayDotSelected,
                                        ]} />
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>
                </SafeAreaView>
            </LinearGradient>

            {/* Task list */}
            <ScrollView
                style={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* In Progress Section */}
                {inProgressTasks.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#F59E0B' }]} />
                            <Text style={styles.sectionTitle}>進行中</Text>
                            <Text style={styles.sectionCount}>{inProgressTasks.length}件</Text>
                        </View>
                        {inProgressTasks.map(({ task, subject, plan }) => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                subjectColor={subject.color}
                                subjectName={subject.name}
                                onToggle={() => handleToggleTask(plan.id, subject.id, task)}
                            />
                        ))}
                    </View>
                )}

                {/* Not Started Section */}
                {notStartedTasks.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#9CA3AF' }]} />
                            <Text style={styles.sectionTitle}>未着手</Text>
                            <Text style={styles.sectionCount}>{notStartedTasks.length}件</Text>
                        </View>
                        {notStartedTasks.map(({ task, subject, plan }) => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                subjectColor={subject.color}
                                subjectName={subject.name}
                                onToggle={() => handleToggleTask(plan.id, subject.id, task)}
                            />
                        ))}
                    </View>
                )}

                {/* Completed Section */}
                {completedTasks.length > 0 && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <View style={[styles.sectionDot, { backgroundColor: '#10B981' }]} />
                            <Text style={styles.sectionTitle}>完了</Text>
                            <Text style={styles.sectionCount}>{completedTasks.length}件</Text>
                        </View>
                        {completedTasks.map(({ task, subject, plan }) => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                subjectColor={subject.color}
                                subjectName={subject.name}
                                onToggle={() => handleToggleTask(plan.id, subject.id, task)}
                            />
                        ))}
                    </View>
                )}

                {/* Empty state */}
                {allTasks.length === 0 && (
                    <View style={styles.emptyState}>
                        <Ionicons name="calendar-outline" size={64} color="#D1D5DB" />
                        <Text style={styles.emptyTitle}>タスクがありません</Text>
                        <Text style={styles.emptySubtitle}>勉強計画を作成してタスクを追加しましょう</Text>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        paddingBottom: 20,
    },
    headerContent: {
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    headerMonth: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },
    weekContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 10,
        marginTop: 20,
    },
    dayItem: {
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 16,
    },
    dayItemSelected: {
        backgroundColor: '#FFFFFF',
    },
    dayName: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.7)',
        marginBottom: 8,
    },
    dayNumber: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    dayTextSelected: {
        color: '#10B981',
    },
    dayToday: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    todayDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#FFFFFF',
        marginTop: 4,
    },
    todayDotSelected: {
        backgroundColor: '#10B981',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        marginTop: -10,
    },
    section: {
        marginTop: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        flex: 1,
    },
    sectionCount: {
        fontSize: 14,
        color: '#6B7280',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#6B7280',
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 8,
        textAlign: 'center',
    },
});
