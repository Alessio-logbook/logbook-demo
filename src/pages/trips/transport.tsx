import ConfirmationNumberOutlined from "@mui/icons-material/ConfirmationNumberOutlined";
import Flight from "@mui/icons-material/Flight";
import Hotel from "@mui/icons-material/Hotel";
import Train from "@mui/icons-material/Train";
import type { Booking } from "./types";

const KINDS = {
    flight: { label: "Volo", Icon: Flight },
    train: { label: "Treno", Icon: Train },
    ticket: { label: "Biglietto", Icon: ConfirmationNumberOutlined },
    accommodation: { label: "Pernottamento", Icon: Hotel },
};

/** Nome e simbolo di un documento: per i biglietti dipendono dal mezzo. */
export const bookingKind = ({ type, transport }: Booking) =>
    KINDS[transport ?? type];
