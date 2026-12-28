import { createServerFileRoute } from "@tanstack/react-start/server";

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const APP_URL = process.env.APP_URL ?? "https://react-native-app-replica.onrender.com";
const REDIRECT_URI = `${APP_URL}/api/auth/callback`;

export const ServerRoute = createServerFileRoute("/api/auth/google").methods({
  GET: async () => {
    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "select_account",
    });

    return new Response(null, {
      status: 302,
      headers: {
        Location: `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
      },
    });
  },
});
