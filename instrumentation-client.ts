// Error monitoring stays off until NEXT_PUBLIC_SENTRY_DSN is set in Vercel.
// Sentry is deferred until idle / post-boot so main-thread startup remains untouched.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && typeof window !== "undefined") {
  const initSentry = () => {
    import("@sentry/nextjs").then((Sentry) => Sentry.init({ dsn, tracesSampleRate: 0 }));
  };

  const idleApi = window as Window & {
    requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
  };

  if (typeof idleApi.requestIdleCallback === "function") {
    idleApi.requestIdleCallback(initSentry, { timeout: 3000 });
  } else {
    window.setTimeout(initSentry, 3000);
  }
}
