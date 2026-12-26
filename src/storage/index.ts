import { cupSchema } from "../shared/cup";
import { openDB } from "idb";
import { z } from "zod";
import { games } from "../games";
import type { Run } from "../core/rules";

const uint = z.int().min(0).max(4294967295);
const gameId = z.string().regex(/^G\d\d$/);
const run = z
  .strictObject({
    id: gameId,
    mode: z.literal([0, 1, 2]),
    players: uint.min(1).max(8),
    level: uint.min(1).max(500),
    steps: uint,
    score: z.number().min(0).max(Number.MAX_SAFE_INTEGER),
    seed: uint,
    data: z.unknown(),
  })
  .refine((s) => {
    const g = games.find((g) => g.id === s.id);
    return (
      s.id !== "G54" &&
      !!g &&
      s.players >= (g.min ?? 1) &&
      s.players <= (g.max ?? 1) &&
      s.level <= (g.levels ?? 1) &&
      g.valid(s.data, s)
    );
  });
const profileSchema = z
  .strictObject({
    cup: cupSchema.optional(),
    gallery: z
      .array(
        run.refine(
          (s) =>
            games.some((g) => g.id === s.id && g.creative) &&
            (s.id !== "G57" || !!(s.data as { proof?: number[] } | null)?.proof?.length),
        ),
      )
      .max(100)
      .optional(),
    decor: z.array(z.int().min(0).max(2)).max(6).optional(),
    name: z.string().min(1).max(16),
    cat: uint.max(7),
    lang: z.boolean(),
    sound: z.boolean(),
    music: z.boolean(),
    reduced: z.boolean(),
    fav: z.array(gameId).max(58),
    stars: z.array(z.string().regex(/^G\d\d-\d{1,3}$/)).max(5000),
    best: z.record(z.string().regex(/^G\d\d-\d-\d-\d{1,3}$/), z.number().nonnegative()),
    saves: z.record(z.string().regex(/^G\d\d-\d-\d$/), run),
    last: z.string().max(15),
  })
  .refine(
    (p) =>
      Object.entries(p.saves).every(([k, s]) => k === slot(s)) && new Set(p.stars).size === p.stars.length,
  );
export type Profile = z.infer<typeof profileSchema>;
export function profile(name = "", cat = 0): Profile {
  return {
    name,
    cat,
    lang: false,
    sound: true,
    music: false,
    reduced: false,
    fav: [],
    stars: [],
    best: {},
    saves: {},
    last: "",
  };
}
export const slot = ({ id, mode, players }: Pick<Run, "id" | "mode" | "players">) =>
  [id, mode, players].join("-");
export const record = (r: Run) => `${slot(r)}-${r.level}`;
export type Rules = {
  pin: string;
  hidden: string[];
  limit: number;
  mute: boolean;
  still: boolean;
  time: Record<string, { day: string; used: number; extra: number }>;
};
export type Store = { v: 2; people: Record<string, Profile>; rules: Rules };
export function empty(): Store {
  return { v: 2, people: {}, rules: { pin: "", hidden: [], mute: false, still: false, limit: 0, time: {} } };
}
export function migrate(raw: unknown): Store {
  if (raw === undefined) return empty();
  const source = z
    .object({
      v: z.literal([1, 2]),
      people: z.record(z.string().uuid(), z.unknown()),
      rules: z.unknown().optional(),
    })
    .parse(raw);
  const people = Object.fromEntries(
    Object.entries(source.people).map(([k, p]) => [
      k,
      profileSchema.parse(source.v === 1 ? { ...profile(), ...(p as object) } : p),
    ]),
  );
  const rules = z
    .strictObject({
      pin: z.string().max(128),
      hidden: z.array(gameId).max(58),
      limit: uint.max(1440),
      mute: z.boolean(),
      still: z.boolean(),
      time: z.record(z.string(), z.object({ day: z.string(), used: uint, extra: uint })),
    })
    .parse(source.v === 1 ? empty().rules : source.rules);
  return { v: 2, people, rules };
}
export function backup(person: Profile) {
  return JSON.stringify({ v: 2, profile: person });
}
export function restore(raw: string) {
  if (new Blob([raw]).size > 10485760) throw Error();
  const x = z.strictObject({ v: z.literal([1, 2]), profile: z.unknown() }).parse(JSON.parse(raw));
  return profileSchema.parse(x.v === 1 ? { ...profile(), ...(x.profile as object) } : x.profile);
}
export async function connect() {
  const db = await openDB("milion-kocek", 1, {
    upgrade(db) {
      db.createObjectStore("local");
    },
  });
  const tx = db.transaction("local", "readwrite");
  const initial = migrate(await tx.store.get("data"));
  await tx.store.put(initial, "data");
  await tx.done;
  async function write(s: Store) {
    const transaction = db.transaction("local", "readwrite");
    const saved = transaction.store.put(s, "data");
    // All requests are queued. Commit now even if a reload preempts the success event.
    transaction.commit?.();
    await Promise.all([saved, transaction.done]);
  }
  return { initial, write };
}
export async function hash(pin: string, salt = crypto.randomUUID() as string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", iterations: 310000, salt: enc.encode(salt) },
    key,
    256,
  );
  return `${salt}.${btoa(String.fromCharCode(...new Uint8Array(bits)))}`;
}
export function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function clock(r: Rules, key: string, date = today()) {
  const c = r.time[key];
  return c && c.day >= date ? c : { day: date, used: 0, extra: 0 };
}
