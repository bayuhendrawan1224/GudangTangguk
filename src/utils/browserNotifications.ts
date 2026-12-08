type BrowserNotificationPermission = 'granted' | 'denied' | 'unsupported';

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (
    !window.isSecureContext ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return 'unsupported';
  }

  if (Notification.permission === 'default') {
    const permission = await Notification.requestPermission();
    return permission === 'granted' ? 'granted' : 'denied';
  }

  return Notification.permission;
}

export async function showBrowserNotification(title: string, body: string): Promise<void> {
  const registration = await navigator.serviceWorker.register('/notification-worker.js');
  await navigator.serviceWorker.ready;
  await registration.showNotification(title, {
    body,
    icon: '/favicon.png',
    tag: 'password-reset',
  });
}
