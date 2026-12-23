import Alert from "@mui/material/Alert";
import { useInvalidate, useNotification } from "@refinedev/core";
import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { acceptInvite, pendingInvite, storeInvite } from "../lib/invite";

/** Pagina del link d'invito: lo mette da parte e prosegue, accedendo se serve. */
export const InvitePage = () => {
    const token = useLocation().hash.slice(1);
    if (token) storeInvite(token);
    return <Navigate to="/trips" replace />;
};

/** Spiega perché bisogna accedere, a chi arriva da un invito. */
export const InviteNotice = () =>
    pendingInvite() && (
        <Alert
            severity="info"
            sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 1 }}
        >
            Ti hanno invitato a un viaggio: accedi o registrati per entrare.
        </Alert>
    );

/** Accetta l'invito in attesa e apre il viaggio. Va usato dove si è già autenticati. */
export const useAcceptInvite = () => {
    const navigate = useNavigate();
    const invalidate = useInvalidate();
    const { open: notify } = useNotification();

    useEffect(() => {
        const token = pendingInvite();
        if (!token) return;
        acceptInvite(token)
            .then((tripId) => {
                void invalidate({ resource: "trips", invalidates: ["all"] });
                navigate(`/trips/${tripId}`);
            })
            .catch((error: Error) =>
                notify?.({ type: "error", message: error.message }),
            );
        // Una volta sola, all'ingresso nell'app.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
};
