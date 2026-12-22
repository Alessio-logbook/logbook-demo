import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import Logout from "@mui/icons-material/Logout";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useGetIdentity, useLogout } from "@refinedev/core";
import { useContext } from "react";
import { Link, Outlet } from "react-router";
import { ColorModeContext } from "../../contexts/color-mode";

export const Layout = () => {
    const { mode, setMode } = useContext(ColorModeContext);
    const { data: user } = useGetIdentity<{ name?: string }>();
    const { mutate: logout, isPending } = useLogout();
    const modeLabel = mode === "dark" ? "Tema chiaro" : "Tema scuro";

    return (
        <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
            <AppBar position="sticky">
                <Toolbar sx={{ gap: 1 }}>
                    <Typography
                        component={Link}
                        to="/trips"
                        variant="h6"
                        sx={{
                            color: "inherit",
                            textDecoration: "none",
                            fontWeight: 700,
                            flexGrow: 1,
                        }}
                    >
                        logbook
                    </Typography>
                    <Typography
                        variant="body2"
                        noWrap
                        sx={{ display: { xs: "none", sm: "block" } }}
                    >
                        {user?.name}
                    </Typography>
                    <Tooltip title={modeLabel}>
                        <IconButton
                            color="inherit"
                            aria-label={modeLabel}
                            onClick={setMode}
                        >
                            {mode === "dark" ? (
                                <LightModeOutlined />
                            ) : (
                                <DarkModeOutlined />
                            )}
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Esci">
                        <IconButton
                            color="inherit"
                            aria-label="Esci"
                            disabled={isPending}
                            onClick={() => logout()}
                        >
                            <Logout />
                        </IconButton>
                    </Tooltip>
                </Toolbar>
            </AppBar>
            <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 4 } }}>
                <Outlet />
            </Container>
        </Box>
    );
};
