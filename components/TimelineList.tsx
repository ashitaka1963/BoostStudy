import { Subject, Task } from '@/types';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TaskItem } from './TaskItem';

interface TimelineListProps {
    tasks: Task[];
    subjects: Subject[];
    onToggleTask: (subjectId: string, task: Task) => void;
    onDeleteTask: (subjectId: string, taskId: string) => void;
    onEditTask: (subjectId: string, task: Task) => void;
}

export function TimelineList({
    tasks,
    subjects,
    onToggleTask,
    onDeleteTask,
    onEditTask
}: TimelineListProps) {
    const groupedTasks = useMemo(() => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        const groups = {
            overdue: [] as { task: Task; subject: Subject }[],
            today: [] as { task: Task; subject: Subject }[],
            tomorrow: [] as { task: Task; subject: Subject }[],
            upcoming: [] as { task: Task; subject: Subject }[],
        };

        tasks.forEach(task => {
            if (task.status === 'completed') return; // Hide completed tasks from timeline? Or maybe show them? Let's hide for focus.

            const subject = subjects.find(s => s.tasks.some(t => t.id === task.id));
            if (!subject) return;

            // Determine effective date (Scheduled or Review)
            // Priority: Review Date > Scheduled Date > None
            // Wait, usually review date is the "next" thing to do.
            // If both exist, which is more important? 
            // Let's treat them as separate entries? 
            // Or just check if today matches any?

            // Simpler approach for now: Use the earliest relevant date
            let targetDate: Date | null = null;

            if (task.scheduledDate) {
                targetDate = new Date(task.scheduledDate);
            }
            if (task.nextReviewDate) {
                const reviewDate = new Date(task.nextReviewDate);
                if (!targetDate || reviewDate < targetDate) {
                    targetDate = reviewDate;
                }
            }

            if (!targetDate) {
                // No date, maybe put in upcoming or separate list?
                // skipping for timeline view
                return;
            }

            targetDate.setHours(0, 0, 0, 0);

            const diffDays = (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

            if (diffDays < 0) {
                groups.overdue.push({ task, subject });
            } else if (diffDays === 0) {
                groups.today.push({ task, subject });
            } else if (diffDays === 1) {
                groups.tomorrow.push({ task, subject });
            } else {
                groups.upcoming.push({ task, subject });
            }
        });

        // Sort upcoming by date
        groups.upcoming.sort((a, b) => {
            const dateA = a.task.scheduledDate || a.task.nextReviewDate || '';
            const dateB = b.task.scheduledDate || b.task.nextReviewDate || '';
            return dateA.localeCompare(dateB);
        });

        return groups;
    }, [tasks, subjects]);

    if (
        groupedTasks.overdue.length === 0 &&
        groupedTasks.today.length === 0 &&
        groupedTasks.tomorrow.length === 0 &&
        groupedTasks.upcoming.length === 0
    ) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>予定されたタスクはありません</Text>
            </View>
        );
    }

    const renderSection = (title: string, items: { task: Task; subject: Subject }[], color: string) => {
        if (items.length === 0) return null;
        return (
            <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color }]}>{title} ({items.length})</Text>
                {items.map(({ task, subject }) => (
                    <TaskItem
                        key={task.id}
                        task={task}
                        subjectColor={subject.color}
                        subjectName={subject.name}
                        onToggle={() => onToggleTask(subject.id, task)}
                        onPress={() => onDeleteTask(subject.id, task.id)}
                        onEdit={() => onEditTask(subject.id, task)}
                        index={0} // Disable animation staggering for list updates
                    />
                ))}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {renderSection('期限切れ', groupedTasks.overdue, '#EF4444')}
            {renderSection('今日', groupedTasks.today, '#10B981')}
            {renderSection('明日', groupedTasks.tomorrow, '#3B82F6')}
            {renderSection('今後', groupedTasks.upcoming, '#6B7280')}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    emptyContainer: {
        padding: 20,
        alignItems: 'center',
    },
    emptyText: {
        color: '#9CA3AF',
        fontSize: 14,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginLeft: 4,
    },
});
