import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { playCorrectAnswerSound } from "../public/cosmetics-fx.js";
import { playSfx, SFX_KINDS } from "../public/sfx.js";

const require = createRequire(import.meta.url);
const { SHOP_ITEMS } = require("../shop-items");

function createStubAudioContext({ state = "running" } = {}) {
  const oscillators = [];
  const buffers = [];
  const filters = [];
  const gains = [];
  let resumed = false;

  const makeParam = initial => ({
    value: initial,
    events: [],
    setValueAtTime(val, time) {
      assert.ok(Number.isFinite(val) && val > 0, `expected positive finite value, got ${val}`);
      assert.ok(Number.isFinite(time) && time >= 0, `expected valid time, got ${time}`);
      this.events.push(["set", val, time]);
    },
    exponentialRampToValueAtTime(val, time) {
      assert.ok(Number.isFinite(val) && val > 0, `expected positive finite ramp value, got ${val}`);
      assert.ok(Number.isFinite(time) && time >= 0, `expected valid ramp time, got ${time}`);
      this.events.push(["ramp", val, time]);
    },
  });

  const ctx = {
    currentTime: 10,
    sampleRate: 44100,
    state,
    destination: { kind: "destination" },
    resume() {
      resumed = true;
      ctx.state = "running";
      return Promise.resolve();
    },
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: makeParam(440),
        connectedTo: null,
        startedAt: null,
        stoppedAt: null,
        connect(target) { this.connectedTo = target; },
        start(t) { this.startedAt = t; },
        stop(t) {
          assert.ok(Number.isFinite(t) && t > (this.startedAt ?? 0), "stop time must follow start time");
          this.stoppedAt = t;
        },
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      const gain = {
        gain: makeParam(1),
        connectedTo: null,
        connect(target) { this.connectedTo = target; },
      };
      gains.push(gain);
      return gain;
    },
    createBiquadFilter() {
      const filter = {
        type: "lowpass",
        frequency: makeParam(1000),
        Q: { value: 1 },
        connectedTo: null,
        connect(target) { this.connectedTo = target; },
      };
      filters.push(filter);
      return filter;
    },
    createBuffer(channels, frameCount, sampleRate) {
      const data = new Float32Array(frameCount);
      return { channels, frameCount, sampleRate, getChannelData: () => data };
    },
    createBufferSource() {
      const src = {
        buffer: null,
        startedAt: null,
        stoppedAt: null,
        connect(target) { this.connectedTo = target; },
        start(t) { this.startedAt = t; },
        stop(t) {
          assert.ok(Number.isFinite(t) && t > (this.startedAt ?? 0), "noise stop must follow start");
          this.stoppedAt = t;
        },
      };
      buffers.push(src);
      return src;
    },
  };

  return {
    ctx,
    oscillators,
    buffers,
    filters,
    gains,
    wasResumed: () => resumed,
  };
}

test("playSfx cleanly synthesizes every registered SFX kind and handles null/unknown safely", () => {
  assert.equal(playSfx(null, "win"), false);

  const nullCheck = createStubAudioContext();
  assert.equal(playSfx(nullCheck.ctx, "not-an-sfx"), false);
  assert.equal(nullCheck.oscillators.length, 0);

  for (const kind of SFX_KINDS) {
    const stub = createStubAudioContext({ state: "suspended" });
    const played = playSfx(stub.ctx, kind, null, { step: 2 });
    assert.equal(played, true, `expected ${kind} to play`);
    assert.equal(stub.wasResumed(), true, `expected ${kind} to resume suspended context`);
    assert.ok(
      stub.oscillators.length + stub.buffers.length > 0,
      `expected ${kind} to schedule at least one oscillator or noise source`,
    );
    for (const osc of stub.oscillators) {
      assert.ok(osc.startedAt !== null && osc.stoppedAt !== null, `${kind}: oscillator must start and stop`);
      assert.ok(osc.connectedTo, `${kind}: oscillator must connect to gain`);
    }
    for (const buf of stub.buffers) {
      assert.ok(buf.startedAt !== null && buf.stoppedAt !== null, `${kind}: buffer source must start and stop`);
      assert.ok(buf.connectedTo, `${kind}: buffer source must connect`);
    }
  }
});

test("playCorrectAnswerSound supports all 8 shop sound cosmetics for self and opponent", () => {
  const soundIds = SHOP_ITEMS.filter(item => item.category === "sound").map(item => item.id);
  assert.equal(soundIds.length, 8);

  for (const id of [null, ...soundIds]) {
    for (const isOpponent of [false, true]) {
      const stub = createStubAudioContext();
      playCorrectAnswerSound(stub.ctx, id, isOpponent);
      assert.ok(stub.oscillators.length >= 2, `${id || "default"} (${isOpponent ? "opp" : "self"}): expected tones`);
      for (const osc of stub.oscillators) {
        assert.ok(osc.startedAt !== null && osc.stoppedAt !== null);
      }
    }
  }
});
