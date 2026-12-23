import Add from "@mui/icons-material/Add";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useUpdate } from "@refinedev/core";
import { useState } from "react";
import { TaskForm } from "./task-form";
import { formatDay, todayIso, type TripTask } from "./types";

/** Prima quelle senza scadenza, da fare subito, poi per scadenza. */
const byDue = (a: TripTask, b: TripTask) => {
    const key = ({ due_date, due_time }: TripTask) =>
        due_date ? `${due_date} ${due_time ?? "99"}` : "";
    return key(a).localeCompare(key(b));
};

/** Cose da fare del viaggio: si spuntano, aggiungono e modificano direttamente qui. */
export const TaskList = ({
    tripId,
    tasks,
}: {
    tripId: string;
    tasks: TripTask[];
}) => {
    /** Voce aperta in modifica, o "new" per una nuova. */
    const [editing, setEditing] = useState<string | null>(null);
    const close = () => setEditing(null);
    const { mutate: update, mutation } = useUpdate();
    const [showDone, setShowDone] = useState(false);
    const today = todayIso();
    const sorted = [...tasks].sort(byDue);
    const open = sorted.filter(({ done }) => !done);
    const done = sorted.filter((task) => task.done);

    return (
        <Stack spacing={1}>
            {editing === "new" ? (
                <TaskForm tripId={tripId} onClose={close} />
            ) : (
                <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() => setEditing("new")}
                    sx={{ alignSelf: "flex-start" }}
                >
                    Aggiungi
                </Button>
            )}
            {open.length === 0 && (
                <Typography color="text.secondary">
                    {done.length > 0 ? "Tutto fatto." : "Niente da fare, per ora."}
                </Typography>
            )}
            {(showDone ? [...open, ...done] : open).map((task) => {
                if (task.id === editing) {
                    return (
                        <TaskForm
                            key={task.id}
                            tripId={tripId}
                            task={task}
                            onClose={close}
                        />
                    );
                }
                const labelId = `task-${task.id}`;
                const late =
                    !task.done && !!task.due_date && task.due_date < today;
                return (
                    <Stack
                        key={task.id}
                        direction="row"
                        spacing={0.5}
                        sx={{ alignItems: "flex-start" }}
                    >
                        <Checkbox
                            checked={task.done}
                            disabled={mutation.isPending}
                            onChange={(_, checked) =>
                                update({
                                    resource: "trip_tasks",
                                    id: task.id,
                                    values: { done: checked },
                                    successNotification: false,
                                })
                            }
                            slotProps={{ input: { "aria-labelledby": labelId } }}
                            sx={{ ml: -1.25, mt: -1 }}
                        />
                        <Box
                            sx={{
                                flex: 1,
                                minWidth: 0,
                                overflowWrap: "anywhere",
                            }}
                        >
                            <Typography
                                id={labelId}
                                sx={{
                                    fontWeight: 700,
                                    textDecoration: task.done
                                        ? "line-through"
                                        : undefined,
                                }}
                            >
                                {task.title}
                            </Typography>
                            <Typography
                                variant="body2"
                                color={late ? "error" : "text.secondary"}
                            >
                                {task.due_date
                                    ? `${late ? "Scaduta: " : "Entro "}${formatDay(task.due_date)}${
                                          task.due_time
                                              ? `, ${task.due_time.slice(0, 5)}`
                                              : ""
                                      }`
                                    : "Appena possibile"}
                            </Typography>
                            {(task.notes || task.url) && (
                                <details>
                                    <Typography
                                        component="summary"
                                        variant="body2"
                                        sx={{ cursor: "pointer", py: 0.5 }}
                                    >
                                        Dettagli
                                    </Typography>
                                    {task.notes && (
                                        <Typography
                                            variant="body2"
                                            sx={{ whiteSpace: "pre-wrap" }}
                                        >
                                            {task.notes}
                                        </Typography>
                                    )}
                                    {task.url && (
                                        <Link
                                            href={task.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            variant="body2"
                                        >
                                            Apri il link
                                        </Link>
                                    )}
                                </details>
                            )}
                        </Box>
                        <IconButton
                            aria-label={`Modifica «${task.title}»`}
                            onClick={() => setEditing(task.id)}
                            sx={{ mt: -1, mr: -1 }}
                        >
                            <EditOutlined fontSize="small" />
                        </IconButton>
                    </Stack>
                );
            })}
            {done.length > 0 && (
                <Button
                    size="small"
                    onClick={() => setShowDone(!showDone)}
                    sx={{ alignSelf: "flex-start" }}
                >
                    {showDone
                        ? "Nascondi le completate"
                        : `Mostra le completate (${done.length})`}
                </Button>
            )}
        </Stack>
    );
};
