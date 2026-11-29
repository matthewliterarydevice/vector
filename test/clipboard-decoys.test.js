"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { createClipboardDecoyText } = require("../clipboard-decoys");

test("copied prompt and choices use different decoys while repeated values stay consistent", () => {
  const displayed = [
    "A 3 kg cart moves at 5 m/s.",
    "Choices: 3 m/s, 4 m/s, 8 m/s.",
  ];
  const copied = createClipboardDecoyText("A 3 kg cart moves at 5 m/s. 3 m/s", displayed, () => 0.5);
  const copiedNumbers = [...copied.matchAll(/\d+(?:\.\d+)?/g)].map(match => Number(match[0]));

  assert.notEqual(copiedNumbers[0], 3);
  assert.notEqual(copiedNumbers[1], 5);
  assert.equal(copiedNumbers[0], copiedNumbers[2]);
  assert.ok(copiedNumbers.every(value => ![3, 5, 4, 8].includes(value)));
});

test("each copy can produce new decoys without changing units or exponents", () => {
  const displayed = ["An object accelerates at 2 m/s^2 for 3 s."];
  const firstCopy = createClipboardDecoyText(displayed[0], displayed, () => 0.1);
  const secondCopy = createClipboardDecoyText(displayed[0], displayed, () => 0.9);

  assert.notEqual(firstCopy, secondCopy);
  assert.match(firstCopy, /m\/s\^2/);
  assert.match(secondCopy, /m\/s\^2/);
  assert.doesNotMatch(firstCopy, /accelerates at 2 /);
  assert.doesNotMatch(firstCopy, /for 3 s/);
});

test("ordinal numbers retain a grammatical suffix when copied", () => {
  const displayed = ["A string vibrates in its 2nd harmonic."];
  const copied = createClipboardDecoyText(displayed[0], displayed, () => 0.5);

  assert.match(copied, /in its \d+(?:st|nd|rd|th) harmonic/);
  assert.doesNotMatch(copied, /2nd harmonic/);
});
