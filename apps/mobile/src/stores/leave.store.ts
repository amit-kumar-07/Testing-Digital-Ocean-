// ════════════════════════════════════════════════════════════
//  Leave Store — Zustand store for leave request management
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { apiClient } from '../services/api';
import { API_ROUTES, LeaveStatus, LeaveType } from '@quick-cuts/shared';

export interface LeaveRequestLocal {
  id: string;
  barberId: string;
  salonId: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: string;
  endDate: string;
  reason?: string | null;
  reviewedBy?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  barber?: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
    staffRole?: string;
  };
  reviewer?: {
    firstName: string;
    lastName: string;
  } | null;
}

export interface LeaveState {
  requests: LeaveRequestLocal[];
  calendarData: LeaveRequestLocal[];
  loading: boolean;
  error: string | null;

  fetchLeaveRequests: (status?: string) => Promise<void>;
  fetchLeaveCalendar: (startDate?: string, endDate?: string) => Promise<void>;
  createLeaveRequest: (data: { type: string; startDate: string; endDate: string; reason?: string }) => Promise<LeaveRequestLocal>;
  approveLeave: (leaveId: string, note?: string) => Promise<void>;
  rejectLeave: (leaveId: string, note?: string) => Promise<void>;
  cancelLeave: (leaveId: string) => Promise<void>;
  reset: () => void;
}

export const useLeaveStore = create<LeaveState>((set, get) => ({
  requests: [],
  calendarData: [],
  loading: false,
  error: null,

  fetchLeaveRequests: async (status?: string) => {
    set({ loading: true, error: null });
    try {
      const params = status ? `?status=${status}` : '';
      const { data } = await apiClient.get(`${API_ROUTES.MY_SALON_LEAVE}${params}`);
      set({ requests: data, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to fetch leave requests', loading: false });
    }
  },

  fetchLeaveCalendar: async (startDate?: string, endDate?: string) => {
    set({ loading: true, error: null });
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      const query = params.toString() ? `?${params.toString()}` : '';
      const { data } = await apiClient.get(`${API_ROUTES.MY_SALON_LEAVE_CALENDAR}${query}`);
      set({ calendarData: data, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to fetch calendar', loading: false });
    }
  },

  createLeaveRequest: async (data) => {
    set({ loading: true, error: null });
    try {
      const { data: leave } = await apiClient.post(API_ROUTES.MY_SALON_LEAVE, data);
      set(state => ({
        requests: [leave, ...state.requests],
        loading: false,
      }));
      return leave;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create leave request';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  approveLeave: async (leaveId, note) => {
    try {
      const { data: updated } = await apiClient.patch(
        API_ROUTES.MY_SALON_LEAVE_APPROVE(leaveId),
        { note },
      );
      set(state => ({
        requests: state.requests.map(r => r.id === leaveId ? updated : r),
      }));
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to approve leave');
    }
  },

  rejectLeave: async (leaveId, note) => {
    try {
      const { data: updated } = await apiClient.patch(
        API_ROUTES.MY_SALON_LEAVE_REJECT(leaveId),
        { note },
      );
      set(state => ({
        requests: state.requests.map(r => r.id === leaveId ? updated : r),
      }));
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to reject leave');
    }
  },

  cancelLeave: async (leaveId) => {
    try {
      await apiClient.delete(API_ROUTES.MY_SALON_LEAVE_BY_ID(leaveId));
      set(state => ({
        requests: state.requests.filter(r => r.id !== leaveId),
      }));
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to cancel leave');
    }
  },

  reset: () => set({ requests: [], calendarData: [], loading: false, error: null }),
}));
