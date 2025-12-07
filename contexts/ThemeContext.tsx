// Theme Context for Dark Mode support
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

type Theme = 'light' | 'dark' | 'system';

type ColorScheme = {
    background: string;
    surface: string;
    surfaceSecondary: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    primary: string;
    primaryLight: string;
    primaryDark: string;
    success: string;
    warning: string;
    error: string;
    info: string;
    border: string;
    borderLight: string;
    statusBar: 'light-content' | 'dark-content';
    gradientPrimary: [string, string, string];
    gradientSuccess: [string, string, string];
    gradientSettings: [string, string, string];
};

interface ThemeContextType {
    theme: Theme;
    isDark: boolean;
    setTheme: (theme: Theme) => void;
    colors: ColorScheme;
}

export const lightColors = {
    // Backgrounds
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceSecondary: '#F3F4F6',

    // Text
    text: '#1F2937',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',

    // Primary
    primary: '#4F46E5',
    primaryLight: '#818CF8',
    primaryDark: '#4338CA',

    // Accent colors
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#06B6D4',

    // Borders
    border: '#E5E7EB',
    borderLight: '#F3F4F6',

    // Status bar
    statusBar: 'dark-content' as 'light-content' | 'dark-content',

    // Gradients
    gradientPrimary: ['#4F46E5', '#6366F1', '#818CF8'] as [string, string, string],
    gradientSuccess: ['#10B981', '#059669', '#047857'] as [string, string, string],
    gradientSettings: ['#6366F1', '#818CF8', '#A5B4FC'] as [string, string, string],
};

export const darkColors = {
    // Backgrounds
    background: '#0F172A',
    surface: '#1E293B',
    surfaceSecondary: '#334155',

    // Text
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    textTertiary: '#64748B',

    // Primary
    primary: '#818CF8',
    primaryLight: '#A5B4FC',
    primaryDark: '#6366F1',

    // Accent colors
    success: '#34D399',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#22D3EE',

    // Borders
    border: '#334155',
    borderLight: '#475569',

    // Status bar
    statusBar: 'light-content' as 'light-content' | 'dark-content',

    // Gradients
    gradientPrimary: ['#312E81', '#4338CA', '#4F46E5'] as [string, string, string],
    gradientSuccess: ['#064E3B', '#047857', '#059669'] as [string, string, string],
    gradientSettings: ['#3730A3', '#4338CA', '#4F46E5'] as [string, string, string],
};

const THEME_STORAGE_KEY = 'app_theme';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemColorScheme = useSystemColorScheme();
    const [theme, setThemeState] = useState<Theme>('system');
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
                setThemeState(savedTheme as Theme);
            }
        } catch (error) {
            console.error('Error loading theme:', error);
        }
        setIsLoaded(true);
    };

    const setTheme = async (newTheme: Theme) => {
        setThemeState(newTheme);
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
        } catch (error) {
            console.error('Error saving theme:', error);
        }
    };

    const isDark = theme === 'system'
        ? systemColorScheme === 'dark'
        : theme === 'dark';

    const colors = isDark ? darkColors : lightColors;

    if (!isLoaded) {
        return null;
    }

    return (
        <ThemeContext.Provider value={{ theme, isDark, setTheme, colors }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
