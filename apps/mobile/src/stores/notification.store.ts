// ════════════════════════════════════════════════════════════
//  Notification Store — Zustand store for in-app notifications
//  Handles both customer and barber notifications
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { API_ROUTES, NotificationType } from '@quick-cuts/shared';
import { apiClient } from '../services/api';

export interface AppNotification {
  id: string;
  type: NotificationType | string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  page: number;
  hasMore: boolean;

  // Actions
  fetchNotifications: (role: 'CUSTOMER' | 'BARBER', reset?: boolean) => Promise<void>;
  markRead: (role: 'CUSTOMER' | 'BARBER', id: string) => Promise<void>;
  markAllRead: (role: 'CUSTOMER' | 'BARBER') => Promise<void>;
  clearAll: (role: 'CUSTOMER' | 'BARBER') => Promise<void>;
  deleteOne: (role: 'CUSTOMER' | 'BARBER', id: string) => Promise<void>;
  addRealTimeNotification: (n: AppNotification) => void;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  page: 1,
  hasMore: true,

  fetchNotifications: async (role, reset = false) => {
    const state = get();
    if (state.loading) return;
    const page = reset ? 1 : state.page;

    set({ loading: true });
    try {
      const url =
        role === 'BARBER' ? API_ROUTES.NOTIFICATIONS_BARBER : API_ROUTES.NOTIFICATIONS;
      const res = await apiClient.get(url, { params: { page, limit: 30 } });
      const raw = res.data?.items ?? res.data?.data ?? res.data ?? [];
      const items: AppNotification[] = (Array.isArray(raw) ? raw : []).map((n: any) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data ?? {},
        isRead: !!n.readAt,
        createdAt: n.createdAt,
      }));

      const merged = reset ? items : [...state.notifications, ...items];
      const unread = merged.filter((n) => !n.isRead).length;

      set({
        notifications: merged,
        unreadCount: unread,
        page: page + 1,
        hasMore: items.length >= 30,
        loading: false,
      });
    } catch (e) {
      console.warn('[NotificationStore] fetch failed', e);
      set({ loading: false });
    }
  },

  markRead: async (role, id) => {
    try {
      const url =
        role === 'BARBER'
          ? API_ROUTES.NOTIFICATION_BARBER_READ(id)
          : API_ROUTES.NOTIFICATION_READ(id);
      await apiClient.post(url);

      set((s) => {
        const notifications = s.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n,
        );
        return {
          notifications,
          unreadCount: notifications.filter((n) => !n.isRead).length,
        };
      });
    } catch (e) {
      console.warn('[NotificationStore] markRead failed', e);
    }
  },

  markAllRead: async (role) => {
    try {
      const url =
        role === 'BARBER'
          ? API_ROUTES.NOTIFICATIONS_BARBER_READ_ALL
          : API_ROUTES.NOTIFICATIONS_READ_ALL;
      await apiClient.post(url);

      set((s) => ({
        notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
    } catch (e) {
      console.warn('[NotificationStore] markAllRead failed', e);
    }
  },

  clearAll: async (role) => {
    try {
      const url =
        role === 'BARBER'
          ? API_ROUTES.NOTIFICATIONS_BARBER_CLEAR_ALL
          : API_ROUTES.NOTIFICATIONS_CLEAR_ALL;
      await apiClient.delete(url);

      set({
        notifications: [],
        unreadCount: 0,
        page: 1,
        hasMore: false,
      });
    } catch (e) {
      console.warn('[NotificationStore] clearAll failed', e);
    }
  },

  deleteOne: async (role, id) => {
    try {
      const url =
        role === 'BARBER'
          ? API_ROUTES.NOTIFICATION_BARBER_DELETE(id)
          : API_ROUTES.NOTIFICATION_DELETE(id);
      await apiClient.delete(url);

      set((s) => {
        const notifications = s.notifications.filter((n) => n.id !== id);
        return {
          notifications,
          unreadCount: notifications.filter((n) => !n.isRead).length,
        };
      });
    } catch (e) {
      console.warn('[NotificationStore] deleteOne failed', e);
    }
  },

  addRealTimeNotification: (n) => {
    set((s) => {
      // Avoid duplicates
      if (s.notifications.some((existing) => existing.id === n.id)) return s;
      return {
        notifications: [n, ...s.notifications],
        unreadCount: s.unreadCount + (n.isRead ? 0 : 1),
      };
    });
  },

  reset: () =>
    set({
      notifications: [],
      unreadCount: 0,
      loading: false,
      page: 1,
      hasMore: true,
    }),
}));
