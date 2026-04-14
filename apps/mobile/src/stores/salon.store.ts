// ════════════════════════════════════════════════════════════
//  Salon Store — Zustand store for barber salon state
// ════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { apiClient } from '../services/api';
import { API_ROUTES } from '@quick-cuts/shared';
import { useAuthStore } from './auth.store';

export interface SalonService {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
  currency: string;
}

export interface StaffBarber {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  bio?: string;
  yearsOfExperience: number;
  isOwner: boolean;
  actsAsBarber?: boolean;
  staffRole: string;       // 'OWNER' | 'MANAGER' | 'BARBER'
  isAvailable: boolean;
  specialties: string[];
  workingDays: string[];
  startTime?: string;
  endTime?: string;
  currentQueueCount?: number;
  isOnLeave?: boolean;
  leaveEndDate?: string | null;
  user?: { phone?: string };
}

export interface Salon {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  amenities: string[];
  galleryImages: string[];
  capacity: number;
  queueEnabled: boolean;
  coverImageUrl?: string;
  status: string;
  services: SalonService[];
  barbers: StaffBarber[];
}

export interface SalonState {
  salon: Salon | null;
  loading: boolean;
  error: string | null;
  hasFetched: boolean;

  fetchMySalon: () => Promise<Salon | null>;
  createSalon: (data: CreateSalonPayload) => Promise<Salon>;
  updateSalon: (data: Partial<CreateSalonPayload>) => Promise<void>;
  addService: (service: Omit<SalonService, 'id'>) => Promise<SalonService>;
  updateService: (serviceId: string, data: Partial<Omit<SalonService, 'id'>>) => Promise<SalonService>;
  removeService: (serviceId: string) => Promise<void>;
  addStaffBarber: (barber: AddStaffPayload) => Promise<StaffBarber>;
  updateStaffBarber: (staffId: string, data: Partial<AddStaffPayload>) => Promise<StaffBarber>;
  removeStaffBarber: (staffId: string) => Promise<void>;
  reset: () => void;
}

export interface CreateSalonPayload {
  name: string;
  address: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  amenities?: string[];
  capacity?: number;
  queueEnabled?: boolean;
  status?: string;
  services?: Array<{
    name: string;
    description?: string;
    durationMinutes: number;
    price: number;
    currency?: string;
  }>;
  barbers?: AddStaffPayload[];
  galleryImages?: string[];
  coverImageUrl?: string;
  ownerActsAsBarber?: boolean;
}

export interface AddStaffPayload {
  firstName: string;
  lastName?: string;
  phone?: string;
  email?: string;
  bio?: string;
  yearsOfExperience?: number;
  specialties?: string[];
  workingDays?: string[];
  startTime?: string;
  endTime?: string;
  avatarUrl?: string;
  avatarUri?: string;
}

export const useSalonStore = create<SalonState>((set, get) => ({
  salon: null,
  loading: false,
  error: null,
  hasFetched: false,

  fetchMySalon: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.get(API_ROUTES.MY_SALON);
      set({ salon: data, loading: false, hasFetched: true });

      // Populate barber identity in auth store
      const authState = useAuthStore.getState();
      if (data && data.barbers && authState.userId) {
        // Match current user to a barber profile by userId or firstName+phone
        const myBarber = data.barbers.find((b: StaffBarber) =>
          b.userId === authState.userId,
        );
        if (myBarber) {
          authState.setBarberIdentity(myBarber.id, data.id);
        } else {
          // Owner has no barber profile — set salonId only, no barberProfileId
          authState.setBarberIdentity(null, data.id);
        }
      }

      return data;
    } catch (err: any) {
      // 404 means no salon yet — that's fine
      if (err.response?.status === 404) {
        set({ salon: null, loading: false, hasFetched: true });
        return null;
      }
      set({
        error: err.response?.data?.message || 'Failed to fetch salon',
        loading: false,
        hasFetched: true,
      });
      return null;
    }
  },

  createSalon: async (data) => {
    set({ loading: true, error: null });
    try {
      const { data: salon } = await apiClient.post(API_ROUTES.CREATE_SALON, data);
      set({ salon, loading: false, hasFetched: true });
      return salon;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create salon';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  updateSalon: async (data) => {
    set({ loading: true, error: null });
    try {
      const { data: salon } = await apiClient.put(API_ROUTES.MY_SALON, data);
      set({ salon, loading: false });
    } catch (err: any) {
      set({
        error: err.response?.data?.message || 'Failed to update salon',
        loading: false,
      });
    }
  },

  addService: async (service) => {
    try {
      const { data: newService } = await apiClient.post(
        API_ROUTES.MY_SALON_SERVICES,
        service,
      );
      const salon = get().salon;
      if (salon) {
        set({
          salon: { ...salon, services: [...salon.services, newService] },
        });
      }
      return newService;
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to add service');
    }
  },

  updateService: async (serviceId, data) => {
    try {
      const { data: updated } = await apiClient.patch(
        API_ROUTES.MY_SALON_SERVICE_BY_ID(serviceId),
        data,
      );
      const salon = get().salon;
      if (salon) {
        set({
          salon: {
            ...salon,
            services: salon.services.map((s) =>
              s.id === serviceId ? { ...s, ...updated } : s,
            ),
          },
        });
      }
      return updated;
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to update service');
    }
  },

  removeService: async (serviceId) => {
    try {
      await apiClient.delete(API_ROUTES.MY_SALON_SERVICE_BY_ID(serviceId));
      const salon = get().salon;
      if (salon) {
        set({
          salon: {
            ...salon,
            services: salon.services.filter((s) => s.id !== serviceId),
          },
        });
      }
    } catch (err: any) {
      throw new Error(err.response?.data?.message || 'Failed to remove service');
    }
  },

  addStaffBarber: async (barber) => {
    try {
      const { data: newStaff } = await apiClient.post(
        API_ROUTES.MY_SALON_STAFF,
        barber,
      );
      const salon = get().salon;
      if (salon) {
        set({
          salon: { ...salon, barbers: [...salon.barbers, newStaff] },
        });
      }
      return newStaff;
    } catch (err: any) {
      throw new Error(
        err.response?.data?.message || 'Failed to add staff barber',
      );
    }
  },

  updateStaffBarber: async (staffId, data) => {
    try {
      const { data: updated } = await apiClient.patch(
        API_ROUTES.MY_SALON_STAFF_UPDATE(staffId),
        data,
      );
      const salon = get().salon;
      if (salon) {
        set({
          salon: {
            ...salon,
            barbers: salon.barbers.map((b) =>
              b.id === staffId ? { ...b, ...updated } : b,
            ),
          },
        });
      }
      return updated;
    } catch (err: any) {
      throw new Error(
        err.response?.data?.message || 'Failed to update staff barber',
      );
    }
  },

  removeStaffBarber: async (staffId) => {
    try {
      await apiClient.delete(API_ROUTES.MY_SALON_STAFF_BY_ID(staffId));
      const salon = get().salon;
      if (salon) {
        set({
          salon: {
            ...salon,
            barbers: salon.barbers.filter((b) => b.id !== staffId),
          },
        });
      }
    } catch (err: any) {
      throw new Error(
        err.response?.data?.message || 'Failed to remove staff barber',
      );
    }
  },

  reset: () => set({ salon: null, loading: false, error: null, hasFetched: false }),
}));
