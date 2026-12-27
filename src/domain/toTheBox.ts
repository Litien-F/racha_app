export const TTB_WEB = "https://prod-tothebox.softbuilder.com.br/login/";
export const TTB_ANDROID_PKG = "br.com.softbuilder.tothebox";
export const TTB_IOS_APP_ID = "6467260678";
export const TTB_PLAY_STORE = `https://play.google.com/store/apps/details?id=${TTB_ANDROID_PKG}`;
export const TTB_APP_STORE = `https://apps.apple.com/br/app/to-the-box/id${TTB_IOS_APP_ID}`;

export type ToTheBoxTarget = "android" | "ios" | "desktop";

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

export function androidAppIntentUrl(fallbackUrl: string): string {
  const fallback = encodeURIComponent(fallbackUrl);
  return `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;launchFlags=0x10000000;package=${TTB_ANDROID_PKG};S.browser_fallback_url=${fallback};end`;
}

export function storeUrlFor(target: Exclude<ToTheBoxTarget, "desktop">): string {
  return target === "android" ? TTB_PLAY_STORE : TTB_APP_STORE;
}
