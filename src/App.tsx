import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import { ThemeProvider } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { Authenticated, Refine } from "@refinedev/core";
import {
    AuthPage,
    ErrorComponent,
    RefineSnackbarProvider,
} from "@refinedev/mui";
import routerProvider from "@refinedev/react-router";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";
import { Layout } from "./components/layout";
import { InviteNotice, InvitePage } from "./pages/invite";
import { TripList } from "./pages/trips/list";
import { TripShow } from "./pages/trips/show";
import authProvider from "./providers/auth";
import { dataProvider } from "./providers/data";
import { i18nProvider } from "./providers/i18n";
import { useNotificationProvider } from "./providers/notification";
import { queryClient } from "./providers/query-client";
import { createAppTheme } from "./theme";

const theme = createAppTheme();

const authTitle = (
    <Typography variant="h4" component="span" sx={{ fontWeight: 850, fontSize: "3rem" }}>
        logbook
    </Typography>
);

function App() {
    return (
        <BrowserRouter>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <GlobalStyles
                    styles={{ html: { WebkitFontSmoothing: "auto" } }}
                />
                <RefineSnackbarProvider>
                    <Refine
                        dataProvider={dataProvider}
                        authProvider={authProvider}
                        routerProvider={routerProvider}
                        notificationProvider={useNotificationProvider}
                        i18nProvider={i18nProvider}
                        resources={[
                            {
                                name: "trips",
                                list: "/trips",
                                show: "/trips/:id",
                            },
                        ]}
                        options={{
                            disableTelemetry: true,
                            reactQuery: { clientConfig: queryClient },
                        }}
                    >
                        <Routes>
                            <Route path="/invito" element={<InvitePage />} />
                            <Route
                                element={
                                    <Authenticated
                                        key="private"
                                        redirectOnFail="/login"
                                    >
                                        <Layout />
                                    </Authenticated>
                                }
                            >
                                <Route
                                    index
                                    element={<Navigate to="/trips" replace />}
                                />
                                <Route path="/trips" element={<TripList />} />
                                <Route
                                    path="/trips/:id"
                                    element={<TripShow />}
                                />
                                <Route path="*" element={<ErrorComponent />} />
                            </Route>
                            <Route
                                element={
                                    <Authenticated
                                        key="public"
                                        fallback={
                                            <>
                                                <InviteNotice />
                                                <Outlet />
                                            </>
                                        }
                                    >
                                        <Navigate to="/trips" replace />
                                    </Authenticated>
                                }
                            >
                                <Route
                                    path="/login"
                                    element={
                                        <AuthPage
                                            type="login"
                                            title={authTitle}
                                            forgotPasswordLink={false}
                                            rememberMe={false}
                                        />
                                    }
                                />
                                <Route
                                    path="/register"
                                    element={
                                        <AuthPage
                                            type="register"
                                            title={authTitle}
                                        />
                                    }
                                />
                            </Route>
                        </Routes>
                    </Refine>
                </RefineSnackbarProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}

export default App;
