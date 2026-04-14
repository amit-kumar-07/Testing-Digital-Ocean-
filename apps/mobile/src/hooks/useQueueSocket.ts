// ════════════════════════════════════════════════════════════
//  useQueueSocket — auto-connect + join/leave salon room
//  Drop this hook into any barber screen that needs live queue
// ════════════════════════════════════════════════════════════

import { useEffect, useRef } from 'react';
import { connectSocket, disconnectSocket, joinSalonQueue, leaveSalonQueue, getSocket } from '../services/socket';
import { useSalonStore } from '../stores/salon.store';
import { useAuthStore } from '../stores/auth.store';

/**
 * Connects the socket (if not already) and joins the salon queue room.
 * Leaves the room + disconnects on unmount.
 */
export function useQueueSocket() {
  const salonId = useSalonStore(s => s.salon?.id);
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  const joinedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !salonId) return;

    // Connect if not already connected
    if (!getSocket()?.connected) {
      connectSocket();
    }

    // Small delay to ensure socket is connected before joining
    const timer = setTimeout(() => {
      if (getSocket()?.connected && salonId) {
        joinSalonQueue(salonId);
        joinedRef.current = salonId;
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      if (joinedRef.current) {
        leaveSalonQueue(joinedRef.current);
        joinedRef.current = null;
      }
    };
  }, [isAuthenticated, salonId]);

  return { salonId };
}
