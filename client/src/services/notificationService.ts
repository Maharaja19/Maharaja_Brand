import api from './api';

export interface Notification {
  id: string;
  type: 'order' | 'payment' | 'delivery' | 'promo' | 'system';
  title: { ta: string; en: string };
  message: { ta: string; en: string };
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface PaginatedNotifications {
  data: Notification[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    unreadCount: number;
  };
}

export const notificationService = {
  async getNotifications(page = 1, limit = 20, unreadOnly = false): Promise<PaginatedNotifications> {
    const response = await api.get('/notifications', {
      params: { page, limit, unread: unreadOnly },
    });
    return {
      data: response.data.data,
      meta: response.data.meta,
    };
  },

  async markAsRead(id: string): Promise<Notification> {
    const response = await api.put(`/notifications/${id}/read`);
    return response.data.data;
  },

  async markAllAsRead(): Promise<void> {
    await api.put('/notifications/read-all');
  },

  async deleteNotification(id: string): Promise<void> {
    await api.delete(`/notifications/${id}`);
  },
};

export default notificationService;