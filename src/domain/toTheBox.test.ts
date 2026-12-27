import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TTB_ANDROID_PKG,
  TTB_APP_STORE,
  TTB_PLAY_STORE,
  TTB_WEB,
  androidAppIntentUrl,
  androidCanOpenIntent,
  detectToTheBoxBrowser,
  detectToTheBoxTarget,
  planToTheBoxOpen,
  storeUrlFor,
} from "./toTheBox";

const safariIphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const chromeIphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1";
const edgeIphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/120.0.2210.86 Version/17.0 Mobile/15E148 Safari/604.1";
const chromeAndroid =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.144 Mobile Safari/537.36";
const edgeAndroid =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.144 Mobile Safari/537.36 EdgA/120.0.2210.64";
const firefoxAndroid = "Mozilla/5.0 (Android 14; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0";
const safariMac =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const edgeDesktop =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91";

describe("detectToTheBoxTarget", () => {
  it("reconhece Android, iPhone e iPad", () => {
    assert.equal(detectToTheBoxTarget(chromeAndroid), "android");
    assert.equal(detectToTheBoxTarget(safariIphone), "ios");
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)"), "ios");
  });

  it("reconhece iPadOS com user agent de Mac", () => {
    assert.equal(detectToTheBoxTarget(safariMac, "MacIntel", 5), "ios");
  });

  it("trata computador como desktop", () => {
    assert.equal(detectToTheBoxTarget(edgeDesktop, "Win32", 0), "desktop");
    assert.equal(detectToTheBoxTarget(safariMac, "MacIntel", 0), "desktop");
  });
});

describe("detectToTheBoxBrowser", () => {
  it("separa Safari, Chrome e Edge no iPhone e no Android", () => {
    assert.equal(detectToTheBoxBrowser(safariIphone), "safari");
    assert.equal(detectToTheBoxBrowser(chromeIphone), "chrome");
    assert.equal(detectToTheBoxBrowser(edgeIphone), "edge");
    assert.equal(detectToTheBoxBrowser(chromeAndroid), "chrome");
    assert.equal(detectToTheBoxBrowser(edgeAndroid), "edge");
    assert.equal(detectToTheBoxBrowser(edgeDesktop), "edge");
    assert.equal(detectToTheBoxBrowser(safariMac), "safari");
  });
});

describe("androidCanOpenIntent", () => {
  it("usa intent no Chrome e no Edge do Android", () => {
    assert.equal(androidCanOpenIntent(chromeAndroid), true);
    assert.equal(androidCanOpenIntent(edgeAndroid), true);
  });

  it("não usa intent no iPhone nem em navegador Android sem suporte", () => {
    assert.equal(androidCanOpenIntent(safariIphone), false);
    assert.equal(androidCanOpenIntent(chromeIphone), false);
    assert.equal(androidCanOpenIntent(edgeIphone), false);
    assert.equal(androidCanOpenIntent(firefoxAndroid), false);
  });
});

describe("androidAppIntentUrl", () => {
  it("abre o pacote público e usa a loja como fallback", () => {
    const url = androidAppIntentUrl(TTB_PLAY_STORE);
    assert.match(url, /^intent:\/\/#Intent;/);
    assert.match(url, new RegExp(`package=${TTB_ANDROID_PKG}`));
    assert.match(url, /action=android.intent.action.MAIN/);
    assert.match(url, /category=android.intent.category.LAUNCHER/);
    assert.match(url, /S.browser_fallback_url=https%3A%2F%2Fplay.google.com/);
    assert.equal(url.includes("tothebox://"), false);
  });
});

describe("storeUrlFor", () => {
  it("usa as lojas oficiais no Android e no iPhone", () => {
    assert.equal(storeUrlFor("android"), TTB_PLAY_STORE);
    assert.equal(storeUrlFor("ios"), TTB_APP_STORE);
  });
});

describe("planToTheBoxOpen", () => {
  it("no iPhone manda Safari, Chrome e Edge para a App Store, sem intent", () => {
    for (const ua of [safariIphone, chromeIphone, edgeIphone]) {
      const plan = planToTheBoxOpen(ua);
      assert.equal(plan.kind, "fallbacks");
      if (plan.kind !== "fallbacks") return;
      assert.equal(plan.primary, TTB_APP_STORE);
      assert.deepEqual(plan.fallbacks, [TTB_WEB]);
      assert.equal(plan.primary.includes("intent:"), false);
      assert.equal(plan.primary.includes("tothebox://"), false);
    }
  });

  it("no Android manda Chrome e Edge para a intent e depois para a Play Store", () => {
    for (const ua of [chromeAndroid, edgeAndroid]) {
      const plan = planToTheBoxOpen(ua);
      assert.equal(plan.kind, "fallbacks");
      if (plan.kind !== "fallbacks") return;
      assert.match(plan.primary, /^intent:\/\//);
      assert.deepEqual(plan.fallbacks, [TTB_PLAY_STORE, TTB_WEB]);
    }
  });

  it("no Android sem intent abre a Play Store em https", () => {
    const plan = planToTheBoxOpen(firefoxAndroid);
    assert.equal(plan.kind, "fallbacks");
    if (plan.kind !== "fallbacks") return;
    assert.equal(plan.primary, TTB_PLAY_STORE);
    assert.deepEqual(plan.fallbacks, [TTB_WEB]);
  });

  it("no computador abre o login web", () => {
    assert.deepEqual(planToTheBoxOpen(safariMac, "MacIntel", 0), { kind: "tab", url: TTB_WEB });
    assert.deepEqual(planToTheBoxOpen(edgeDesktop, "Win32", 0), { kind: "tab", url: TTB_WEB });
  });
});
