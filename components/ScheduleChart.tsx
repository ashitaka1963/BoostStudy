import { Task } from '@/types';
import React, { useMemo } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

interface ScheduleChartProps {
    tasks: Task[];
}

export function ScheduleChart({ tasks }: ScheduleChartProps) {
    const [width, setWidth] = React.useState(0);

    const onLayout = (event: LayoutChangeEvent) => {
        setWidth(event.nativeEvent.layout.width);
    };

    const chartData = useMemo(() => {
        const days = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < 7; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);
            days.push({
                date: d,
                label: i === 0 ? '今日' : `${d.getMonth() + 1}/${d.getDate()}`,
                scheduled: 0,
                review: 0,
            });
        }

        tasks.forEach(task => {
            if (task.scheduledDate) {
                const d = new Date(task.scheduledDate);
                d.setHours(0, 0, 0, 0);
                const day = days.find(day => day.date.getTime() === d.getTime());
                if (day) day.scheduled++;
            }
            if (task.nextReviewDate) {
                const d = new Date(task.nextReviewDate);
                d.setHours(0, 0, 0, 0);
                const day = days.find(day => day.date.getTime() === d.getTime());
                if (day) day.review++;
            }
        });

        return days;
    }, [tasks]);

    const maxCount = useMemo(() => {
        const max = Math.max(...chartData.map(d => d.scheduled + d.review), 5); // 最小でも5を目盛りとする
        return Math.ceil(max / 5) * 5; // 5の倍数に切り上げ
    }, [chartData]);

    const CHART_HEIGHT = 160;
    const BAR_WIDTH = 20;
    const SPACING = (width - (BAR_WIDTH * 7)) / 8;

    if (width === 0) {
        return <View style={styles.container} onLayout={onLayout} />;
    }

    return (
        <View style={styles.container} onLayout={onLayout}>
            <Text style={styles.title}>週間スケジュール概要</Text>
            <View style={styles.chartWrapper}>
                <Svg height={CHART_HEIGHT} width={width}>
                    {/* Grid Lines */}
                    {[0, 0.5, 1].map((ratio) => {
                        const y = 20 + (CHART_HEIGHT - 40) * (1 - ratio);
                        const value = Math.round(maxCount * ratio);
                        return (
                            <G key={ratio}>
                                <Line
                                    x1="0"
                                    y1={y}
                                    x2={width}
                                    y2={y}
                                    stroke="#E5E7EB"
                                    strokeWidth="1"
                                    strokeDasharray="4 4"
                                />
                                <SvgText
                                    x="0"
                                    y={y - 4}
                                    fontSize="10"
                                    fill="#9CA3AF"
                                >
                                    {value}
                                </SvgText>
                            </G>
                        );
                    })}

                    {/* Bars */}
                    {chartData.map((day, index) => {
                        const x = SPACING + index * (BAR_WIDTH + SPACING);
                        const bottomY = CHART_HEIGHT - 20;
                        const scale = (CHART_HEIGHT - 40) / maxCount;

                        const scheduledHeight = day.scheduled * scale;
                        const reviewHeight = day.review * scale;

                        return (
                            <G key={index}>
                                {/* Scheduled Bar */}
                                {day.scheduled > 0 && (
                                    <Rect
                                        x={x}
                                        y={bottomY - scheduledHeight}
                                        width={BAR_WIDTH}
                                        height={scheduledHeight}
                                        fill="#4F46E5"
                                        rx={2}
                                    />
                                )}
                                {/* Review Bar (Stacked on top) */}
                                {day.review > 0 && (
                                    <Rect
                                        x={x}
                                        y={bottomY - scheduledHeight - reviewHeight}
                                        width={BAR_WIDTH}
                                        height={reviewHeight}
                                        fill="#F59E0B"
                                        rx={2}
                                    />
                                )}
                                {/* Date Label */}
                                <SvgText
                                    x={x + BAR_WIDTH / 2}
                                    y={CHART_HEIGHT}
                                    fontSize="10"
                                    fill="#6B7280"
                                    textAnchor="middle"
                                >
                                    {day.label}
                                </SvgText>
                            </G>
                        );
                    })}
                </Svg>
            </View>
            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#4F46E5' }]} />
                    <Text style={styles.legendText}>新規学習</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#F59E0B' }]} />
                    <Text style={styles.legendText}>復習</Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginTop: 20,
        marginHorizontal: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 16,
    },
    chartWrapper: {
        height: 160,
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 16,
        marginTop: 12,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    legendColor: {
        width: 12,
        height: 12,
        borderRadius: 3,
    },
    legendText: {
        fontSize: 12,
        color: '#6B7280',
    },
});
