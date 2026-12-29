import { SESSION_KEY } from "./api";

function getUserId(): string {
  try {
    if (typeof window === "undefined") return "";
    const s = localStorage.getItem(SESSION_KEY);
    return s ? (JSON.parse(s) as { userId: string }).userId : "";
  } catch {
    return "";
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buf = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buf);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch {
    return null;
  }
}

export async function subscribeToPush(requestPermission = false): Promise<{
  ok: boolean;
  permission: NotificationPermission | "unsupported";
}> {
  if (!isPushSupported()) return { ok: false, permission: "unsupported" };
  const userId = getUserId();
  if (!userId) return { ok: false, permission: Notification.permission };

  let perm = Notification.permission;
  if (perm === "default" && requestPermission) {
    perm = await Notification.requestPermission();
  }
  if (perm !== "granted") return { ok: false, permission: perm };

  const reg = await registerPushServiceWorker();
  if (!reg) return { ok: false, permission: perm };

  const keyRes = await fetch("/api/push/public-key").catch(() => null);
  const keyJson = (await keyRes?.json().catch(() => null)) as { publicKey?: string } | null;
  if (!keyJson?.publicKey) return { ok: false, permission: perm };

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyJson.publicKey),
    });
  }

  await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-user-id": userId },
    body: JSON.stringify(sub.toJSON()),
  }).catch(() => {});

  return { ok: true, permission: perm };
}

export async function unsubscribeFromPush(): Promise<void> {
  if (!isPushSupported()) return;
  const userId = getUserId();
  try {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch {
    // ignore
  }
}
