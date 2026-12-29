import { defineEventHandler, getQuery, sendRedirect } from "h3";

export default defineEventHandler((event) => {
  const query = getQuery(event);
  const mobileRedirect = typeof query.redirect === "string" ? query.redirect : "";
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const appUrl = process.env.APP_URL ?? "https://react-native-app-replica.onrender.com";
  const redirectUri = `${appUrl}/api/auth/callback`;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
  });

  if (
    mobileRedirect &&
    (mobileRedirect.startsWith("tiko://") ||
      mobileRedirect.startsWith("exp://") ||
      mobileRedirect.startsWith("exps://"))
  ) {
    params.set("state", mobileRedirect);
  }

  return sendRedirect(
    event,
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
    302,
  );
});
