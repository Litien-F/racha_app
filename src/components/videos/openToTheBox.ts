import { planToTheBoxOpen } from "@/domain/toTheBox";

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
  const plan = planToTheBoxOpen(
    navigator.userAgent || "",
    navigator.platform || "",
    navigator.maxTouchPoints || 0,
  );

  if (plan.kind === "tab") {
    window.open(plan.url, "_blank", "noopener,noreferrer");
    return;
  }

  openWithFallbacks(plan.primary, plan.fallbacks, plan.waitMs);
}
