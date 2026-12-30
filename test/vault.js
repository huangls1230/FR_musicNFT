const { setup } = require("./setup");
const assert = require("node:assert/strict");

describe("第 23 次课 · 每人一座仓库", () => {
  it("同场多票计一次，跨场同号分开计，未核销不计", async () => {
    const { collection } = await import("../web/collection.mjs");
    const { ticket, a, gate } = await setup();
    const second = (await setup(2)).ticket;
    const mine = [];
    for (const [c, id] of [
      [ticket, 7],
      [ticket, 8],
      [second, 7],
    ]) {
      await c.issue(a.address, id);
      mine.push({ show: { address: await c.getAddress() }, id, used: Number(await c.admittedAt(id)) });
    }
    assert.equal(collection(mine).count, 0);
    for (const [i, c] of [ticket, ticket, second].entries()) {
      const row = mine[i];
      await c.connect(a).present(row.id);
      await c.connect(gate).admit(row.id, a.address, (await c.requests(row.id)).serial);
      row.used = Number(await c.admittedAt(row.id));
      assert.equal(collection(mine).count, [1, 1, 2][i]);
    }
    assert.equal(collection(mine).stubs.length, 3);
    assert.equal(collection([]).count, 0);
  });
});
