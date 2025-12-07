import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Card';
import { ProgressRing } from '@/components/ProgressRing';
import { TaskItem } from '@/components/TaskItem';
import {
  calculatePlanSummary,
  createSampleData,
  getStudyPlans,
  updateTaskStatus
} from '@/lib/storage';
import { StudyPlan, Subject, Task } from '@/types';

export default function Dashboard() {
  const router = useRouter();
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    await createSampleData();
    const data = await getStudyPlans();
    setPlans(data);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleTask = async (planId: string, subjectId: string, task: Task) => {
    const newStatus = task.status === 'completed' ? 'not_started' : 'completed';
    await updateTaskStatus(planId, subjectId, task.id, newStatus);
    await loadData();
  };

  // Calculate overall progress
  const overallSummary = plans.reduce(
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

  const progressPercentage = overallSummary.totalTasks > 0
    ? Math.round((overallSummary.completedTasks / overallSummary.totalTasks) * 100)
    : 0;

  // Get all incomplete tasks
  const incompleteTasks: { task: Task; subject: Subject; plan: StudyPlan }[] = [];
  plans.forEach(plan => {
    plan.subjects.forEach(subject => {
      subject.tasks.forEach(task => {
        if (task.status !== 'completed') {
          incompleteTasks.push({ task, subject, plan });
        }
      });
    });
  });

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'おはようございます';
    if (hour < 18) return 'こんにちは';
    return 'こんばんは';
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header with gradient */}
      <LinearGradient
        colors={['#4F46E5', '#6366F1', '#818CF8']}
        style={styles.header}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>{getGreeting()} 👋</Text>
              <Text style={styles.headerTitle}>今日も頑張りましょう！</Text>
            </View>
            <Pressable
              style={styles.settingsButton}
              onPress={() => router.push('/modal')}
            >
              <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Progress summary */}
          <View style={styles.progressCard}>
            <ProgressRing
              progress={progressPercentage}
              size={100}
              strokeWidth={10}
              color="#4F46E5"
              label="完了"
            />
            <View style={styles.progressStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{overallSummary.completedTasks}</Text>
                <Text style={styles.statLabel}>完了</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{overallSummary.inProgressTasks}</Text>
                <Text style={styles.statLabel}>進行中</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{overallSummary.totalTasks - overallSummary.completedTasks}</Text>
                <Text style={styles.statLabel}>残り</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Main content */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Study Plans */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>勉強計画</Text>
            <Pressable onPress={() => router.push('/plan/create')}>
              <Ionicons name="add-circle" size={28} color="#4F46E5" />
            </Pressable>
          </View>

          {plans.map((plan, index) => {
            const summary = calculatePlanSummary(plan);
            return (
              <Card
                key={plan.id}
                title={plan.name}
                subtitle={`${summary.daysRemaining}日後が目標`}
                icon="book"
                color="#4F46E5"
                progress={summary.progressPercentage}
                onPress={() => router.push(`/plan/${plan.id}`)}
                index={index}
              />
            );
          })}
        </View>

        {/* Today's Tasks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>やることリスト 📝</Text>

          {incompleteTasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-done-circle" size={48} color="#10B981" />
              <Text style={styles.emptyText}>すべてのタスクを完了しました！</Text>
            </View>
          ) : (
            incompleteTasks.slice(0, 5).map(({ task, subject, plan }, index) => (
              <TaskItem
                key={task.id}
                task={task}
                subjectColor={subject.color}
                subjectName={subject.name}
                onToggle={() => handleToggleTask(plan.id, subject.id, task)}
                index={index}
              />
            ))
          )}

          {incompleteTasks.length > 5 && (
            <Pressable style={styles.viewAllButton}>
              <Text style={styles.viewAllText}>
                すべて見る ({incompleteTasks.length}件)
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#4F46E5" />
            </Pressable>
          )}
        </View>

        {/* Bottom padding */}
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
    zIndex: 1,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  settingsButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
  },
  progressCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    alignItems: 'center',
  },
  progressStats: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 8,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F46E5',
    marginRight: 4,
  },
});
