import { test } from "node:test";
import assert from "node:assert/strict";
import { playRequest, youtubeEmbedUrl } from "./play.ts";

test("play requests keep only a checked YouTube id and bounded fields", () => {
  assert.deepEqual(playRequest({ provider: "youtube", id: "vBta1im1BqI", start: 12.9, portrait: true, title: "Fractions" }), { provider: "youtube", id: "vBta1im1BqI", start: 12, portrait: true, title: "Fractions" });
  for (const bad of [null, "x", { provider: "vimeo", id: "vBta1im1BqI" }, { provider: "youtube", id: "short" }, { provider: "youtube", id: "vBta1im1BqI&x=1" }, { provider: "youtube", id: "../../evil1" }])
    assert.equal(playRequest(bad), undefined, JSON.stringify(bad));
  assert.equal(playRequest({ provider: "youtube", id: "vBta1im1BqI", start: -5 })!.start, 0);
  assert.equal(playRequest({ provider: "youtube", id: "vBta1im1BqI", start: Infinity })!.start, 0);
  assert.equal(playRequest({ provider: "youtube", id: "vBta1im1BqI", start: 1e9 })!.start, 86400);
  assert.equal(playRequest({ provider: "youtube", id: "vBta1im1BqI", portrait: "yes" })!.portrait, false);
});

test("the embed URL is the privacy-enhanced player and carries the start time", () => {
  assert.equal(youtubeEmbedUrl(playRequest({ provider: "youtube", id: "vBta1im1BqI", start: 30 })!), "https://www.youtube-nocookie.com/embed/vBta1im1BqI?autoplay=1&rel=0&playsinline=1&start=30");
  assert.doesNotMatch(youtubeEmbedUrl(playRequest({ provider: "youtube", id: "vBta1im1BqI" })!), /start=/);
});
