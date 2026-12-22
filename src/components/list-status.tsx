import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";

type Props = {
    query: {
        isLoading: boolean;
        isError: boolean;
        isSuccess: boolean;
        refetch: () => unknown;
    };
    count: number;
    empty: string;
    error: string;
};

/** Caricamento, errore ed elenco vuoto. */
export const ListStatus = ({ query, count, empty, error }: Props) => {
    if (query.isLoading) {
        return (
            <Box sx={{ textAlign: "center", py: 6 }}>
                <CircularProgress />
            </Box>
        );
    }
    if (query.isError) {
        return (
            <Alert
                severity="error"
                action={
                    <Button
                        color="inherit"
                        size="small"
                        onClick={() => query.refetch()}
                    >
                        Riprova
                    </Button>
                }
            >
                {error}
            </Alert>
        );
    }
    if (query.isSuccess && count === 0) {
        return (
            <Typography
                color="text.secondary"
                sx={{ textAlign: "center", py: 6 }}
            >
                {empty}
            </Typography>
        );
    }
    return null;
};
