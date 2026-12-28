import { createServerFileRoute } from "@tanstack/react-start/server";

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const APP_URL = process.env.APP_URL ?? "https://react-native-app-replica.onrender.com";
const REDIRECT_URI = `${APP_URL}/api/auth/callback`;

export const ServerRoute = createServerFileRoute("/api/auth/callback").methods({
  GET: async ({ request }) => {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const error = url.searchParams.get("error");

    if (error || !code) {
      return new Response(null, {
        status: 302,
        headers: { Location: "/signup?error=google_denied" },
      });
    }

    try {
      // Exchange code for tokens
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: REDIRECT_URI,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenRes.ok) {
        throw new Error(`Token exchange failed: ${tokenRes.status}`);
      }

      const tokens = await tokenRes.json() as { access_token: string; id_token?: string };

      // Get user info from Google
      const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });

      if (!userRes.ok) {
        throw new Error(`Userinfo failed: ${userRes.status}`);
      }

      const googleUser = await userRes.json() as {
        id: string;
        email: string;
        name: string;
        picture: string;
        given_name: string;
      };

      // Build a session object and pass it to the client via URL param
      // The client reads this, saves to localStorage, and redirects to onboarding
      const sessionData = {
        userId: `google_${googleUser.id}`,
        name: googleUser.name,
        handle: googleUser.email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "_"),
        email: googleUser.email,
        avatar: googleUser.picture,
        cover: "",
        bio: "",
        preferences: [],
        onboarded: false,
        fromGoogle: true,
      };

      // Encode as base64 URL param so the client can read it
      const encoded = btoa(JSON.stringify(sessionData));

      return new Response(null, {
        status: 302,
        headers: {
          Location: `/auth/complete?session=${encodeURIComponent(encoded)}`,
        },
      });
    } catch (err) {
      console.error("Google OAuth callback error:", err);
      return new Response(null, {
        status: 302,
        headers: { Location: "/signup?error=google_failed" },
      });
    }
  },
});
