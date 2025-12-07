import { Task } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
} from 'react-native-reanimated';

interface TaskItemProps {
    task: Task;
    subjectColor?: string;
    subjectName?: string;
    onToggle?: () => void;
    onPress?: () => void; // Delete action
    onEdit?: () => void; // Edit action
    index?: number;
}

export function TaskItem({ 
    task, 
    subjectColor = '#6366F1', 
    subjectName, 
    onToggle, 
    onPress, 
    onEdit, 
    index = 0 
}: TaskItemProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const getStatusIcon = (): keyof typeof Ionicons.glyphMap => {
        switch (task.status) {
            case 'completed':
                return 'checkmark-circle';
            case 'in_progress':
                return 'ellipse';
            default:
                return 'ellipse-outline';
        }
    };

    const getStatusColor = (): string => {
        switch (task.status) {
            case 'completed':
                return '#10B981';
            case 'in_progress':
                return '#F59E0B';
            default:
                return '#9CA3AF';
        }
    };

    return (
        <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
            <Animated.View style={[styles.container, animatedStyle]}>
                <Pressable
                    onPress={onToggle}
                    style={styles.checkbox}
                    hitSlop={10}
                >
                    <Ionicons name={getStatusIcon()} size={24} color={getStatusColor()} />
                </Pressable>

                <Pressable style={styles.content} onPress={onEdit}>
                    <Text
                        style={[
                            styles.taskName,
                            task.status === 'completed' && styles.completedText,
                        ]}
                    >
                        {task.name}
                    </Text>
                    
                    <View style={styles.metaContainer}>
                        {task.scheduledDate && (
                            <View style={styles.metaItem}>
                                <Ionicons name="calendar-outline" size={12} color="#6B7280" />
                                <Text style={styles.metaText}>
                                    {new Date(task.scheduledDate).toLocaleDateString()}
                                </Text>
                            </View>
                        )}
                        {task.nextReviewDate && (
                            <View style={styles.metaItem}>
                                <Ionicons name="repeat-outline" size={12} color="#6B7280" />
                                <Text style={styles.metaText}>
                                    復習: {new Date(task.nextReviewDate).toLocaleDateString()}
                                </Text>
                            </View>
                        )}
                    </View>

                    {subjectName && (
                        <View style={styles.subjectContainer}>
                            <View style={[styles.subjectDot, { backgroundColor: subjectColor }]} />
                            <Text style={styles.subjectName}>{subjectName}</Text>
                        </View>
                    )}
                </Pressable>

                {task.estimatedMinutes && (
                    <View style={styles.timeContainer}>
                        <Ionicons name="time-outline" size={14} color="#9CA3AF" />
                        <Text style={styles.timeText}>{task.estimatedMinutes}分</Text>
                    </View>
                )}

                {onPress && (
                    <Pressable
                        onPress={onPress}
                        style={styles.deleteButton}
                        hitSlop={10}
                    >
                        <Ionicons name="close" size={20} color="#9CA3AF" />
                    </Pressable>
                )}
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 14,
        marginVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1,
    },
    checkbox: {
        marginRight: 12,
        padding: 4,
    },
    content: {
        flex: 1,
    },
    taskName: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1F2937',
    },
    completedText: {
        textDecorationLine: 'line-through',
        color: '#9CA3AF',
    },
    metaContainer: {
        flexDirection: 'row',
        marginTop: 4,
        gap: 8,
        flexWrap: 'wrap',
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#6B7280',
    },
    subjectContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    subjectDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    subjectName: {
        fontSize: 12,
        color: '#6B7280',
    },
    timeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 8,
    },
    timeText: {
        fontSize: 12,
        color: '#9CA3AF',
        marginLeft: 4,
    },
    deleteButton: {
        padding: 8,
        marginLeft: 4,
    },
});
