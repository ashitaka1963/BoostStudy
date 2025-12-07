import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';

interface CardProps {
    title: string;
    subtitle?: string;
    color?: string;
    icon?: keyof typeof Ionicons.glyphMap;
    progress?: number;
    onPress?: () => void;
    children?: React.ReactNode;
    index?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Card({
    title,
    subtitle,
    color = '#6366F1',
    icon,
    progress,
    onPress,
    children,
    index = 0
}: CardProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.97, { damping: 15 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15 });
    };

    return (
        <Animated.View entering={FadeInDown.delay(index * 100).duration(400).springify()}>
            <AnimatedPressable
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                style={[styles.card, animatedStyle]}
            >
                <View style={styles.cardContent}>
                    {icon && (
                        <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
                            <Ionicons name={icon} size={24} color={color} />
                        </View>
                    )}
                    <View style={styles.textContainer}>
                        <Text style={styles.title}>{title}</Text>
                        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                    </View>
                    {progress !== undefined && (
                        <View style={styles.progressContainer}>
                            <Text style={[styles.progressText, { color }]}>{progress}%</Text>
                        </View>
                    )}
                </View>
                {children}
                {progress !== undefined && (
                    <View style={styles.progressBarContainer}>
                        <Animated.View
                            style={[
                                styles.progressBar,
                                { width: `${progress}%`, backgroundColor: color }
                            ]}
                        />
                    </View>
                )}
            </AnimatedPressable>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginTop: 2,
    },
    progressContainer: {
        marginLeft: 12,
    },
    progressText: {
        fontSize: 18,
        fontWeight: '700',
    },
    progressBarContainer: {
        height: 4,
        backgroundColor: '#E5E7EB',
        borderRadius: 2,
        marginTop: 12,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        borderRadius: 2,
    },
});
