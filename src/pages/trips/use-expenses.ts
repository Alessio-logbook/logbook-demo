import { useList } from "@refinedev/core";
import { settle } from "../../lib/money";
import type { Expense, ExpensePerson, Trip } from "./types";

/** Persone, spese e saldi del viaggio. */
export const useExpenses = (trip: Trip) => {
    const filters = [
        { field: "trip_id", operator: "eq" as const, value: trip.id },
    ];
    const { result: peopleResult, query: peopleQuery } =
        useList<ExpensePerson>({
            resource: "expense_people",
            pagination: { mode: "off" },
            filters,
            // Ordine stabile: decide a chi va il resto delle parti uguali.
            sorters: [
                { field: "created_at", order: "asc" },
                { field: "id", order: "asc" },
            ],
            errorNotification: false,
        });
    // Le quote arrivano insieme alla spesa, così i saldi sono sempre coerenti.
    const { result: expensesResult, query: expensesQuery } = useList<Expense>({
        resource: "expenses",
        pagination: { mode: "off" },
        filters,
        sorters: [
            { field: "date", order: "desc" },
            { field: "created_at", order: "desc" },
        ],
        meta: { select: "*, expense_shares(person_id, amount_cents)" },
        errorNotification: false,
    });

    const people = peopleResult.data;
    const expenses = expensesResult.data;
    const nameOf = (id: string) =>
        people.find((person) => person.id === id)?.name ?? "?";

    const used = new Set<string>();
    const balances = new Map(people.map((person) => [person.id, 0]));
    const addTo = (id: string, cents: number) => {
        used.add(id);
        balances.set(id, (balances.get(id) ?? 0) + cents);
    };
    for (const expense of expenses) {
        addTo(expense.paid_by, expense.amount_cents);
        for (const share of expense.expense_shares) {
            addTo(share.person_id, -share.amount_cents);
        }
    }

    return {
        people,
        expenses,
        nameOf,
        /** Persone che compaiono in almeno una spesa. */
        used,
        balances,
        transfers: settle(balances),
        total: expenses.reduce((sum, { amount_cents }) => sum + amount_cents, 0),
        status: {
            isLoading: peopleQuery.isLoading || expensesQuery.isLoading,
            isError: peopleQuery.isError || expensesQuery.isError,
            isSuccess: peopleQuery.isSuccess && expensesQuery.isSuccess,
            refetch: () => {
                peopleQuery.refetch();
                expensesQuery.refetch();
            },
        },
    };
};
