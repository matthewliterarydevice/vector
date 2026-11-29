"use strict";

const NUMBER_PATTERN = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:st|nd|rd|th)?/gi;
const ORDINAL_SUFFIXES = ["th", "st", "nd", "rd"];

function isUnitOrExponent(text, index) {
  const previous = text[index - 1];
  return previous === "^" || Boolean(previous && /[\p{L}_]/u.test(previous));
}

function getNumericPart(token) {
  const ordinal = token.match(/(?:st|nd|rd|th)$/i)?.[0] || "";
  return { numeric: ordinal ? token.slice(0, -ordinal.length) : token, ordinal };
}

function numericValues(text) {
  const values = [];
  for (const match of text.matchAll(NUMBER_PATTERN)) {
    if (isUnitOrExponent(text, match.index)) continue;
    const { numeric } = getNumericPart(match[0]);
    const value = Number(numeric);
    if (Number.isFinite(value)) values.push(value);
  }
  return values;
}

function decimalPlaces(numeric) {
  const [mantissa, exponentText] = numeric.toLowerCase().split("e");
  const decimals = mantissa.split(".")[1]?.length || 0;
  const exponent = Number(exponentText) || 0;
  return Math.min(6, Math.max(0, decimals - exponent));
}

function ordinalSuffix(value) {
  const remainder100 = Math.abs(value) % 100;
  if (remainder100 >= 11 && remainder100 <= 13) return "th";
  return ORDINAL_SUFFIXES[Math.abs(value) % 10] || "th";
}

function nextDecoy(value, precision, displayedValues, usedValues, random) {
  const scale = 10 ** precision;
  for (let attempt = 0; attempt < 32; attempt++) {
    const distance = (1 + Math.floor(random() * 9)) / scale;
    const direction = random() < 0.5 ? -1 : 1;
    const candidate = Math.round((value + direction * distance) * scale) / scale;
    if (!displayedValues.has(candidate) && !usedValues.has(candidate)) return candidate;
  }

  let step = 1;
  while (displayedValues.has(value + step / scale) || usedValues.has(value + step / scale)) step++;
  return value + step / scale;
}

function createClipboardDecoyText(selectedText, displayedTexts, random = Math.random) {
  const displayedValues = new Set(displayedTexts.flatMap(numericValues));
  if (!displayedValues.size) return selectedText;

  const decoys = new Map();
  const usedValues = new Set();
  return selectedText.replace(NUMBER_PATTERN, (token, index) => {
    if (isUnitOrExponent(selectedText, index)) return token;
    const { numeric, ordinal } = getNumericPart(token);
    const value = Number(numeric);
    if (!Number.isFinite(value)) return token;
    if (!decoys.has(value)) {
      const precision = decimalPlaces(numeric);
      const decoy = nextDecoy(value, precision, displayedValues, usedValues, random);
      decoys.set(value, decoy);
      usedValues.add(decoy);
    }

    const decoy = decoys.get(value);
    const formatted = decoy.toFixed(decimalPlaces(numeric));
    const sign = numeric.startsWith("+") && decoy > 0 ? "+" : "";
    return `${sign}${formatted}${ordinal ? ordinalSuffix(decoy) : ""}`;
  });
}

module.exports = { createClipboardDecoyText };
