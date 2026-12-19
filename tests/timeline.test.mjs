import test from "node:test";
import assert from "node:assert/strict";
import { DURATION_MS, CHAPTERS, evaluateStory } from "../src/timeline.js";

test("Act 1 starts healthy with steady 1x extraction", () => {
  const s = evaluateStory(5000);
  assert.equal(s.chapterIndex, 0);
  assert.ok(s.capability >= 90);
  assert.equal(s.rate, 1);
  assert.equal(s.pcState, "healthy");
});

test("Act 2 ramps extraction to 10x while capability drops", () => {
  const s = evaluateStory(38000);
  assert.equal(s.chapterIndex, 1);
  assert.ok(s.rate >= 9);
  assert.ok(s.capability < 40);
});

test("Act 3 collapses to 0% capability and stalls at 11 eggs", () => {
  const s = evaluateStory(54000);
  assert.equal(s.chapterIndex, 2);
  assert.equal(s.capability, 0);
  assert.equal(s.eggs, 11);
  assert.equal(s.rate, 0);
  assert.equal(s.pcState, "danger");
});

test("Act 4 restores capability and compounds past the short-term spike", () => {
  const s = evaluateStory(76000);
  assert.equal(s.chapterIndex, 3);
  assert.ok(s.capability >= 90);
  assert.ok(s.eggs > 20);
  assert.equal(s.rate, 1);
});

test("Act 5 comparison shows thriving lasting yield", () => {
  const s = evaluateStory(DURATION_MS);
  assert.equal(s.chapterIndex, 4);
  assert.equal(s.capability, 96);
  assert.ok(s.eggs >= 38);
  assert.equal(s.compareMix, 1);
  assert.equal(CHAPTERS.length, 5);
});
