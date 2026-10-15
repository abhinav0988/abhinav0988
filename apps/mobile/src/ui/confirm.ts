import { Alert } from 'react-native';

/** Native confirmation dialog; resolves true only when the destructive/confirm button is pressed. */
export function confirm(title: string, message: string, confirmLabel = 'Delete', destructive = true): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}

export function notify(title: string, message?: string) {
  Alert.alert(title, message);
}
