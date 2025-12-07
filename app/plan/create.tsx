import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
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

import { confirmAction } from '@/lib/confirm';
import { createStudyPlan, generateId } from '@/lib/storage';
import { Subject, Task } from '@/types';

const COLORS = [
    '#4F46E5', '#7C3AED', '#EC4899', '#EF4444',
    '#F59E0B', '#10B981', '#06B6D4', '#3B82F6'
];

export default function CreatePlan() {
    const router = useRouter();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [targetDays, setTargetDays] = useState('60');
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [showSubjectForm, setShowSubjectForm] = useState(false);
    const [newSubjectName, setNewSubjectName] = useState('');
    const [newSubjectColor, setNewSubjectColor] = useState(COLORS[0]);
    const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
    const [newTaskName, setNewTaskName] = useState('');
    const [newTaskMinutes, setNewTaskMinutes] = useState('30');
    const [isSaving, setIsSaving] = useState(false);

    const handleAddSubject = () => {
        if (!newSubjectName.trim()) {
            Alert.alert('エラー', '科目名を入力してください');
            return;
        }

        const newSubject: Subject = {
            id: generateId(),
            name: newSubjectName.trim(),
            color: newSubjectColor,
            priority: subjects.length + 1,
            tasks: [],
        };

        setSubjects([...subjects, newSubject]);
        setNewSubjectName('');
        setNewSubjectColor(COLORS[(subjects.length + 1) % COLORS.length]);
        setShowSubjectForm(false);
    };

    const handleAddTask = (subjectId: string) => {
        if (!newTaskName.trim()) {
            Alert.alert('エラー', 'タスク名を入力してください');
            return;
        }

        const newTask: Task = {
            id: generateId(),
            name: newTaskName.trim(),
            status: 'not_started',
            estimatedMinutes: parseInt(newTaskMinutes) || 30,
        };

        setSubjects(subjects.map(s =>
            s.id === subjectId
                ? { ...s, tasks: [...s.tasks, newTask] }
                : s
        ));
        setNewTaskName('');
        setNewTaskMinutes('30');
        setEditingSubjectId(null);
    };

    const handleDeleteSubject = (subjectId: string) => {
        confirmAction(
            '科目を削除',
            'この科目とすべてのタスクを削除しますか？',
            () => setSubjects(subjects.filter(s => s.id !== subjectId))
        );
    };

    const handleDeleteTask = (subjectId: string, taskId: string) => {
        setSubjects(subjects.map(s =>
            s.id === subjectId
                ? { ...s, tasks: s.tasks.filter(t => t.id !== taskId) }
                : s
        ));
    };

    const handleSave = async () => {
        if (isSaving) return;

        if (!name.trim()) {
            Alert.alert('エラー', '計画名を入力してください');
            return;
        }

        if (subjects.length === 0) {
            Alert.alert('エラー', '少なくとも1つの科目を追加してください');
            return;
        }

        setIsSaving(true);
        try {
            const today = new Date();
            const targetDate = new Date(today);
            targetDate.setDate(targetDate.getDate() + (parseInt(targetDays) || 60));

            await createStudyPlan({
                name: name.trim(),
                description: description.trim() || undefined,
                startDate: today.toISOString(),
                targetDate: targetDate.toISOString(),
                subjects,
            });

            // Navigate back immediately without alert
            router.back();
        } catch (error) {
            console.error('Error creating plan:', error);
            Alert.alert('エラー', '計画の作成に失敗しました');
            setIsSaving(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Header */}
            <LinearGradient
                colors={['#4F46E5', '#6366F1', '#818CF8']}
                style={styles.header}
            >
                <SafeAreaView edges={['top']}>
                    <View style={styles.headerContent}>
                        <Pressable onPress={() => router.back()} style={styles.backButton}>
                            <Ionicons name="close" size={24} color="#FFFFFF" />
                        </Pressable>
                        <Text style={styles.headerTitle}>新しい計画</Text>
                        <Pressable
                            onPress={handleSave}
                            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                            disabled={isSaving}
                        >
                            <Text style={styles.saveButtonText}>
                                {isSaving ? '保存中...' : '保存'}
                            </Text>
                        </Pressable>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <KeyboardAvoidingView
                style={styles.content}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView showsVerticalScrollIndicator={false}>
                    {/* Basic Info */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>基本情報</Text>
                        <View style={styles.card}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>計画名 *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="例：FP3級 合格計画"
                                    placeholderTextColor="#9CA3AF"
                                    value={name}
                                    onChangeText={setName}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>説明</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="この計画についての説明（任意）"
                                    placeholderTextColor="#9CA3AF"
                                    value={description}
                                    onChangeText={setDescription}
                                    multiline
                                    numberOfLines={3}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>目標日数</Text>
                                <View style={styles.daysInput}>
                                    <TextInput
                                        style={[styles.input, styles.daysInputField]}
                                        placeholder="60"
                                        placeholderTextColor="#9CA3AF"
                                        value={targetDays}
                                        onChangeText={setTargetDays}
                                        keyboardType="number-pad"
                                    />
                                    <Text style={styles.daysLabel}>日後</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Subjects */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>科目</Text>
                            <Pressable
                                style={styles.addButton}
                                onPress={() => setShowSubjectForm(true)}
                            >
                                <Ionicons name="add" size={20} color="#FFFFFF" />
                            </Pressable>
                        </View>

                        {/* Subject Form */}
                        {showSubjectForm && (
                            <View style={styles.formCard}>
                                <Text style={styles.formTitle}>科目を追加</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="科目名"
                                    placeholderTextColor="#9CA3AF"
                                    value={newSubjectName}
                                    onChangeText={setNewSubjectName}
                                    autoFocus
                                />

                                <Text style={[styles.label, { marginTop: 12 }]}>カラー</Text>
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

                                <View style={styles.formActions}>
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
                        )}

                        {/* Subject List */}
                        {subjects.map(subject => (
                            <View key={subject.id} style={styles.subjectCard}>
                                <View style={styles.subjectHeader}>
                                    <View style={[styles.subjectColor, { backgroundColor: subject.color }]} />
                                    <Text style={styles.subjectName}>{subject.name}</Text>
                                    <Text style={styles.taskCount}>{subject.tasks.length}タスク</Text>
                                    <Pressable
                                        style={styles.deleteSubjectButton}
                                        onPress={() => handleDeleteSubject(subject.id)}
                                        hitSlop={10}
                                    >
                                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                                    </Pressable>
                                </View>

                                {/* Tasks */}

                                {/* Add Task Form */}
                                {editingSubjectId === subject.id ? (
                                    <View style={styles.addTaskForm}>
                                        <TextInput
                                            style={[styles.input, styles.taskInput]}
                                            placeholder="タスク名"
                                            placeholderTextColor="#9CA3AF"
                                            value={newTaskName}
                                            onChangeText={setNewTaskName}
                                            autoFocus
                                        />
                                        <TextInput
                                            style={[styles.input, styles.minutesInput]}
                                            placeholder="分"
                                            placeholderTextColor="#9CA3AF"
                                            value={newTaskMinutes}
                                            onChangeText={setNewTaskMinutes}
                                            keyboardType="number-pad"
                                        />
                                        <Pressable
                                            style={styles.addTaskButton}
                                            onPress={() => handleAddTask(subject.id)}
                                        >
                                            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                                        </Pressable>
                                        <Pressable onPress={() => setEditingSubjectId(null)}>
                                            <Ionicons name="close" size={24} color="#9CA3AF" />
                                        </Pressable>
                                    </View>
                                ) : (
                                    <Pressable
                                        style={styles.addTaskLink}
                                        onPress={() => setEditingSubjectId(subject.id)}
                                    >
                                        <Ionicons name="add" size={18} color="#4F46E5" />
                                        <Text style={styles.addTaskLinkText}>タスクを追加</Text>
                                    </Pressable>
                                )}
                            </View>
                        ))}

                        {subjects.length === 0 && !showSubjectForm && (
                            <View style={styles.emptyState}>
                                <Ionicons name="folder-outline" size={48} color="#D1D5DB" />
                                <Text style={styles.emptyText}>科目がありません</Text>
                                <Text style={styles.emptySubtext}>「+」ボタンで科目を追加してください</Text>
                            </View>
                        )}
                    </View>

                    <View style={{ height: 100 }} />
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        paddingBottom: 16,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    saveButton: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 14,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    section: {
        marginTop: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 12,
    },
    addButton: {
        backgroundColor: '#4F46E5',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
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
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: '#1F2937',
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    daysInput: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    daysInputField: {
        flex: 0,
        width: 80,
    },
    daysLabel: {
        fontSize: 16,
        color: '#6B7280',
        marginLeft: 12,
    },
    formCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    formTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 12,
    },
    colorPicker: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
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
    formActions: {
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
    subjectCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    subjectHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    subjectColor: {
        width: 4,
        height: 24,
        borderRadius: 2,
        marginRight: 12,
    },
    subjectName: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
    taskCount: {
        fontSize: 12,
        color: '#9CA3AF',
        marginRight: 12,
    },
    deleteSubjectButton: {
        padding: 12,
        marginRight: -8, // パディングが増えた分、右端のマージンを調整
    },
    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingLeft: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        gap: 10,
    },
    taskName: {
        flex: 1,
        fontSize: 15,
        color: '#374151',
    },
    taskTime: {
        fontSize: 13,
        color: '#9CA3AF',
    },
    addTaskForm: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    taskInput: {
        flex: 1,
        padding: 10,
    },
    minutesInput: {
        width: 60,
        padding: 10,
        textAlign: 'center',
    },
    addTaskButton: {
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
    },
    addTaskLinkText: {
        fontSize: 14,
        color: '#4F46E5',
        fontWeight: '500',
    },
    emptyState: {
        alignItems: 'center',
        padding: 40,
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#6B7280',
        marginTop: 12,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 4,
    },
});
