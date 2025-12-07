import { Alert, Platform } from 'react-native';

/**
 * Cross-platform confirmation dialog
 * Uses window.confirm on web, Alert.alert on native
 */
export const confirmAction = (
    title: string,
    message: string,
    onConfirm: () => void | Promise<void>
): void => {
    if (Platform.OS === 'web') {
        // Web: use window.confirm
        const confirmed = window.confirm(`${title}\n\n${message}`);
        if (confirmed) {
            onConfirm();
        }
    } else {
        // Native: use Alert.alert
        Alert.alert(
            title,
            message,
            [
                { text: 'キャンセル', style: 'cancel' },
                {
                    text: '削除',
                    style: 'destructive',
                    onPress: () => onConfirm(),
                },
            ]
        );
    }
};

/**
 * Cross-platform alert dialog
 */
export const showAlert = (title: string, message: string): void => {
    if (Platform.OS === 'web') {
        window.alert(`${title}\n\n${message}`);
    } else {
        Alert.alert(title, message);
    }
};
