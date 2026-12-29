import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useNavigate,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/auth";
import { StoreProvider } from "@/lib/store";
import { UploadProvider } from "@/lib/upload";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Tiko — Watch AI Videos" },
      { name: "description", content: "Watch AI-generated videos. Discover, create and share." },
      { name: "author", content: "Tiko" },
      // PWA
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Tiko" },
      { name: "application-name", content: "Tiko" },
      { name: "theme-color", content: "#000000" },
      { name: "msapplication-TileColor", content: "#000000" },
      { name: "msapplication-TileImage", content: "/logo.png?v=2" },
      // OG
      { property: "og:title", content: "Tiko — Watch AI Videos" },
      { property: "og:description", content: "Watch AI-generated videos. Discover, create and share." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/logo.png?v=2" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Tiko — Watch AI Videos" },
      { name: "twitter:image", content: "/logo.png?v=2" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Favicon — use logo.png as the main icon
      { rel: "icon", href: "/logo.png?v=2", type: "image/png" },
      { rel: "shortcut icon", href: "/logo.png?v=2", type: "image/png" },
      // Apple PWA icons
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2" },
      { rel: "apple-touch-icon", sizes: "192x192", href: "/icon-192.png?v=2" },
      { rel: "apple-touch-icon", sizes: "512x512", href: "/icon-512.png?v=2" },
      // PWA manifest
      { rel: "manifest", href: "/manifest.json?v=2" },
      // Fonts
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" style={{ background: "#000" }}>
      <head>
        <HeadContent />
      </head>
      <body style={{ background: "#000", margin: 0 }}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const PUBLIC_PATHS = new Set(["/signup", "/signin", "/auth/complete", "/terms", "/privacy"]);
const ONBOARDING_PATHS = new Set(["/onboarding", "/setup-profile"]);

function AuthSplash() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
      <img
        src="/logo.png?v=2"
        alt="Tiko"
        className="size-16 rounded-2xl object-cover"
      />
    </div>
  );
}

/** Requires an account before any app page is visible; auto-redirects to /signup or /onboarding. */
function AuthGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const isPublic = PUBLIC_PATHS.has(pathname);
  const isOnboarding = ONBOARDING_PATHS.has(pathname);

  useEffect(() => {
    if (auth.loading || isPublic) return;
    if (!auth.user) {
      void navigate({ to: "/signup", replace: true });
    } else if (!auth.user.onboarded && !isOnboarding) {
      void navigate({ to: "/onboarding", replace: true });
    }
  }, [auth.loading, auth.user, isPublic, isOnboarding, navigate]);

  // Allow public auth/legal pages immediately
  if (isPublic) return <>{children}</>;

  // While checking session or redirecting unauthenticated / un-onboarded users, hide all app content
  if (auth.loading || !auth.user || (!auth.user.onboarded && !isOnboarding)) {
    return <AuthSplash />;
  }

  return <>{children}</>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider>
        <StoreProvider>
          <UploadProvider>
            <AuthGate>
              <Outlet />
            </AuthGate>
            <Toaster
              position="bottom-center"
              offset={84}
              duration={2000}
              toastOptions={{
                style: {
                  background: "rgba(255, 255, 255, 0.94)",
                  color: "#09090b",
                  border: "none",
                  borderRadius: "9999px",
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 500,
                  width: "fit-content",
                  margin: "0 auto",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
                },
              }}
            />
          </UploadProvider>
        </StoreProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
