import test from "node:test";
import assert from "node:assert/strict";

const root = process.env.VELORA_TEST_URL;
test(
  "guest sessions stay local and cross-origin requests are refused",
  { skip: !root },
  async () => {
    const post = (action, origin = root) =>
      fetch(new URL("/api/workspace", root), {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
    const guest = await post("load");
    assert.equal(guest.status, 200);
    assert.match(guest.headers.get("cache-control"), /no-store/);
    assert.deepEqual(await guest.json(), { owner: null });
    assert.equal((await post("signout", "https://other.invalid")).status, 403);
    assert.equal((await post("unrecognized")).status, 400);
  },
);
