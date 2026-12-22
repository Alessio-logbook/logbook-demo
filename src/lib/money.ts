// Gli importi sono sempre centesimi interi (1/100 dell'unità), anche per le valute
// senza decimali come lo yen: lì si usano solo multipli di 100.

const currencyDigits = (currency: string) =>
    Math.min(
        2,
        new Intl.NumberFormat("it-IT", {
            style: "currency",
            currency,
        }).resolvedOptions().maximumFractionDigits ?? 2,
    );

/** Importo minimo rappresentabile nella valuta, in centesimi. */
export const smallestUnit = (currency: string) =>
    10 ** (2 - currencyDigits(currency));

export const formatMoney = (cents: number, currency: string) =>
    new Intl.NumberFormat("it-IT", {
        style: "currency",
        currency,
        minimumFractionDigits: currencyDigits(currency),
        maximumFractionDigits: 2,
    }).format(cents / 100);

/** Converte un testo come "12,5" in centesimi; null se non è un importo valido. */
export const parseMoney = (text: string, currency: string) => {
    const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(text.trim());
    if (!match) return null;
    const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
    return cents % smallestUnit(currency) === 0 ? cents : null;
};

/** Testo modificabile corrispondente a un importo, es. "12,50". */
export const moneyInput = (cents: number) => {
    const units = Math.floor(cents / 100);
    const rest = cents % 100;
    return rest ? `${units},${String(rest).padStart(2, "0")}` : String(units);
};

/** Divide in parti uguali; l'eventuale resto va alle prime quote, un'unità ciascuna. */
export const splitEqually = (cents: number, count: number, unit: number) => {
    if (count === 0) return [];
    const units = Math.floor(cents / unit);
    const base = Math.floor(units / count);
    const extra = units % count;
    const shares = Array.from(
        { length: count },
        (_, index) => (base + (index < extra ? 1 : 0)) * unit,
    );
    // Frazioni non rappresentabili (possibili solo cambiando valuta a spese inserite).
    shares[0] += cents - units * unit;
    return shares;
};

export type Transfer = { from: string; to: string; cents: number };

/**
 * Rimborsi che azzerano i saldi (positivo = deve ricevere): chi deve di più paga
 * chi deve ricevere di più. Al massimo servono "persone - 1" rimborsi.
 */
export const settle = (balances: Map<string, number>): Transfer[] => {
    const open = [...balances].map(([id, cents]) => ({ id, cents }));
    const transfers: Transfer[] = [];
    for (;;) {
        open.sort((a, b) => b.cents - a.cents);
        const creditor = open[0];
        const debtor = open[open.length - 1];
        if (!creditor || creditor.cents <= 0 || debtor.cents >= 0) break;
        const cents = Math.min(creditor.cents, -debtor.cents);
        transfers.push({ from: debtor.id, to: creditor.id, cents });
        creditor.cents -= cents;
        debtor.cents += cents;
    }
    return transfers;
};
