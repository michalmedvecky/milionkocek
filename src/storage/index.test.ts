import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { clock, empty, profile, connect, migrate, restore, backup, hash } from "./index";
it("validates upgrades, rejects future versions and bad backups", async () => {
  const id = crypto.randomUUID(),
    old = { v: 1, people: { [id]: { name: "Mína" } } };
  const current = migrate(old);
  expect(current.people[id]).toEqual(profile("Mína"));
  expect(() => migrate({ ...old, v: 4 })).toThrow();
  expect(() => restore('{"v":99}')).toThrow();
  expect(restore(backup(current.people[id]))).toEqual(profile("Mína"));
  const db = await connect();
  await db.write(current);
  expect((await connect()).initial).toEqual(current);
});
it("rolls forward only", () => {
  const r = empty().rules;
  r.time.a = { day: "2026-10-30", used: 66, extra: 0 };
  expect(clock(r, "a", "2026-10-31").used).toBe(0);
  expect(clock(r, "a", "2026-10-29").used).toBe(66);
});
it("uses a salted PIN", async () => {
  const first = await hash("1357");
  expect(first).not.toEqual(await hash("1357"));
  expect(first).toEqual(await hash("1357", first.split(".")[0]));
});
it("rejects an empty obstacle queue and a track without a completion proof", async () => {
  const { games } = await import("../games");
  const { create } = await import("../core/rules");
  const p = profile("Test");
  const run = create(games[15], 1);
  (run.data as { rows: unknown[] }).rows = [];
  p.saves["G16-1-1"] = run;
  expect(() => restore(backup(p))).toThrow();
  p.saves = {};
  p.gallery = [create(games[56], 1)];
  expect(() => restore(backup(p))).toThrow();
});
