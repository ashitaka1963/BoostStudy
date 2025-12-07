import React, { useEffect } from 'react';
import { ViewProps } from 'react-native';
import Animated, {
    FadeIn,
    FadeInDown,
    FadeInUp,
    SlideInRight,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
    ZoomIn
} from 'react-native-reanimated';

// Animated container that fades in and slides up
interface AnimatedCardProps extends ViewProps {
    delay?: number;
    children: React.ReactNode;
}

export function AnimatedCard({ delay = 0, children, style, ...props }: AnimatedCardProps) {
    return (
        <Animated.View
            entering={FadeInDown.delay(delay).duration(400).springify()}
            style={style}
            {...props}
        >
            {children}
        </Animated.View>
    );
}

// Animated list item with staggered animation
interface AnimatedListItemProps extends ViewProps {
    index: number;
    children: React.ReactNode;
}

export function AnimatedListItem({ index, children, style, ...props }: AnimatedListItemProps) {
    return (
        <Animated.View
            entering={FadeInDown.delay(index * 50).duration(300)}
            style={style}
            {...props}
        >
            {children}
        </Animated.View>
    );
}

// Scale animation on press
interface ScalePressableProps {
    children: React.ReactNode;
    onPress?: () => void;
    style?: any;
}

export function ScalePressable({ children, onPress, style }: ScalePressableProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.95, { damping: 15 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 15 });
    };

    return (
        <Animated.View style={[animatedStyle, style]}>
            <Animated.View
                onTouchStart={handlePressIn}
                onTouchEnd={() => {
                    handlePressOut();
                    onPress?.();
                }}
                onTouchCancel={handlePressOut}
            >
                {children}
            </Animated.View>
        </Animated.View>
    );
}

// Progress ring animation
interface AnimatedProgressProps {
    progress: number;
    duration?: number;
}

export function useAnimatedProgress({ progress, duration = 800 }: AnimatedProgressProps) {
    const animatedProgress = useSharedValue(0);

    useEffect(() => {
        animatedProgress.value = withTiming(progress, { duration });
    }, [progress]);

    return animatedProgress;
}

// Fade in animation for screens
export function AnimatedScreen({ children, style, ...props }: ViewProps & { children: React.ReactNode }) {
    return (
        <Animated.View
            entering={FadeIn.duration(300)}
            style={[{ flex: 1 }, style]}
            {...props}
        >
            {children}
        </Animated.View>
    );
}

// Stagger children animation
export function AnimatedStagger({
    children,
    staggerDelay = 100,
    style,
    ...props
}: ViewProps & { children: React.ReactNode; staggerDelay?: number }) {
    return (
        <Animated.View style={style} {...props}>
            {React.Children.map(children, (child, index) => (
                <Animated.View
                    key={index}
                    entering={FadeInUp.delay(index * staggerDelay).duration(400)}
                >
                    {child}
                </Animated.View>
            ))}
        </Animated.View>
    );
}

// Zoom in animation for buttons/icons
export function AnimatedZoom({ children, delay = 0, style, ...props }: AnimatedCardProps) {
    return (
        <Animated.View
            entering={ZoomIn.delay(delay).duration(300)}
            style={style}
            {...props}
        >
            {children}
        </Animated.View>
    );
}

// Slide in from right animation
export function AnimatedSlideIn({ children, delay = 0, style, ...props }: AnimatedCardProps) {
    return (
        <Animated.View
            entering={SlideInRight.delay(delay).duration(300)}
            style={style}
            {...props}
        >
            {children}
        </Animated.View>
    );
}
