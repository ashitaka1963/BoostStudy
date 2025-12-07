import { ProgressRing } from '@/components/ProgressRing';
import { TaskItem } from '@/components/TaskItem';
import { confirmAction, showAlert } from '@/lib/confirm';
import {
    addSubjectToPlan,
    addTaskToSubject,
    calculatePlanSummary,
    deleteStudyPlan,
    deleteSubject,
    deleteTask,
    getStudyPlan,
    updateTask,
    updateTaskStatus,
} from '@/lib/storage';
import { StudyPlan, Task } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PlanDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const [plan, setPlan] = useState<StudyPlan | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());

    // Add Task State
    const [addingTaskToSubject, setAddingTaskToSubject] = useState<string | null>(null);
    const [newTaskName, setNewTaskName] = useState('');
    const [newTaskMinutes, setNewTaskMinutes] = useState('30');

    // Subject addition state
    const [showSubjectForm, setShowSubjectForm] = useState(false);
    const [newSubjectName, setNewSubjectName] = useState('');
    const [newSubjectColor, setNewSubjectColor] = useState('#4F46E5');

    // Task editing state
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
    const [editTaskName, setEditTaskName] = useState('');
    const [editTaskMinutes, setEditTaskMinutes] = useState('');
    const [editTaskDate, setEditTaskDate] = useState<Date | null>(null);
    const [editNextReviewDate, setEditNextReviewDate] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [datePickerTarget, setDatePickerTarget] = useState<'scheduled' | 'review'>('scheduled');

    const COLORS = [
        '#4F46E5', '#7C3AED', '#EC4899', '#EF4444',
        '#F59E0B', '#10B981', '#06B6D4', '#3B82F6'
    ];

    const loadData = async () => {
        if (!id) return;
        const data = await getStudyPlan(id);
        setPlan(data);
        setLoading(false);
        if (data) {
            // Keep expanded state if possible, otherwise expand all by default for now
            if (expandedSubjects.size === 0) {
                setExpandedSubjects(new Set(data.subjects.map(s => s.id)));
            }
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [id])
    );

    const handleToggleTask = async (subjectId: string, task: Task) => {
        if (!plan) return;
        const newStatus = task.status === 'completed' ? 'not_started' : 'completed';
        await updateTaskStatus(plan.id, subjectId, task.id, newStatus);
        await loadData();
    };

    const toggleSubject = (subjectId: string) => {
        const newExpanded = new Set(expandedSubjects);
        if (newExpanded.has(subjectId)) {
            newExpanded.delete(subjectId);
        } else {
            newExpanded.add(subjectId);
        }
        setExpandedSubjects(newExpanded);
    };

    const handleAddTask = async (subjectId: string) => {
        if (!plan || !newTaskName.trim()) return;

        await addTaskToSubject(plan.id, subjectId, {
            name: newTaskName.trim(),
            status: 'not_started',
            estimatedMinutes: parseInt(newTaskMinutes) || 30,
        });

        setNewTaskName('');
        setNewTaskMinutes('30');
        setAddingTaskToSubject(null);
        await loadData();
    };

    const handleAddSubject = async () => {
        if (!plan || !newSubjectName.trim()) {
            showAlert('エラー', '科目名を入力してください');
            return;
        }

        try {
            const updatedPlan = await addSubjectToPlan(plan.id, {
                name: newSubjectName.trim(),
                color: newSubjectColor,
                priority: plan.subjects.length + 1,
                tasks: [],
            });

            if (updatedPlan) {
                setPlan(updatedPlan);
            }

            setNewSubjectName('');
            setNewSubjectColor(COLORS[0]);
            setShowSubjectForm(false);
        } catch (error) {
            console.error('Error adding subject:', error);
            showAlert('エラー', '科目の追加に失敗しました');
        }
    };

    const startEditingTask = (subjectId: string, task: Task) => {
        setEditingTask(task);
        setEditingSubjectId(subjectId);
        setEditTaskName(task.name);
        setEditTaskMinutes(task.estimatedMinutes?.toString() || '');
        setEditTaskDate(task.scheduledDate ? new Date(task.scheduledDate) : null);
        setEditNextReviewDate(task.nextReviewDate ? new Date(task.nextReviewDate) : null);
    };

    const saveTaskEdit = async () => {
        if (!plan || !editingTask || !editingSubjectId) return;

        await updateTask(plan.id, editingSubjectId, editingTask.id, {
            name: editTaskName,
            estimatedMinutes: parseInt(editTaskMinutes) || 0,
            scheduledDate: editTaskDate?.toISOString(),
            nextReviewDate: editNextReviewDate?.toISOString(),
        });

        setEditingTask(null);
        setEditingSubjectId(null);
        await loadData();
    };

    const setRelativeDate = (target: 'scheduled' | 'review', days: number) => {
        const date = new Date();
        date.setDate(date.getDate() + days);
        if (target === 'scheduled') {
            setEditTaskDate(date);
        } else {
            setEditNextReviewDate(date);
        }
    };

    const onDateChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS !== 'ios') {
            setShowDatePicker(false);
        }

        if (selectedDate) {
            if (datePickerTarget === 'scheduled') {
                setEditTaskDate(selectedDate);
            } else {
                setEditNextReviewDate(selectedDate);
            }
        }
    };

    const handleDeleteSubject = async (subjectId: string) => {
        if (!plan) return;
        confirmAction(
            '科目を削除',
            'この科目とすべてのタスクを削除しますか？',
            async () => {
                await deleteSubject(plan.id, subjectId);
                await loadData();
            }
        );
    };

    const handleDeleteTask = async (subjectId: string, taskId: string) => {
        if (!plan) return;
        confirmAction(
            'タスクを削除',
            'このタスクを削除しますか？',
            async () => {
                await deleteTask(plan.id, subjectId, taskId);
                await loadData();
            }
        );
    };

    const handleDeletePlan = () => {
        confirmAction(
            '計画を削除',
            'この勉強計画を削除しますか？この操作は取り消せません。',
            async () => {
                if (plan) {
                    await deleteStudyPlan(plan.id);
                    router.back();
                }
            }
        );
    };

    const allTasks = useMemo(() => {
        if (!plan) return [];
        return plan.subjects.flatMap(s => s.tasks);
    }, [plan]);

    if (loading || !plan) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4F46E5" />
            </View>
        );
    }

    const summary = calculatePlanSummary(plan);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <LinearGradient
                colors={['#4F46E5', '#4338CA']}
                style={styles.header}
            >
                <SafeAreaView edges={['top']}>
                    <View style={styles.headerTop}>
                        <Pressable
                            style={styles.backButton}
                            onPress={() => router.back()}
                            hitSlop={10}
                        >
                            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                        </Pressable>
                        <Pressable
                            style={styles.deleteButton}
                            onPress={handleDeletePlan}
                            hitSlop={10}
                        >
                            <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
                        </Pressable>
                    </View>

                    <View style={styles.headerContent}>
                        <View style={styles.headerInfo}>
                            <Text style={styles.planName}>{plan.title}</Text>
                            <Text style={styles.planDescription}>{plan.goal}</Text>
                            <View style={styles.dateInfo}>
                                <Ionicons name="calendar-outline" size={14} color="rgba(255,255,255,0.8)" />
                                <Text style={styles.dateText}>
                                    試験日: {new Date(plan.examDate).toLocaleDateString()}
                                </Text>
                            </View>
                        </View>
                        <ProgressRing
                            progress={summary.progressPercentage}
                            size={60}
                            strokeWidth={6}
                            color="#FFFFFF"
                            backgroundColor="rgba(255,255,255,0.2)"
                            showPercentage={true}
                        />
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{summary.totalTasks}</Text>
                            <Text style={styles.statLabel}>全タスク</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{summary.completedTasks}</Text>
                            <Text style={styles.statLabel}>完了</Text>
                        </View>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{Math.round(summary.totalMinutes / 60 * 10) / 10}</Text>
                            <Text style={styles.statLabel}>時間 (h)</Text>
                        </View>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <ScrollView style={{ flex: 1 }}>
                {plan.subjects.map(subject => {
                    const isExpanded = expandedSubjects.has(subject.id);
                    const completedCount = subject.tasks.filter(t => t.status === 'completed').length;

                    return (
                        <View key={subject.id} style={styles.subjectSection}>
                            <View style={styles.subjectHeader}>
                                <Pressable
                                    style={styles.subjectHeaderMain}
                                    onPress={() => toggleSubject(subject.id)}
                                >
                                    <View style={[styles.subjectColor, { backgroundColor: subject.color }]} />
                                    <View style={styles.subjectInfo}>
                                        <Text style={styles.subjectName}>{subject.name}</Text>
                                        <Text style={styles.subjectProgress}>
                                            {completedCount}/{subject.tasks.length} 完了
                                        </Text>
                                    </View>
                                </Pressable>

                                <Pressable
                                    style={styles.deleteSubjectButton}
                                    onPress={() => handleDeleteSubject(subject.id)}
                                    hitSlop={10}
                                >
                                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                                </Pressable>

                                <Pressable
                                    onPress={() => toggleSubject(subject.id)}
                                    hitSlop={10}
                                    style={{ padding: 4 }}
                                >
                                    <Ionicons
                                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                        size={20}
                                        color="#6B7280"
                                    />
                                </Pressable>
                            </View>

                            {isExpanded && (
                                <View style={styles.taskList}>
                                    {subject.tasks.map(task => (
                                        <TaskItem
                                            key={task.id}
                                            task={task}
                                            subjectColor={subject.color}
                                            onToggle={() => handleToggleTask(subject.id, task)}
                                            onPress={() => handleDeleteTask(subject.id, task.id)}
                                            onEdit={() => startEditingTask(subject.id, task)}
                                        />
                                    ))}

                                    {/* Add Task Form */}
                                    {addingTaskToSubject === subject.id ? (
                                        <View style={styles.addTaskForm}>
                                            <TextInput
                                                style={styles.taskInput}
                                                placeholder="タスク名"
                                                placeholderTextColor="#9CA3AF"
                                                value={newTaskName}
                                                onChangeText={setNewTaskName}
                                                autoFocus
                                            />
                                            <TextInput
                                                style={styles.minutesInput}
                                                placeholder="分"
                                                placeholderTextColor="#9CA3AF"
                                                value={newTaskMinutes}
                                                onChangeText={setNewTaskMinutes}
                                                keyboardType="number-pad"
                                            />
                                            <Pressable
                                                style={styles.addTaskConfirm}
                                                onPress={() => handleAddTask(subject.id)}
                                            >
                                                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                                            </Pressable>
                                            <Pressable onPress={() => {
                                                setAddingTaskToSubject(null);
                                                setNewTaskName('');
                                            }}>
                                                <Ionicons name="close" size={24} color="#9CA3AF" />
                                            </Pressable>
                                        </View>
                                    ) : (
                                        <Pressable
                                            style={styles.addTaskLink}
                                            onPress={() => setAddingTaskToSubject(subject.id)}
                                        >
                                            <Ionicons name="add" size={18} color="#4F46E5" />
                                            <Text style={styles.addTaskLinkText}>タスクを追加</Text>
                                        </Pressable>
                                    )}
                                </View>
                            )}
                        </View>
                    );
                })}

                {/* Add Subject Form */}
                {showSubjectForm ? (
                    <View style={styles.addSubjectForm}>
                        <Text style={styles.addSubjectTitle}>科目を追加</Text>
                        <TextInput
                            style={styles.subjectInput}
                            placeholder="科目名"
                            placeholderTextColor="#9CA3AF"
                            value={newSubjectName}
                            onChangeText={setNewSubjectName}
                            autoFocus
                        />
                        <Text style={styles.colorLabel}>カラー</Text>
                        <View style={styles.colorPicker}>
                            {COLORS.map(color => (
                                <Pressable
                                    key={color}
                                    style={[
                                        styles.colorOption,
                                        { backgroundColor: color },
                                        newSubjectColor === color && styles.colorOptionSelected
                                    ]}
                                    onPress={() => setNewSubjectColor(color)}
                                >
                                    {newSubjectColor === color && (
                                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                                    )}
                                </Pressable>
                            ))}
                        </View>
                        <View style={styles.subjectFormActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={() => {
                                    setShowSubjectForm(false);
                                    setNewSubjectName('');
                                }}
                            >
                                <Text style={styles.cancelButtonText}>キャンセル</Text>
                            </Pressable>
                            <Pressable
                                style={styles.confirmButton}
                                onPress={handleAddSubject}
                            >
                                <Text style={styles.confirmButtonText}>追加</Text>
                            </Pressable>
                        </View>
                    </View>
                ) : (
                    <Pressable
                        style={styles.addSubjectButton}
                        onPress={() => setShowSubjectForm(true)}
                    >
                        <Ionicons name="add-circle" size={24} color="#4F46E5" />
                        <Text style={styles.addSubjectButtonText}>科目を追加</Text>
                    </Pressable>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Task Edit Modal */}
            <Modal
                visible={!!editingTask}
                transparent
                animationType="fade"
                onRequestClose={() => setEditingTask(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>タスクを編集</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>タスク名</Text>
                            <TextInput
                                style={styles.input}
                                value={editTaskName}
                                onChangeText={setEditTaskName}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>見積もり時間 (分)</Text>
                            <TextInput
                                style={styles.input}
                                value={editTaskMinutes}
                                onChangeText={setEditTaskMinutes}
                                keyboardType="number-pad"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>実施予定</Text>
                            <View style={styles.dateButtons}>
                                <Pressable
                                    style={[styles.dateButton, !editTaskDate && styles.dateButtonActive]}
                                    onPress={() => setEditTaskDate(null)}
                                >
                                    <Text style={[styles.dateButtonText, !editTaskDate && styles.dateButtonTextActive]}>未定</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, editTaskDate?.getDate() === new Date().getDate() && styles.dateButtonActive]}
                                    onPress={() => setRelativeDate('scheduled', 0)}
                                >
                                    <Text style={[styles.dateButtonText, editTaskDate?.getDate() === new Date().getDate() && styles.dateButtonTextActive]}>今日</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, editTaskDate?.getDate() === new Date().getDate() + 1 && styles.dateButtonActive]}
                                    onPress={() => setRelativeDate('scheduled', 1)}
                                >
                                    <Text style={[styles.dateButtonText, editTaskDate?.getDate() === new Date().getDate() + 1 && styles.dateButtonTextActive]}>明日</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, styles.dateButtonOutline]}
                                    onPress={() => {
                                        setDatePickerTarget('scheduled');
                                        setShowDatePicker(true);
                                    }}
                                >
                                    <Ionicons name="calendar-outline" size={16} color="#6B7280" />
                                    <Text style={styles.dateButtonText}>指定</Text>
                                </Pressable>
                            </View>
                            {editTaskDate && (
                                <Text style={styles.selectedDateText}>
                                    {editTaskDate.toLocaleDateString()}
                                </Text>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>次回復習日</Text>
                            <View style={styles.dateButtons}>
                                <Pressable
                                    style={[styles.dateButton, !editNextReviewDate && styles.dateButtonActive]}
                                    onPress={() => setEditNextReviewDate(null)}
                                >
                                    <Text style={[styles.dateButtonText, !editNextReviewDate && styles.dateButtonTextActive]}>未定</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, editNextReviewDate?.getDate() === new Date().getDate() + 1 && styles.dateButtonActive]}
                                    onPress={() => setRelativeDate('review', 1)}
                                >
                                    <Text style={[styles.dateButtonText, editNextReviewDate?.getDate() === new Date().getDate() + 1 && styles.dateButtonTextActive]}>明日</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, editNextReviewDate?.getDate() === new Date().getDate() + 7 && styles.dateButtonActive]}
                                    onPress={() => setRelativeDate('review', 7)}
                                >
                                    <Text style={[styles.dateButtonText, editNextReviewDate?.getDate() === new Date().getDate() + 7 && styles.dateButtonTextActive]}>1週間後</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.dateButton, styles.dateButtonOutline]}
                                    onPress={() => {
                                        setDatePickerTarget('review');
                                        setShowDatePicker(true);
                                    }}
                                >
                                    <Ionicons name="calendar-outline" size={16} color="#6B7280" />
                                    <Text style={styles.dateButtonText}>指定</Text>
                                </Pressable>
                            </View>
                            {editNextReviewDate && (
                                <Text style={styles.selectedDateText}>
                                    {editNextReviewDate.toLocaleDateString()}
                                </Text>
                            )}
                        </View>

                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={() => setEditingTask(null)}
                            >
                                <Text style={styles.cancelButtonText}>キャンセル</Text>
                            </Pressable>
                            <Pressable
                                style={styles.confirmButton}
                                onPress={saveTaskEdit}
                            >
                                <Text style={styles.confirmButtonText}>保存</Text>
                            </Pressable>
                        </View>

                        {showDatePicker && (
                            <DateTimePicker
                                value={
                                    (datePickerTarget === 'scheduled' ? editTaskDate : editNextReviewDate) || new Date()
                                }
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={onDateChange}
                                minimumDate={new Date()}
                            />
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        paddingBottom: 20,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    backButton: {
        padding: 4,
    },
    deleteButton: {
        padding: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 8,
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    headerInfo: {
        flex: 1,
        marginRight: 20,
    },
    planName: {
        fontSize: 24,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 8,
    },
    planDescription: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.9)',
        marginBottom: 12,
    },
    dateInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 6,
    },
    dateText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '500',
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: 'rgba(255,255,255,0.1)',
        marginHorizontal: 20,
        padding: 16,
        borderRadius: 16,
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
    },
    subjectSection: {
        backgroundColor: '#FFFFFF',
        marginTop: 16,
        marginHorizontal: 20,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    subjectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#FFFFFF',
    },
    subjectHeaderMain: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    subjectColor: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    subjectInfo: {
        flex: 1,
    },
    subjectName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 2,
    },
    subjectProgress: {
        fontSize: 12,
        color: '#6B7280',
    },
    taskList: {
        paddingHorizontal: 12,
        paddingBottom: 12,
    },
    addTaskForm: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        marginTop: 8,
    },
    taskInput: {
        flex: 1,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 10,
        fontSize: 14,
        color: '#1F2937',
    },
    minutesInput: {
        width: 50,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 10,
        fontSize: 14,
        textAlign: 'center',
        color: '#1F2937',
    },
    addTaskConfirm: {
        backgroundColor: '#10B981',
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addTaskLink: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: 6,
        marginTop: 8,
    },
    addTaskLinkText: {
        fontSize: 14,
        color: '#4F46E5',
        fontWeight: '500',
    },
    deleteSubjectButton: {
        padding: 12,
        marginRight: 4,
        zIndex: 10,
    },
    addSubjectButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginTop: 16,
        marginHorizontal: 20,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    addSubjectButtonText: {
        fontSize: 16,
        color: '#4F46E5',
        fontWeight: '600',
    },
    addSubjectForm: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginTop: 16,
        marginHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    addSubjectTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 12,
    },
    subjectInput: {
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: '#1F2937',
    },
    colorLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6B7280',
        marginTop: 16,
        marginBottom: 8,
    },
    colorPicker: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    colorOption: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    colorOptionSelected: {
        borderWidth: 3,
        borderColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    subjectFormActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        marginTop: 16,
    },
    cancelButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    cancelButtonText: {
        color: '#6B7280',
        fontWeight: '500',
    },
    confirmButton: {
        backgroundColor: '#4F46E5',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
    confirmButtonText: {
        color: '#FFFFFF',
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 20,
        textAlign: 'center',
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6B7280',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 10,
        fontSize: 14,
        color: '#1F2937',
    },
    dateButtons: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    dateButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
        minWidth: 60,
        alignItems: 'center',
        flexDirection: 'row',
        gap: 4,
        justifyContent: 'center',
    },
    dateButtonOutline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    dateButtonActive: {
        backgroundColor: '#EEF2FF',
        borderColor: '#4F46E5',
        borderWidth: 1,
    },
    dateButtonText: {
        fontSize: 13,
        color: '#6B7280',
    },
    dateButtonTextActive: {
        color: '#4F46E5',
        fontWeight: '500',
    },
    selectedDateText: {
        marginTop: 8,
        fontSize: 13,
        color: '#4F46E5',
        fontWeight: '500',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        marginTop: 8,
    },
});
