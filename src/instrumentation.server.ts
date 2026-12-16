import * as Sentry from "@sentry/sveltekit";

Sentry.init({
  dsn: "https://0bdb7451b1a63896d8ad474472bac298@o4512572373991424.ingest.us.sentry.io/4512612230037504",

  environment: process.env.VERCEL_ENV ?? "development",
  // Only production and preview deployments report; local dev stays quiet
  enabled: process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview",
  tracesSampleRate: 1.0,

  // Turns off collection of data that could identify users. Adjust per category:
  // https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
  dataCollection: {
    userInfo: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    httpBodies: [],
    httpHeaders: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    cookies: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  },
  // uncomment the line below to enable Spotlight (https://cli.sentry.dev/commands/local/)
  // spotlight: import.meta.env.DEV,
});
