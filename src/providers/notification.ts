import type { NotificationProvider } from "@refinedev/core";
import { useNotificationProvider as useMuiNotificationProvider } from "@refinedev/mui";

/**
 * Refine riusa la stessa chiave per operazioni uguali e consecutive, creando notifiche
 * duplicate. Senza chiave, ogni notifica ne riceve una univoca.
 */
export const useNotificationProvider = (): NotificationProvider => {
    const provider = useMuiNotificationProvider();
    return {
        ...provider,
        open: (params) => provider.open({ ...params, key: undefined }),
    };
};
