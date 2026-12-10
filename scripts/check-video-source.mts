// Self-check for the video link parser. Run: node scripts/check-video-source.mts
import assert from "node:assert/strict";
import { formatDuration, parseDuration, parseVideoSource } from "../src/lib/video-source.ts";

const yt = parseVideoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10");
assert.ok(yt.ok && yt.type === "YOUTUBE" && yt.playUrl.endsWith("/embed/dQw4w9WgXcQ"));
assert.ok(parseVideoSource("https://youtu.be/dQw4w9WgXcQ").ok);
assert.ok(parseVideoSource("https://youtube.com/shorts/dQw4w9WgXcQ").ok);

const vimeo = parseVideoSource("https://vimeo.com/76979871");
assert.ok(vimeo.ok && vimeo.type === "VIMEO" && vimeo.playUrl === "https://player.vimeo.com/video/76979871");

const mp4 = parseVideoSource("https://cdn.example.com/clips/a.MP4?token=x");
assert.ok(mp4.ok && mp4.type === "MP4");

for (const bad of [
  "not a url",
  "http://cdn.example.com/a.mp4", // not https
  "https://example.com/page.html", // not a video
  "https://www.youtube.com/watch?v=short", // bad id
  "https://vimeo.com/channels/staff",
]) {
  assert.equal(parseVideoSource(bad).ok, false, bad);
}

assert.equal(parseDuration("2:05"), 125);
assert.equal(parseDuration("1:00:00"), 3600);
assert.equal(parseDuration(""), null);
assert.ok(Number.isNaN(parseDuration("2m")));
assert.equal(formatDuration(3725), "1:02:05");
assert.equal(formatDuration(65), "1:05");

console.log("video-source checks passed");
