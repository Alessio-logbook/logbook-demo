import type { I18nProvider } from "@refinedev/core";

// Traduzioni dei testi predefiniti di Refine. I testi dell'app sono già in italiano.
const IT: Record<string, string> = {
    "pages.login.title": "Accedi a logbook",
    "pages.login.fields.email": "Email",
    "pages.login.fields.password": "Password",
    "pages.login.signin": "Accedi",
    "pages.login.signup": "Registrati",
    "pages.login.buttons.noAccount": "Non hai un account?",
    "pages.login.errors.requiredEmail": "Inserisci l'email",
    "pages.login.errors.validEmail": "Indirizzo email non valido",
    "pages.login.errors.requiredPassword": "Inserisci la password",
    "pages.register.title": "Crea il tuo account",
    "pages.register.email": "Email",
    "pages.register.fields.email": "Email",
    "pages.register.fields.password": "Password",
    "pages.register.signup": "Registrati",
    "pages.register.buttons.submit": "Registrati",
    "pages.register.buttons.haveAccount": "Hai già un account?",
    "pages.register.signin": "Accedi",
    "pages.register.errors.requiredEmail": "Inserisci l'email",
    "pages.register.errors.validEmail": "Indirizzo email non valido",
    "pages.register.errors.requiredPassword": "Inserisci la password",
    "pages.error.404": "Pagina non trovata.",
    "pages.error.backHome": "Torna ai viaggi",
    "notifications.success": "Operazione riuscita",
    "notifications.createSuccess": "Creazione completata",
    "notifications.editSuccess": "Modifiche salvate",
    "notifications.deleteSuccess": "Eliminazione completata",
    "notifications.createError": "Creazione non riuscita",
    "notifications.editError": "Salvataggio non riuscito",
    "notifications.deleteError": "Eliminazione non riuscita",
};

export const i18nProvider: I18nProvider = {
    translate: (key, options, defaultMessage) =>
        IT[key] ??
        defaultMessage ??
        (typeof options === "string" ? options : key),
    changeLocale: () => Promise.resolve(),
    getLocale: () => "it",
};
