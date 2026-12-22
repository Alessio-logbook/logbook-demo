import Add from "@mui/icons-material/Add";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import EditOutlined from "@mui/icons-material/EditOutlined";
import PersonAddOutlined from "@mui/icons-material/PersonAddOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useDelete, useList } from "@refinedev/core";
import { useState } from "react";
import { ConfirmDialog } from "../../components/confirm-dialog";
import { ListStatus } from "../../components/list-status";
import { formatMoney, settle } from "../../lib/money";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { PersonDialog } from "./person-dialog";
import {
    type Expense,
    type ExpensePerson,
    formatDate,
    type Trip,
} from "./types";

const Row = ({ label, value }: { label: string; value: string }) => (
    <Stack
        component="li"
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between" }}
    >
        <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{label}</Box>
        <Box sx={{ flexShrink: 0, fontWeight: 600 }}>{value}</Box>
    </Stack>
);

export const ExpensesSection = ({ trip }: { trip: Trip }) => {
    const [editingPerson, setEditingPerson] = useState<
        ExpensePerson | "new" | null
    >(null);
    const [editing, setEditing] = useState<Expense | "new" | null>(null);
    const [deleting, setDeleting] = useState<Expense | null>(null);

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
    const { mutate: remove, mutation: removal } = useDelete();

    const people = peopleResult.data;
    const expenses = expensesResult.data;
    const money = (cents: number) => formatMoney(cents, trip.currency);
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
    const transfers = settle(balances);
    const total = expenses.reduce((sum, { amount_cents }) => sum + amount_cents, 0);

    const status = {
        isLoading: peopleQuery.isLoading || expensesQuery.isLoading,
        isError: peopleQuery.isError || expensesQuery.isError,
        isSuccess: peopleQuery.isSuccess && expensesQuery.isSuccess,
        refetch: () => {
            peopleQuery.refetch();
            expensesQuery.refetch();
        },
    };

    if (!status.isSuccess) {
        return (
            <ListStatus
                query={status}
                count={0}
                empty=""
                error="Non è stato possibile caricare le spese."
            />
        );
    }

    return (
        <Stack spacing={3}>
            <Box component="section" aria-labelledby="persone">
                <Typography id="persone" variant="h6" component="h2">
                    Persone
                </Typography>
                <Stack
                    direction="row"
                    useFlexGap
                    spacing={1}
                    sx={{ mt: 1, flexWrap: "wrap", alignItems: "center" }}
                >
                    {people.map((person) => (
                        <Chip
                            key={person.id}
                            label={person.name}
                            aria-label={`Modifica ${person.name}`}
                            onClick={() => setEditingPerson(person)}
                        />
                    ))}
                    <Button
                        startIcon={<PersonAddOutlined />}
                        onClick={() => setEditingPerson("new")}
                    >
                        Aggiungi persona
                    </Button>
                </Stack>
            </Box>

            {expenses.length > 0 && (
                <Card
                    component="section"
                    variant="outlined"
                    aria-labelledby="riepilogo"
                    sx={{ p: 2 }}
                >
                    <Typography id="riepilogo" variant="h6" component="h2">
                        Riepilogo
                    </Typography>
                    <Typography color="text.secondary">
                        Totale speso: {money(total)}
                    </Typography>
                    <Box
                        sx={{
                            mt: 2,
                            display: "grid",
                            gap: 3,
                            gridTemplateColumns: {
                                xs: "minmax(0, 1fr)",
                                md: "repeat(2, minmax(0, 1fr))",
                            },
                            "& ul": { listStyle: "none", m: 0, p: 0 },
                        }}
                    >
                        <div>
                            <Typography variant="subtitle1" component="h3">
                                Saldi
                            </Typography>
                            <ul aria-label="Saldi">
                                {people.map((person) => {
                                    const cents = balances.get(person.id) ?? 0;
                                    return (
                                        <Row
                                            key={person.id}
                                            label={person.name}
                                            value={
                                                cents === 0
                                                    ? "in pari"
                                                    : cents > 0
                                                      ? `riceve ${money(cents)}`
                                                      : `deve ${money(-cents)}`
                                            }
                                        />
                                    );
                                })}
                            </ul>
                        </div>
                        <div>
                            <Typography variant="subtitle1" component="h3">
                                Rimborsi
                            </Typography>
                            {transfers.length === 0 ? (
                                <Typography>Siete tutti in pari.</Typography>
                            ) : (
                                <ul aria-label="Rimborsi">
                                    {transfers.map(({ from, to, cents }) => (
                                        <Row
                                            key={`${from}-${to}`}
                                            label={`${nameOf(from)} → ${nameOf(to)}`}
                                            value={money(cents)}
                                        />
                                    ))}
                                </ul>
                            )}
                        </div>
                    </Box>
                </Card>
            )}

            <Stack component="section" spacing={2} aria-label="Spese">
                <Button
                    variant="contained"
                    startIcon={<Add />}
                    disabled={people.length === 0}
                    onClick={() => setEditing("new")}
                    sx={{ alignSelf: "flex-start" }}
                >
                    Aggiungi spesa
                </Button>
                <ListStatus
                    query={status}
                    count={expenses.length}
                    empty={
                        people.length === 0
                            ? "Aggiungi le persone del gruppo per iniziare a registrare le spese."
                            : "Nessuna spesa registrata."
                    }
                    error=""
                />
                {expenses.map((expense) => (
                    <Card key={expense.id} variant="outlined" sx={{ p: 2 }}>
                        <Stack
                            direction="row"
                            spacing={2}
                            sx={{ justifyContent: "space-between" }}
                        >
                            <Typography
                                variant="h6"
                                component="h3"
                                sx={{ minWidth: 0, overflowWrap: "anywhere" }}
                            >
                                {expense.title}
                            </Typography>
                            <Typography
                                variant="h6"
                                component="p"
                                sx={{ flexShrink: 0 }}
                            >
                                {money(expense.amount_cents)}
                            </Typography>
                        </Stack>
                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                                justifyContent: "space-between",
                                alignItems: "flex-end",
                            }}
                        >
                            <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                                <Typography variant="body2">
                                    {formatDate(expense.date)} · Pagato da{" "}
                                    {nameOf(expense.paid_by)}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {people
                                        .flatMap((person) =>
                                            expense.expense_shares
                                                .filter(
                                                    (share) =>
                                                        share.person_id ===
                                                        person.id,
                                                )
                                                .map(
                                                    (share) =>
                                                        `${person.name} ${money(share.amount_cents)}`,
                                                ),
                                        )
                                        .join(" · ")}
                                </Typography>
                            </Box>
                            <Stack direction="row" sx={{ flexShrink: 0 }}>
                                <IconButton
                                    aria-label={`Modifica «${expense.title}»`}
                                    onClick={() => setEditing(expense)}
                                >
                                    <EditOutlined />
                                </IconButton>
                                <IconButton
                                    color="error"
                                    aria-label={`Elimina «${expense.title}»`}
                                    onClick={() => setDeleting(expense)}
                                >
                                    <DeleteOutline />
                                </IconButton>
                            </Stack>
                        </Stack>
                    </Card>
                ))}
            </Stack>

            {editingPerson && (
                <PersonDialog
                    trip={trip}
                    people={people}
                    person={editingPerson === "new" ? undefined : editingPerson}
                    used={
                        editingPerson !== "new" && used.has(editingPerson.id)
                    }
                    onClose={() => setEditingPerson(null)}
                />
            )}
            {editing && (
                <ExpenseFormDialog
                    trip={trip}
                    people={people}
                    expense={editing === "new" ? undefined : editing}
                    onClose={() => setEditing(null)}
                />
            )}
            {deleting && (
                <ConfirmDialog
                    title="Eliminare la spesa?"
                    busy={removal.isPending}
                    onClose={() => setDeleting(null)}
                    onConfirm={() =>
                        remove(
                            { resource: "expenses", id: deleting.id },
                            { onSuccess: () => setDeleting(null) },
                        )
                    }
                >
                    «{deleting.title}» verrà eliminata e i saldi verranno
                    ricalcolati.
                </ConfirmDialog>
            )}
        </Stack>
    );
};
