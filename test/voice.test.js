import test from 'node:test';
import assert from 'node:assert/strict';
import { Voice } from '../public/js/voice/voice.js';

function rig() {
  const recs = []; const got = [];
  globalThis.SpeechRecognition = class { constructor() { recs.push(this); } start() { this.onstart(); } abort() { this.onend(); } stop() { this.onend(); } };
  const v = new Voice({ onCommand: (c) => got.push(c.type), onHear() {}, onState() {} });
  v.start();
  let i = 0;
  const hear = (text, isFinal = true, same = false) => { if (!same) i++; const r = Object.assign([{ transcript: text }], { isFinal }); const results = []; results[i] = r; recs.at(-1).onresult({ resultIndex: i, results }); };
  return { v, hear, got, recs };
}

test('voice: stop acts on the interim result and only once', () => {
  const { hear, got } = rig();
  hear('stop', false); hear('stop', true, true); hear('slower');
  assert.deepEqual(got, ['stop', 'nudge']);
});

test('voice: while the app talks only "stop" gets through, and it does not obey itself', async () => {
  const { v, hear, got } = rig(); let end;
  v.tts = { speak: () => new Promise((r) => { end = r; }), stop() {} };
  const talking = v.say('Looping bars 2 to 3. Try it slower.');
  hear('slower'); assert.deepEqual(got, []);
  hear('stop'); assert.deepEqual(got, ['stop']);
  end(); await talking;
  assert.ok(v.deafUntil - performance.now() <= 351, 'hearing returns promptly');
  v.deafUntil = 0;
  hear('looping bars 2 to 3'); assert.deepEqual(got, ['stop'], 'late echo ignored');
  hear('slower'); assert.deepEqual(got, ['stop', 'nudge']);
});

test('voice: picks itself up when the browser ends recognition, and stays off when asked', async () => {
  const { v, recs, hear, got } = rig();
  recs[0].onend(); await new Promise((r) => setTimeout(r, 320));
  assert.equal(recs.length, 2);
  hear('play'); assert.deepEqual(got, ['play']);
  v.stop(); await new Promise((r) => setTimeout(r, 320));
  assert.equal(recs.length, 2);
});

test('voice: if reading aloud was turned off, it stays quiet and does not switch to the browser voice', async () => {
  const { v, hear, got } = rig(); let spoken = 0; let asked = 0;
  globalThis.speechSynthesis = { speak() { spoken++; }, cancel() {}, speaking: false };
  v.tts = { speak: async () => { asked++; throw { code: 'not_granted' }; }, stop: async () => { throw { code: 'not_granted' }; } };
  await v.say('One.'); await v.say('Two.'); v.hush();
  assert.equal(spoken, 0); assert.equal(asked, 1);
  hear('play'); assert.deepEqual(got, ['play']);
  delete globalThis.speechSynthesis;
});
