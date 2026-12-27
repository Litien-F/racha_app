import {
  TTB_PLAY_STORE,
  TTB_WEB,
  androidAppIntentUrl,
  detectToTheBoxTarget,
  storeUrlFor,
} from "@/domain/toTheBox";

function stillOnPage(left: boolean) {
  return !left && !document.hidden;
}

function watchLeave() {
  const state = { left: false };
  const onHide = () => {
    state.left = true;
  };
  document.addEventListener("visibilitychange", onHide, { once: true });
  window.addEventListener("pagehide", onHide, { once: true });
  return state;
}

function openWithFallbacks(primaryUrl: string, fallbacks: string[], waitMs: number) {
  const state = watchLeave();
  window.location.href = primaryUrl;

  const run = (index: number) => {
    window.setTimeout(() => {
      if (!stillOnPage(state.left) || index >= fallbacks.length) return;
      window.location.href = fallbacks[index];
      run(index + 1);
    }, waitMs);
  };

  run(0);
}

export function openToTheBox() {
  const target = detectToTheBoxTarget(
    navigator.userAgent || "",
    navigator.platform || "",
    navigator.maxTouchPoints || 0,
  );

  if (target === "android") {
    // Sem esquema BROWSABLE público, o Chrome pode recusar a intent.
    // A Play Store mostra Abrir quando o app já está instalado.
    openWithFallbacks(androidAppIntentUrl(TTB_PLAY_STORE), [TTB_PLAY_STORE, TTB_WEB], 1600);
    return;
  }

  if (target === "ios") {
    // Não há esquema de URL público confiável. A App Store mostra Abrir se o app já estiver instalado.
    openWithFallbacks(storeUrlFor("ios"), [TTB_WEB], 1600);
    return;
  }

  window.open(TTB_WEB, "_blank", "noopener,noreferrer");
}
