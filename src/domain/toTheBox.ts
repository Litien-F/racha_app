export const TTB_WEB = "https://prod-tothebox.softbuilder.com.br/login/";
export const TTB_ANDROID_PKG = "br.com.softbuilder.tothebox";
export const TTB_IOS_APP_ID = "6467260678";
export const TTB_PLAY_STORE = `https://play.google.com/store/apps/details?id=${TTB_ANDROID_PKG}`;
export const TTB_APP_STORE = `https://apps.apple.com/br/app/to-the-box/id${TTB_IOS_APP_ID}`;

export type ToTheBoxTarget = "android" | "ios" | "desktop";
export type ToTheBoxBrowser = "safari" | "chrome" | "edge" | "other";

export type ToTheBoxOpenPlan =
  | { kind: "tab"; url: string }
  | { kind: "fallbacks"; primary: string; fallbacks: string[]; waitMs: number };

export function detectToTheBoxTarget(
  userAgent: string,
  platform = "",
  maxTouchPoints = 0,
): ToTheBoxTarget {
  if (/Android/i.test(userAgent)) return "android";
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  // iPadOS 13+ pode se apresentar como Mac.
  if (platform === "MacIntel" && maxTouchPoints > 1) return "ios";
  return "desktop";
}

export function detectToTheBoxBrowser(userAgent: string): ToTheBoxBrowser {
  // Edge e Chrome incluem "Safari" no user agent. A ordem evita classificar os dois como Safari.
  if (/EdgA\/|EdgiOS\/|Edg\//i.test(userAgent)) return "edge";
  if (/CriOS\/|Chrome\/|Chromium\//i.test(userAgent)) return "chrome";
  if (/Safari\//i.test(userAgent)) return "safari";
  return "other";
}

export function androidCanOpenIntent(userAgent: string): boolean {
  // intent: é do Android. No iPhone, Safari, Chrome e Edge usam o motor do sistema e não entendem intent:.
  // No Android, Chrome e Edge (Chromium) entendem. Outros navegadores vão direto à Play Store em https.
  return /Android/i.test(userAgent) && /EdgA\/|Chrome\/|SamsungBrowser\//i.test(userAgent);
}

export function androidAppIntentUrl(fallbackUrl: string): string {
  const fallback = encodeURIComponent(fallbackUrl);
  return `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;launchFlags=0x10000000;package=${TTB_ANDROID_PKG};S.browser_fallback_url=${fallback};end`;
}

export function storeUrlFor(target: Exclude<ToTheBoxTarget, "desktop">): string {
  return target === "android" ? TTB_PLAY_STORE : TTB_APP_STORE;
}

export function planToTheBoxOpen(
  userAgent: string,
  platform = "",
  maxTouchPoints = 0,
): ToTheBoxOpenPlan {
  const target = detectToTheBoxTarget(userAgent, platform, maxTouchPoints);

  if (target === "desktop") {
    return { kind: "tab", url: TTB_WEB };
  }

  if (target === "ios") {
    // Safari, Chrome e Edge no iPhone abrem a App Store. Não há esquema público confirmado.
    // A espera é maior porque o Safari pode mostrar o pedido para abrir a App Store.
    return { kind: "fallbacks", primary: TTB_APP_STORE, fallbacks: [TTB_WEB], waitMs: 2800 };
  }

  if (androidCanOpenIntent(userAgent)) {
    return {
      kind: "fallbacks",
      primary: androidAppIntentUrl(TTB_PLAY_STORE),
      fallbacks: [TTB_PLAY_STORE, TTB_WEB],
      waitMs: 1600,
    };
  }

  return { kind: "fallbacks", primary: TTB_PLAY_STORE, fallbacks: [TTB_WEB], waitMs: 1600 };
}
