import test from 'node:test';
import assert from 'node:assert/strict';
import { poseAt, poses } from '../Project/Scenes/regular-poses.mjs';
test('12 regulars have 60 distinct, continuous local poses', () => {
  assert.equal(Object.keys(poses).length, 12);
  const unique = new Set();
  for (const [name, frames] of Object.entries(poses)) {
    assert.equal(frames.length, 5);
    for (let i = 0; i < 5; i++) {
      unique.add(JSON.stringify(frames[i]));
      assert.deepEqual(poseAt(name, i), frames[i]);
      const before = poseAt(name, i + 1 - 1e-6);
      assert(before.every((v, k) => Math.abs(v - frames[(i + 1) % 5][k]) < 1e-7));
    }
  }
  assert.equal(unique.size, 60);
});
