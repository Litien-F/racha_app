import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TTB_ANDROID_PKG,
  TTB_APP_STORE,
  TTB_PLAY_STORE,
  androidAppIntentUrl,
  detectToTheBoxTarget,
  storeUrlFor,
} from "./toTheBox";

describe("detectToTheBoxTarget", () => {
  it("reconhece Android, iPhone e iPad", () => {
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (Linux; Android 14; Pixel)"), "android");
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), "ios");
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)"), "ios");
  });

  it("reconhece iPadOS com user agent de Mac", () => {
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5), "ios");
  });

  it("trata computador como desktop", () => {
    assert.equal(detectToTheBoxTarget("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Win32", 0), "desktop");
  });
});

describe("androidAppIntentUrl", () => {
  it("abre o pacote público e usa a loja como fallback", () => {
    const url = androidAppIntentUrl(TTB_PLAY_STORE);
    assert.match(url, /^intent:#Intent;/);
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
