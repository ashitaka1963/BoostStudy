import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/contexts/ThemeContext';
import {
    calculatePlanSummary,
    getStudyPlans,
    getWeeklyStats
} from '@/lib/storage';
import { StudyPlan } from '@/types';

const DAYS = ['日', '月', '火', '水', '木', '金', '土'];

export default function Stats() {
    const { colors, isDark } = useTheme();
    const [plans, setPlans] = useState<StudyPlan[]>([]);
    const [weeklyStats, setWeeklyStats] = useState<{
        dailyMinutes: { date: string; minutes: number }[];
        totalMinutes: number;
        completedTasks: number;
    }>({ dailyMinutes: [], totalMinutes: 0, completedTasks: 0 });

    const loadData = async () => {
        const plansData = await getStudyPlans();
        setPlans(plansData);
        const stats = await getWeeklyStats();
        setWeeklyStats(stats);
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    // Calculate overall stats
    const overallStats = plans.reduce(
        (acc, plan) => {
            const summary = calculatePlanSummary(plan);
            return {
                totalTasks: acc.totalTasks + summary.totalTasks,
                completedTasks: acc.completedTasks + summary.completedTasks,
                inProgressTasks: acc.inProgressTasks + summary.inProgressTasks,
            };
        },
        { totalTasks: 0, completedTasks: 0, inProgressTasks: 0 }
    );

    const progressPercentage = overallStats.totalTasks > 0
        ? Math.round((overallStats.completedTasks / overallStats.totalTasks) * 100)
        : 0;

    // Get max minutes for chart scaling
    const maxMinutes = Math.max(...weeklyStats.dailyMinutes.map(d => d.minutes), 60);

    // Calculate subject stats
    const subjectStats = plans.flatMap(plan =>
        plan.subjects.map(subject => {
            const completed = subject.tasks.filter(t => t.status === 'completed').length;
            const total = subject.tasks.length;
            return {
                name: subject.name,
                color: subject.color,
                completed,
                total,
                percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
            };
        })
    );

    const styles = createStyles(colors);

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

            {/* Header */}
            <LinearGradient
                colors={['#8B5CF6', '#A78BFA', '#C4B5FD']}
                style={styles.header}
            >
                <SafeAreaView edges={['top']}>
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>統計</Text>
                        <Text style={styles.headerSubtitle}>学習の記録を確認</Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Overall Progress */}
                <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>全体の進捗</Text>
                    <View style={styles.overallStats}>
                        <View style={styles.bigStat}>
                            <Text style={[styles.bigStatValue, { color: colors.primary }]}>
                                {progressPercentage}%
                            </Text>
                            <Text style={[styles.bigStatLabel, { color: colors.textSecondary }]}>
                                完了率
                            </Text>
                        </View>
                        <View style={styles.smallStats}>
                            <View style={styles.smallStat}>
                                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                <Text style={[styles.smallStatValue, { color: colors.text }]}>
                                    {overallStats.completedTasks}
                                </Text>
                                <Text style={[styles.smallStatLabel, { color: colors.textSecondary }]}>
                                    完了
                                </Text>
                            </View>
                            <View style={styles.smallStat}>
                                <Ionicons name="time" size={20} color={colors.warning} />
                                <Text style={[styles.smallStatValue, { color: colors.text }]}>
                                    {overallStats.inProgressTasks}
                                </Text>
                                <Text style={[styles.smallStatLabel, { color: colors.textSecondary }]}>
                                    進行中
                                </Text>
                            </View>
                            <View style={styles.smallStat}>
                                <Ionicons name="list" size={20} color={colors.textTertiary} />
                                <Text style={[styles.smallStatValue, { color: colors.text }]}>
                                    {overallStats.totalTasks}
                                </Text>
                                <Text style={[styles.smallStatLabel, { color: colors.textSecondary }]}>
                                    合計
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Weekly Chart */}
                <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>今週の学習時間</Text>
                    <View style={styles.chart}>
                        {weeklyStats.dailyMinutes.map((day, index) => {
                            const date = new Date(day.date);
                            const dayName = DAYS[date.getDay()];
                            const height = maxMinutes > 0 ? (day.minutes / maxMinutes) * 100 : 0;
                            const isToday = new Date().toISOString().split('T')[0] === day.date;

                            return (
                                <View key={day.date} style={styles.chartBar}>
                                    <View style={styles.barContainer}>
                                        <View
                                            style={[
                                                styles.bar,
                                                {
                                                    height: `${Math.max(height, 5)}%`,
                                                    backgroundColor: isToday ? colors.primary : colors.primaryLight,
                                                },
                                            ]}
                                        />
                                    </View>
                                    <Text style={[
                                        styles.chartLabel,
                                        { color: isToday ? colors.primary : colors.textSecondary }
                                    ]}>
                                        {dayName}
                                    </Text>
                                    <Text style={[styles.chartValue, { color: colors.textTertiary }]}>
                                        {day.minutes > 0 ? `${day.minutes}分` : '-'}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                    <View style={styles.chartSummary}>
                        <Text style={[styles.chartSummaryText, { color: colors.textSecondary }]}>
                            今週の合計: <Text style={{ color: colors.primary, fontWeight: '600' }}>
                                {weeklyStats.totalMinutes}分
                            </Text>
                        </Text>
                    </View>
                </View>

                {/* Subject Progress */}
                <View style={[styles.card, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>科目別進捗</Text>
                    {subjectStats.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="school-outline" size={40} color={colors.textTertiary} />
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                科目がありません
                            </Text>
                        </View>
                    ) : (
                        subjectStats.map((subject, index) => (
                            <View key={index} style={styles.subjectItem}>
                                <View style={styles.subjectHeader}>
                                    <View style={[styles.subjectDot, { backgroundColor: subject.color }]} />
                                    <Text style={[styles.subjectName, { color: colors.text }]}>
                                        {subject.name}
                                    </Text>
                                    <Text style={[styles.subjectCount, { color: colors.textSecondary }]}>
                                        {subject.completed}/{subject.total}
                                    </Text>
                                </View>
                                <View style={[styles.progressBar, { backgroundColor: colors.surfaceSecondary }]}>
                                    <View
                                        style={[
                                            styles.progressFill,
                                            {
                                                width: `${subject.percentage}%`,
                                                backgroundColor: subject.color,
                                            },
                                        ]}
                                    />
                                </View>
                            </View>
                        ))
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const createStyles = (colors: any) => StyleSheet.create({
    container: {
        flex: 1,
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
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    card: {
        borderRadius: 16,
        padding: 20,
        marginTop: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 16,
    },
    overallStats: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    bigStat: {
        alignItems: 'center',
        marginRight: 30,
    },
    bigStatValue: {
        fontSize: 48,
        fontWeight: '700',
    },
    bigStatLabel: {
        fontSize: 14,
        marginTop: 4,
    },
    smallStats: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    smallStat: {
        alignItems: 'center',
    },
    smallStatValue: {
        fontSize: 20,
        fontWeight: '600',
        marginTop: 4,
    },
    smallStatLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    chart: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        height: 150,
    },
    chartBar: {
        flex: 1,
        alignItems: 'center',
    },
    barContainer: {
        width: 24,
        height: 100,
        justifyContent: 'flex-end',
    },
    bar: {
        width: '100%',
        borderRadius: 4,
        minHeight: 4,
    },
    chartLabel: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 8,
    },
    chartValue: {
        fontSize: 10,
        marginTop: 2,
    },
    chartSummary: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        alignItems: 'center',
    },
    chartSummaryText: {
        fontSize: 14,
    },
    subjectItem: {
        marginBottom: 16,
    },
    subjectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    subjectDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 10,
    },
    subjectName: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
    subjectCount: {
        fontSize: 13,
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    emptyText: {
        marginTop: 10,
        fontSize: 14,
    },
});
