// ════════════════════════════════════════════════════════════
//  useBarberIdentity — derive current barber's profile ID & role
// ════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useAuthStore } from '../stores/auth.store';
import { useSalonStore } from '../stores/salon.store';
import { UserRole } from '@quick-cuts/shared';

export interface BarberIdentity {
  /** Current user's barber profile ID */
  barberProfileId: string | null;
  /** Salon ID */
  salonId: string | null;
  /** True if user is OWNER or ADMIN — can see all barbers' queues */
  isManager: boolean;
  /** True if user is a regular BARBER — sees only own queue */
  isBarber: boolean;
  /** User's role */
  role: UserRole | null;
}

export function useBarberIdentity(): BarberIdentity {
  const role = useAuthStore(s => s.role);
  const barberProfileId = useAuthStore(s => s.barberProfileId);
  const salonId = useAuthStore(s => s.salonId) || useSalonStore(s => s.salon?.id) || null;

  return useMemo(() => ({
    barberProfileId,
    salonId,
    isManager: role === UserRole.OWNER || role === UserRole.ADMIN,
    isBarber: role === UserRole.BARBER,
    role,
  }), [barberProfileId, salonId, role]);
}
