import assert from 'node:assert/strict';
import { advanceMeteor } from '../src/skyMotion.ts';

for (const [width, height] of [[320, 568], [501, 606], [1440, 900]]) {
  for (const tail of [50, 180]) {
    const atLeft = { x: -10, y: 100, speed: 20, tail };
    assert.equal(advanceMeteor(atLeft, 0, width, height, Math.random), false, '꼬리가 남은 왼쪽 끝에서 재배치 금지');
    const atBottom = { x: 100, y: height + 10, speed: 20, tail };
    assert.equal(advanceMeteor(atBottom, 0, width, height, Math.random), false, '꼬리가 남은 아래 끝에서 재배치 금지');
    for (const randomValue of [.2, .8]) {
      const meteor = { x: -200, y: height + 300, speed: 23, tail };
      assert.equal(advanceMeteor(meteor, 0, width, height, () => randomValue), true);
      assert.ok(meteor.y === -40 || meteor.x === width + 40, '화면 밖에서 재등장');
      let lastWrap = -Infinity, wraps = 0;
      for (let frame = 0; frame < 18_000; frame++) {
        const before = { ...meteor };
        const wrapped = advanceMeteor(meteor, 1 / 30, width, height, () => randomValue);
        if (wrapped) {
          assert.ok(before.x + Math.max(16, tail * .56) < -23 || before.y - Math.max(16, tail * .83) > height + 23, '완전히 사라진 뒤 재배치');
          assert.ok(frame - lastWrap > 30, '가장자리 연속 순간이동 금지');
          lastWrap = frame; wraps++;
        } else {
          assert.ok(Math.abs(meteor.x - before.x + 23 * .56 / 30) < 1e-9);
          assert.ok(Math.abs(meteor.y - before.y - 23 * .83 / 30) < 1e-9);
        }
      }
      assert.ok(wraps > 0);
    }
  }
}
console.log('통과: 원래 등속 이동·꼬리 전체 퇴장·바깥에서 재등장·연속 재배치 없음 (화면 3종, 꼬리 2종, 진입 방향 2종, 각 10분 모의 이동)');
