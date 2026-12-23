import ArrowBack from "@mui/icons-material/ArrowBack";
import Logout from "@mui/icons-material/Logout";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useGetIdentity, useLogout } from "@refinedev/core";
import { Link, Outlet, useMatch } from "react-router";
import { useAcceptInvite } from "../../pages/invite";
import { HEADING_FONT } from "../../theme";

export const Layout = () => {
    const { data: user } = useGetIdentity<{ name?: string }>();
    const { mutate: logout, isPending } = useLogout();
    const inTrip = useMatch("/trips/:id");
    useAcceptInvite();

    return (
        <Box sx={{ minHeight: "100dvh", maxWidth: 1240, mx: "auto" }}>
            <Box
                component="header"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    height: 56,
                    px: { xs: 1.5, sm: 3 },
                }}
            >
                {inTrip ? (
                    <Button
                        component={Link}
                        to="/trips"
                        color="inherit"
                        startIcon={<ArrowBack />}
                        sx={{ ml: -1, px: 1 }}
                    >
                        I miei viaggi
                    </Button>
                ) : (
                    <Typography
                        component={Link}
                        to="/trips"
                        sx={{
                            fontFamily: HEADING_FONT,
                            fontWeight: 850,
                            fontSize: "1.9rem",
                            lineHeight: 1,
                            color: "inherit",
                            textDecoration: "none",
                        }}
                    >
                        logbook
                    </Typography>
                )}
                <Typography
                    variant="body2"
                    color="text.secondary"
                    noWrap
                    sx={{
                        display: { xs: "none", sm: "block" },
                        ml: "auto",
                        minWidth: 0,
                    }}
                >
                    {user?.name}
                </Typography>
                <Tooltip title="Esci">
                    <IconButton
                        color="inherit"
                        aria-label="Esci"
                        disabled={isPending}
                        onClick={() => logout()}
                        sx={{ ml: { xs: "auto", sm: 0 } }}
                    >
                        <Logout />
                    </IconButton>
                </Tooltip>
            </Box>
            <Outlet />
        </Box>
    );
};
