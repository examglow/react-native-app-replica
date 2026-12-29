import { defineEventHandler, getQuery, sendRedirect } from "h3";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const code = query.code as string | undefined;
  const error = query.error as string | undefined;
  const state = typeof query.state === "string" ? query.state : "";
  const isMobileRedirect =
    state.startsWith("tiko://") || state.startsWith("exp://") || state.startsWith("exps://");

  const appUrl = process.env.APP_URL ?? "https://react-native-app-replica.onrender.com";
  const redirectUri = `${appUrl}/api/auth/callback`;

  if (error || !code) {
    if (isMobileRedirect) {
      const sep = state.includes("?") ? "&" : "?";
      return sendRedirect(event, `${state}${sep}error=google_denied`, 302);
    }
    return sendRedirect(event, "/signup?error=google_denied", 302);
  }

  try {
    // Exchange code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error("Token exchange failed:", tokenRes.status, errText);
      return sendRedirect(event, "/signup?error=google_failed", 302);
    }

    const tokens = (await tokenRes.json()) as { access_token: string };

    // Get user info
    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return sendRedirect(event, "/signup?error=google_failed", 302);
    }

    const gu = (await userRes.json()) as {
      id: string;
      email: string;
      name: string;
      picture: string;
    };

    const sessionData = {
      userId: `google_${gu.id}`,
      name: gu.name,
      handle: gu.email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 20),
      email: gu.email,
      avatar: gu.picture,
      cover: "",
      bio: "",
      preferences: [],
      onboarded: false,
      fromGoogle: true,
    };

    const encoded = Buffer.from(JSON.stringify(sessionData)).toString("base64");
    if (isMobileRedirect) {
      const sep = state.includes("?") ? "&" : "?";
      return sendRedirect(event, `${state}${sep}session=${encodeURIComponent(encoded)}`, 302);
    }
    return sendRedirect(
      event,
      `/auth/complete?session=${encodeURIComponent(encoded)}`,
      302,
    );
  } catch (err) {
    console.error("Google OAuth error:", err);
    return sendRedirect(event, "/signup?error=google_failed", 302);
  }
});
