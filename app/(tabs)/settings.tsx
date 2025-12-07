import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/contexts/ThemeContext';

interface SettingItemProps {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    showArrow?: boolean;
    rightElement?: React.ReactNode;
    colors: any;
}

function SettingItem({ icon, title, subtitle, onPress, showArrow = true, rightElement, colors }: SettingItemProps) {
    return (
        <Pressable
            style={({ pressed }) => [
                styles.settingItem,
                { borderBottomColor: colors.borderLight },
                pressed && { backgroundColor: colors.surfaceSecondary },
            ]}
            onPress={onPress}
        >
            <View style={[styles.settingIcon, { backgroundColor: colors.primaryLight + '20' }]}>
                <Ionicons name={icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>{title}</Text>
                {subtitle && <Text style={[styles.settingSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>}
            </View>
            {rightElement}
            {showArrow && !rightElement && (
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            )}
        </Pressable>
    );
}

export default function Settings() {
    const { colors, isDark, theme, setTheme } = useTheme();
    const [notifications, setNotifications] = React.useState(true);

    const handleClearData = async () => {
        Alert.alert(
            'データを削除',
            'すべてのデータを削除しますか？この操作は取り消せません。',
            [
                { text: 'キャンセル', style: 'cancel' },
                {
                    text: '削除',
                    style: 'destructive',
                    onPress: async () => {
                        await AsyncStorage.clear();
                        Alert.alert('完了', 'すべてのデータが削除されました。');
                    },
                },
            ]
        );
    };

    const handleToggleDarkMode = () => {
        if (isDark) {
            setTheme('light');
        } else {
            setTheme('dark');
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={colors.statusBar} />

            {/* Header */}
            <LinearGradient
                colors={colors.gradientSettings}
                style={styles.header}
            >
                <SafeAreaView edges={['top']}>
                    <View style={styles.headerContent}>
                        <Text style={styles.headerTitle}>設定</Text>
                    </View>
                </SafeAreaView>
            </LinearGradient>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* General Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>一般</Text>
                    <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
                        <SettingItem
                            icon="notifications-outline"
                            title="通知"
                            subtitle="リマインダーを受け取る"
                            showArrow={false}
                            colors={colors}
                            rightElement={
                                <Switch
                                    value={notifications}
                                    onValueChange={setNotifications}
                                    trackColor={{ false: colors.border, true: colors.primaryLight }}
                                    thumbColor={notifications ? colors.primary : colors.textTertiary}
                                />
                            }
                        />
                        <SettingItem
                            icon="moon-outline"
                            title="ダークモード"
                            subtitle={isDark ? 'オン' : 'オフ'}
                            showArrow={false}
                            colors={colors}
                            rightElement={
                                <Switch
                                    value={isDark}
                                    onValueChange={handleToggleDarkMode}
                                    trackColor={{ false: colors.border, true: colors.primaryLight }}
                                    thumbColor={isDark ? colors.primary : colors.textTertiary}
                                />
                            }
                        />
                    </View>
                </View>

                {/* Data Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>データ</Text>
                    <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
                        <SettingItem
                            icon="trash-outline"
                            title="データを削除"
                            subtitle="すべてのデータを削除"
                            onPress={handleClearData}
                            colors={colors}
                        />
                    </View>
                </View>

                {/* About Section */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>このアプリについて</Text>
                    <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
                        <SettingItem
                            icon="information-circle-outline"
                            title="バージョン"
                            subtitle="1.0.0"
                            showArrow={false}
                            colors={colors}
                        />
                    </View>
                </View>

                {/* App info */}
                <View style={styles.appInfo}>
                    <Text style={[styles.appName, { color: colors.text }]}>📚 BoostStudy</Text>
                    <Text style={[styles.appTagline, { color: colors.textSecondary }]}>効率的な学習をサポート</Text>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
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
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    section: {
        marginTop: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
        marginLeft: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    sectionContent: {
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    settingContent: {
        flex: 1,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    settingSubtitle: {
        fontSize: 13,
        marginTop: 2,
    },
    appInfo: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    appName: {
        fontSize: 20,
        fontWeight: '700',
    },
    appTagline: {
        fontSize: 14,
        marginTop: 4,
    },
});

