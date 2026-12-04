import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { AppNotification, Order } from '../types';
import { isBuyerOrderHistoryExpired } from './orderRetention';

const CHANNEL_ID = 'pakujang-orders';

export async function requestNativeNotificationPermission(): Promise<boolean> {
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== 'granted') return false;

  if (Capacitor.getPlatform() === 'android') {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Pesanan dan Retur',
      description: 'Pesanan baru, bukti pembayaran, dan pembaruan retur.',
      importance: 4,
      visibility: 0,
      vibration: true,
    });
  }

  return true;
}

export async function showNativeNotifications(
  notifications: AppNotification[]
): Promise<void> {
  if (notifications.length === 0) return;

  await LocalNotifications.schedule({
    notifications: notifications.map((notification) => ({
      id: createNotificationId(notification.id),
      title: notification.title,
      body: notification.message,
      channelId: CHANNEL_ID,
      smallIcon: 'ic_stat_pakujang',
      iconColor: '#15803D',
      autoCancel: true,
      schedule: {
        at: new Date(Date.now() + 500),
        allowWhileIdle: true,
        isExactNotification: false,
      },
      extra: {
        appNotificationId: notification.id,
        orderId: notification.orderId,
        target: notification.target,
        createdAt: notification.createdAt ?? Date.now(),
      },
    })),
  });
}

export async function removeExpiredNativeNotifications(
  cutoff: number,
  orders: Order[],
  appNotifications: AppNotification[]
): Promise<void> {
  const { notifications } = await LocalNotifications.getDeliveredNotifications();
  const notificationById = new Map(
    appNotifications.map((notification) => [
      createNotificationId(notification.id),
      notification,
    ])
  );
  const expiredIds = notifications
    .filter((notification) => {
      const trackedNotification = notificationById.get(notification.id);
      if (trackedNotification) {
        const order = trackedNotification.orderId
          ? orders.find((item) => item.id === trackedNotification.orderId)
          : undefined;
        if (order) return isBuyerOrderHistoryExpired(order);
        return (
          typeof trackedNotification.createdAt !== 'number' ||
          trackedNotification.createdAt <= cutoff
        );
      }

      const data = isRecord(notification.data) ? notification.data : {};
      const extra = isRecord(notification.extra) ? notification.extra : {};
      const orderId = data.orderId ?? extra.orderId;
      const relatedOrder =
        typeof orderId === 'string'
          ? orders.find((order) => order.id === orderId)
          : undefined;
      if (relatedOrder) return isBuyerOrderHistoryExpired(relatedOrder);
      const createdAt = Number(data.createdAt ?? extra.createdAt);
      return !Number.isFinite(createdAt) || createdAt <= cutoff;
    })
    .map((notification) => notification.id);

  if (expiredIds.length > 0) {
    await LocalNotifications.removeDeliveredNotificationsById({ ids: expiredIds });
  }
}

function createNotificationId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash, 31) + value.charCodeAt(index);
  }
  return ((hash >>> 0) % 2_147_483_646) + 1;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
