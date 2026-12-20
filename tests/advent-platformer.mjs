import assert from "node:assert/strict";
import {PlatformWorld} from "../games/advent/platformer/engine.mjs";
import {worlds} from "../games/advent/platformer/worlds.mjs";

for (const map of worlds) {
  const game = new PlatformWorld(map);
  for (let frame = 0; frame < 8000 && !game.finished; frame++) {
    const {x,y,ground} = game.player;
    const edge = ground && ground.x + ground.w - x < 35 && x < map.width - 130;
    const ledge = game.platforms.some(p => p !== ground && p.y < y - 20 &&
      p.x > x && p.x - x < 70 && map.items.some(g => !game.gifts.has(g) && g.x > p.x && g.x < p.x + p.w));
    const obstacle = [...game.enemies(), ...game.crates()].some(e =>
      e.x > x && e.x - x < 82 && Math.abs(e.y - y) < 15);
    game.step(1/120, {right:true,left:false,jump:Boolean(ground && (edge || ledge || obstacle))});
  }
  assert.ok(game.finished, map.name);
  assert.equal(game.gifts.size, map.items.length);

  const retry = new PlatformWorld(map);
  Object.assign(retry.player,map.check);
  retry.step(1/120,{right:false,left:false,jump:false});
  assert.equal(retry.checkpoint,map.check);
  retry.gifts.add(map.items[0]);
  const collected = retry.gifts.size;
  retry.damage();
  assert.equal(retry.player.x,map.check.x);
  assert.equal(retry.gifts.size,collected);
  assert.equal(retry.lives,2);
  retry.damage();
  retry.damage();
  assert.equal(retry.player.x,map.start.x);
  assert.equal(retry.gifts.size,0);
  assert.equal(retry.lives,3);
  assert.equal(retry.map,map);
}
