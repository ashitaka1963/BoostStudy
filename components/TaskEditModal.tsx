import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';

import { useTheme } from '@/contexts/ThemeContext';
import { Task } from '@/types';

interface TaskEditModalProps {
    visible: boolean;
    task: Task | null;
    onClose: () => void;
    onSave: (updates: Partial<Task>) => void;
    onDelete?: () => void;
}

export function TaskEditModal({
    visible,
    task,
    onClose,
    onSave,
    onDelete,
}: TaskEditModalProps) {
    const { colors } = useTheme();
    const [name, setName] = useState('');
    const [estimatedMinutes, setEstimatedMinutes] = useState('30');
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);

    React.useEffect(() => {
        if (task) {
            setName(task.name);
            setEstimatedMinutes(task.estimatedMinutes?.toString() || '30');
            setDueDate(task.dueDate ? new Date(task.dueDate) : null);
        }
    }, [task]);

    const handleSave = () => {
        onSave({
            name: name.trim(),
            estimatedMinutes: parseInt(estimatedMinutes) || 30,
            dueDate: dueDate?.toISOString(),
        });
        onClose();
    };

    const handleDateChange = (_event: any, selectedDate?: Date) => {
        setShowDatePicker(Platform.OS === 'ios');
        if (selectedDate) {
            setDueDate(selectedDate);
        }
    };

    const clearDate = () => {
        setDueDate(null);
    };

    const formatDate = (date: Date) => {
        return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    };

    const styles = createStyles(colors);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>タスクを編集</Text>
                        <Pressable onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.textSecondary} />
                        </Pressable>
                    </View>

                    <View style={styles.content}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>タスク名</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="タスク名を入力"
                                placeholderTextColor={colors.textTertiary}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>推定時間（分）</Text>
                            <TextInput
                                style={styles.input}
                                value={estimatedMinutes}
                                onChangeText={setEstimatedMinutes}
                                placeholder="30"
                                placeholderTextColor={colors.textTertiary}
                                keyboardType="number-pad"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>期日</Text>
                            <View style={styles.dateRow}>
                                <Pressable
                                    style={styles.dateButton}
                                    onPress={() => setShowDatePicker(true)}
                                >
                                    <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                                    <Text style={styles.dateText}>
                                        {dueDate ? formatDate(dueDate) : '期日を設定'}
                                    </Text>
                                </Pressable>
                                {dueDate && (
                                    <Pressable onPress={clearDate} style={styles.clearButton}>
                                        <Ionicons name="close-circle" size={22} color={colors.textTertiary} />
                                    </Pressable>
                                )}
                            </View>
                        </View>

                        {showDatePicker && (
                            <DateTimePicker
                                value={dueDate || new Date()}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={handleDateChange}
                                minimumDate={new Date()}
                            />
                        )}
                    </View>

                    <View style={styles.actions}>
                        {onDelete && (
                            <Pressable style={styles.deleteButton} onPress={onDelete}>
                                <Ionicons name="trash-outline" size={20} color={colors.error} />
                                <Text style={styles.deleteText}>削除</Text>
                            </Pressable>
                        )}
                        <View style={styles.rightActions}>
                            <Pressable style={styles.cancelButton} onPress={onClose}>
                                <Text style={styles.cancelText}>キャンセル</Text>
                            </Pressable>
                            <Pressable style={styles.saveButton} onPress={handleSave}>
                                <Text style={styles.saveText}>保存</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const createStyles = (colors: any) => StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        backgroundColor: colors.surface,
        borderRadius: 20,
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    closeButton: {
        padding: 4,
    },
    content: {
        padding: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textSecondary,
        marginBottom: 8,
    },
    input: {
        backgroundColor: colors.surfaceSecondary,
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: colors.text,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surfaceSecondary,
        borderRadius: 12,
        padding: 14,
        gap: 10,
    },
    dateText: {
        fontSize: 16,
        color: colors.text,
    },
    clearButton: {
        marginLeft: 8,
        padding: 4,
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 10,
    },
    deleteText: {
        fontSize: 14,
        color: colors.error,
        fontWeight: '500',
    },
    rightActions: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    cancelText: {
        fontSize: 14,
        color: colors.textSecondary,
        fontWeight: '500',
    },
    saveButton: {
        backgroundColor: colors.primary,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 10,
    },
    saveText: {
        fontSize: 14,
        color: '#FFFFFF',
        fontWeight: '600',
    },
});
