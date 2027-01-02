import { ScoreChannel } from "../shared/live";
import { raceBest } from "../games/G25";
import { LineReview, type Lines } from "../shared/line";
import { Wish } from "./Wish";
import { sets } from "../games/G50";
import { Tournament } from "./Tournament";
import { eventRun, eventRule, finishRound, rankings, resolveTie, type Cup } from "../shared/cup";
import { Images, Trash2, Trophy, Flower2, Trees, Sprout } from "lucide-react";
import { useEffect, useRef, useState, useLayoutEffect, useContext } from "react";
import { Touches } from "./Touches";
import { instructions } from "./instructions";
import { Demo } from "./Demo";
import {
  ChevronDown,
  CloudCheck,
  CloudDownload,
  Phone,
  Gamepad2,
  Heart,
  House,
  Info,
  LockKeyhole,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Settings,
  Star,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  Zap,
  Leaf,
  Lightbulb,
  Palette,
  Globe,
} from "lucide-react";
import { games } from "../games";
import { empty, clock, profile, slot, record, type Store, type Profile } from "../storage";
import { create, type Mode, type Run, type Text, type Game } from "../core/rules";
import { music, tone, unlock } from "../core/audio";
import { useOffline } from "../core/offline";
import { Modal } from "./Modal";
import { Parents } from "./Parents";

const art = (g: Game) => `/assets/${g.id}.webp`;
const colors = ["#f5bf47", "#7ebcb1", "#e9a293", "#bdafd4", "#aec478", "#ee7e4c", "#80afcc", "#f7e9be"];
function Cat({ i }: { i: number }) {
  return (
    <span className="cat" style={{ background: colors[i] }}>
      <img src="/assets/cat.svg" alt="" style={{ transform: `rotate(${i % 2 ? 7 : -6}deg)` }} />
    </span>
  );
}
const filters = [Gamepad2, Heart, Puzzle, Zap, UsersRound, Leaf, Lightbulb, Palette, Globe];
type Screen =
  | "wish"
  | "gallery"
  | "cup"
  | "profiles"
  | "settings"
  | "parent"
  | "detail"
  | "pause"
  | "help"
  | "awards"
  | "result"
  | "";
export default function App({
  initial,
  write,
  busy,
}: {
  initial: Store;
  write?: (s: Store) => Promise<unknown>;
  busy: boolean;
}) {
  const [db, set] = useState(initial),
    [user, pick] = useState("guest"),
    [guest, guestSet] = useState(profile());
  const [failed, fail] = useState(!write),
    [modal, show] = useState<Screen>(""),
    [category, filter] = useState(0);
  const [gameId, choose] = useState(""),
    [mode, difficulty] = useState<Mode>(1),
    [level, select] = useState(1),
    [players, count] = useState(1);
  const scoreChannel = useRef<((points: number) => void) | null>(null);
  const [previousBest, rememberBest] = useState<number>();
  const [run, play] = useState<Run>(),
    [cat, face] = useState(0),
    [name, rename] = useState(""),
    [instance, reset] = useState(0);
  const [countdown, tick] = useState(0),
    [hidden, hide] = useState(document.hidden);
  const offline = useOffline(),
    p = db.people[user] ?? guest,
    r = db.rules;
  const t: Text = (cs, en) => (p.lang ? en : cs);
  const allowed = games.filter((g) => !r.hidden.includes(g.id));
  const game = allowed.find((g) => g.id === gameId);
  const lesson = game && instructions(game, modal === "detail" || !run ? { mode, players, level } : run, t);
  const fav = (g: Game) => p.fav.includes(g.id);
  const visible = allowed.filter(
    (g) => category === 0 || (category === 1 ? fav(g) : g.cats.includes(category)),
  );
  const saved = p.saves[p.last],
    resumeGame = allowed.find((g) => g.id === saved?.id);
  const pending = p.saves[slot({ id: gameId, mode, players })];
  const reduced = p.reduced || r.still || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sound = p.sound && !r.mute;
  const time = clock(r, user),
    left = r.limit ? r.limit * 60 + time.extra - time.used : Infinity;
  // A second finger can pause a game while the first is still steering or drawing.
  const fingers = useRef(new Map<number, Element>());
  const paused = hidden || !!modal || !!countdown || left <= 0;
  const cupRound = useRef<number | undefined>(undefined);
  const ended = useRef(false),
    lock = useRef(false);
  const labels = [
    t("Všechny", "All games"),
    t("Oblíbené", "Favorites"),
    t("Hlavolamy", "Puzzles"),
    t("Akce", "Action"),
    t("Spolu", "Together"),
    t("Relax", "Relax"),
    t("Přemýšlení", "Thinking"),
    t("Tvoření", "Create"),
    t("Můj svět", "My world"),
  ];
  const modes = game?.variants?.map((v) => t(...v)) ?? [
    t("Pohoda", "Easy"),
    t("Klasika", "Classic"),
    t("Výzva", "Challenge"),
  ];
  const titles = {
    wish: t("Co si přeješ hrát?", "What would you like to play?"),
    gallery: t("Moje galerie", "My gallery"),
    cup: t("Rodinný turnaj", "Family tournament"),
    profiles: t("Kdo hraje?", "Who’s playing?"),
    settings: t("Nastavení", "Settings"),
    parent: t("Pro rodiče", "Parents"),
    detail: game ? t(...game.title) : "",
    pause: left <= 0 ? t("Čas na přestávku", "Time for a break") : t("Pauza", "Paused"),
    result:
      run?.end === "loss"
        ? t("Konec hry", "Game over")
        : run?.end === "draw"
          ? t("Remíza", "Draw")
          : run?.end === "done" && !game?.creative && !["G01", "G34"].includes(run.id)
            ? previousBest !== undefined && run.score > previousBest
              ? t("Nový rekord!", "New best!")
              : t("Konec kola", "Round over")
            : t("Paráda!", "Well done!"),
    help: t("Jak hrát", "How to play"),
    awards: t("Moje hvězdy", "My stars"),
    "": "",
  };
  useEffect(() => {
    document.documentElement.lang = p.lang ? "en" : "cs";
  }, [p.lang]);
  // Queue the IndexedDB transaction before the updated screen is painted.
  // Only the most recent write may mark the current snapshot as saved.
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = main.current;
    if (!node || !write) return;
    let current = true;
    node.setAttribute("aria-busy", "true");
    const complete = (error: boolean) => {
      if (!current) return;
      fail(error);
      node.setAttribute("aria-busy", "false");
    };
    void write(db).then(
      () => complete(false),
      () => complete(true),
    );
    return () => {
      current = false;
    };
  }, [db, write]);
  useEffect(() => {
    const stop = () => {
      lock.current = true;
      music(false);
      tick(0);
      if (run && !ended.current) show("pause");
    };
    const visibility = () => {
      hide(document.hidden);
      if (document.hidden) stop();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !run) return;
      // Suppress the native dialog cancellation for the key that opens it.
      if (e.repeat || !modal) e.preventDefault();
      if (!e.repeat && !modal) stop();
    };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", stop);
    };
  }, [!!run, modal]);
  useEffect(() => {
    lock.current = paused;
    if (paused) {
      for (const [id, el] of fingers.current)
        if (el.isConnected && el.hasPointerCapture(id)) el.releasePointerCapture(id);
      fingers.current.clear();
    }
    if (run && !paused && !ended.current && p.music && !r.mute) {
      if (["G15", "G17"].includes(run.id)) unlock();
      else music(true);
    } else if (paused || !run) music(false);
    return () => music(false);
  }, [!!run, paused, p.music, r.mute]);
  useEffect(() => {
    if (!run || paused || !r.limit) return;
    const interval = window.setInterval(() => {
      if (lock.current) return;
      set((prev) => {
        const c = clock(prev.rules, user);
        return {
          ...prev,
          rules: { ...prev.rules, time: { ...prev.rules.time, [user]: { ...c, used: c.used + 1 } } },
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [!!run, paused, user, r.limit]);
  useEffect(() => {
    if (run && !run.end && left <= 0 && !modal) show("pause");
  }, [left, modal, run]);
  useEffect(() => {
    if (!countdown) return;
    const timer = setTimeout(() => tick((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);
  function update(patch: Partial<Profile>) {
    if (user === "guest") guestSet((o) => ({ ...o, ...patch }));
    else set((d) => ({ ...d, people: { ...d.people, [user]: { ...d.people[user], ...patch } } }));
  }
  function switchUser(id: string) {
    pick(id);
    show("");
    filter(0);
    rename("");
    face(0);
  }
  function details(g: Game) {
    const last = Object.values(p.saves)
      .reverse()
      .find((a) => a.id === g.id);
    choose(g.id);
    difficulty(last?.mode ?? 1);
    select(last?.level ?? 1);
    count(last?.players ?? g.min ?? 1);
    show("detail");
  }
  function home() {
    show(cupRound.current === undefined ? "" : "cup");
    cupRound.current = undefined;
    play(undefined);
    tick(0);
    choose("");
    window.scrollTo(0, 0);
  }
  function close() {
    if (run && !game) {
      home();
      return;
    }
    if (modal === "result") home();
    else if (run) {
      if (modal === "pause") {
        if (left > 0) {
          show("");
          if (game?.action) tick(3);
        }
      } else show("pause");
    } else show("");
  }
  function cupStart(c: Cup) {
    const next = eventRun(c, allowed);
    if (!next) return;
    const g = allowed.find((game) => game.id === next.id);
    if (!g) return;
    cupRound.current = c.rounds.length;
    begin(g, next);
  }
  function begin(g: Game, s: Run) {
    if (!allowed.includes(g)) return;
    reset((k) => k + 1);
    ended.current = false;
    choose(g.id);
    difficulty(s.mode);
    select(s.level);
    count(s.players);
    play(s);
    show(left <= 0 ? "pause" : "");
    window.scrollTo(0, 0);
    if (g.action && left > 0) tick(3);
    if (g.id !== "G54" && cupRound.current === undefined)
      update({ last: slot(s), saves: { ...p.saves, [slot(s)]: s } });
  }
  function start(n = level) {
    if (!game) return;
    if (cupRound.current !== undefined && p.cup) {
      cupStart(p.cup);
      return;
    }
    if (
      (pending || (run?.id === "G54" && !run.end)) &&
      !confirm(t("Začít znovu a nahradit rozehranou hru?", "Replace your current game?"))
    )
      return;
    const next = create(game, mode, n, players);
    if (modal === "result" && run && (game.id === "G26" || game.id === "G27")) {
      const d = run.data as Lines;
      const opener = d.moves?.[0];
      if (opener !== undefined && d.moves?.length === run.steps)
        (next.data as Lines).turn = 3 - d.cells[opener];
    }
    begin(game, next);
  }
  function change(next: Run, note = 3) {
    if (ended.current || !game) return;
    if (paused || lock.current) {
      if (note === -98 && !next.end) {
        play(next);
        if (next.id !== "G54" && cupRound.current === undefined)
          update({ saves: { ...p.saves, [slot(next)]: next } });
      }
      return;
    }
    if (
      game.creative &&
      next.end &&
      (p.gallery?.length ?? 0) >= 100 &&
      !confirm(
        t(
          "Galerie má 100 děl. Nahradit nejstarší dílo?",
          "The gallery has 100 creations. Replace the oldest one?",
        ),
      )
    )
      return;
    play(next);
    if (sound && note > -98) tone(next.end ? 12 : note);
    if (cupRound.current !== undefined && p.cup) {
      if (next.end) {
        ended.current = true;
        update({
          cup: next.event?.decider
            ? resolveTie(p.cup, rankings(next))
            : finishRound(p.cup, cupRound.current, rankings(next)),
        });
        home();
      }
      return;
    }
    if (next.id === "G54") {
      if (next.end) {
        ended.current = true;
        show("result");
      }
      return;
    }
    const key = slot(next),
      saves = { ...p.saves, [key]: next };
    if (!next.end) {
      update({ saves });
      return;
    }
    ended.current = true;
    if (next.id === "G58") {
      const copy = { ...next };
      delete copy.end;
      saves[key] = copy;
    } else delete saves[key];
    const goal = `${next.id}-${next.level}`,
      best = record(next);
    const achieved = next.end === "win" || (next.end === "done" && next.score > 0);
    const old = p.best[best];
    rememberBest(old);
    if (game.creative) {
      const copy = { ...next };
      delete copy.end;
      delete copy.winner;
      if (["G41", "G47"].includes(copy.id)) {
        copy.data = { ...(copy.data as object), past: [], future: [] };
      }
      update({
        saves,
        last: Object.keys(saves).at(-1) ?? "",
        gallery: [copy, ...(p.gallery ?? [])].slice(0, 100),
        stars: achieved && !p.stars.includes(goal) ? [...p.stars, goal] : p.stars,
      });
      show("result");
      return;
    }
    update({
      saves,
      last: next.id === "G58" ? key : (Object.keys(saves).at(-1) ?? ""),
      best: next.id === "G08" && !next.score ? p.best : { ...p.best, [best]: Math.max(old ?? 0, next.score) },
      stars: achieved && !p.stars.includes(goal) ? [...p.stars, goal] : p.stars,
    });
    show("result");
  }
  const audio = (
    <button
      className="round"
      disabled={r.mute}
      aria-label={t("Zvuk", "Sound")}
      aria-pressed={sound}
      onClick={() => update({ sound: !p.sound })}
    >
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const offlineInfo = (
    <div className="offline">
      {offline.ready ? <CloudCheck /> : <CloudDownload />}
      {offline.error ? (
        <button onClick={offline.retry}>
          {t("Stažení selhalo · Zkusit znovu", "Download failed · Retry")}
        </button>
      ) : offline.waiting ? (
        t("Aktualizace po zavření všech oken", "Close all windows to update")
      ) : offline.ready ? (
        t("Připraveno offline", "Ready offline")
      ) : import.meta.env.DEV ? (
        t("Vývojový režim", "Development")
      ) : (
        `${t("Stahuji", "Downloading")} ${offline.done} / ${offline.total}`
      )}
    </div>
  );
  const decorations = Array.from(
    { length: Math.floor(p.stars.filter((v) => v.startsWith("G31-")).length / 3) },
    (_, i) => (
      <div className="choices" key={i}>
        {[Flower2, Trees, Sprout].map((Icon, j) => (
          <button
            key={j}
            aria-label={t("Dekorace ", "Decoration ") + (j + 1)}
            aria-pressed={(p.decor?.[i] ?? 0) === j}
            onClick={() => {
              const decor = Array.from({ length: 6 }, (_, k) => p.decor?.[k] ?? 0);
              decor[i] = j;
              update({ decor });
            }}
          >
            <Icon />
          </button>
        ))}
      </div>
    ),
  );
  const controls = (
    <>
      {(["sound", "music", "reduced"] as const).map((k, i) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={k === "reduced" ? reduced : !r.mute && p[k]}
            disabled={k === "reduced" ? r.still : r.mute}
            onChange={() => update({ [k]: !p[k] })}
          />
          {[t("Zvukové efekty", "Effects"), t("Hudba", "Music"), t("Omezit pohyb", "Reduce motion")][i]}
        </label>
      ))}
    </>
  );
  return (
    <main
      ref={main}
      className={reduced ? "still" : ""}
      onPointerDownCapture={unlock}
      onKeyDownCapture={unlock}
      onClickCapture={(e) => {
        if (sound && (e.target as Element).closest("button") && !run) tone(-4, 0.028);
      }}
    >
      {failed && (
        <aside>
          {busy
            ? t("Otevřeno v jiném okně. Zde hraješ dočasně.", "Open elsewhere. Temporary play only.")
            : t(
                "Úložiště není dostupné. Postup může zmizet. Zálohuj profil v nastavení.",
                "Storage unavailable. Progress may be lost. Back up in settings.",
              )}
        </aside>
      )}
      {run && game ? (
        <div className="session" data-game={game.id} key={instance}>
          <ScoreChannel.Provider value={scoreChannel}>
            <header>
              <button className="round" aria-label={titles.pause} onClick={() => show("pause")}>
                <Pause fill="currentColor" />
              </button>
              <strong>
                {run.event?.decider ? t("Rozstřel", "Tie-break") : t(...game.title)}
                {game.levels ? ` · ${run.level}` : ""}
              </strong>
              {game.id === "G26" || game.id === "G27" ? (
                <b>
                  {game.id === "G27" ? 4 : run.mode === 0 ? 3 : 5} {t("v řadě", "in a row")}
                </b>
              ) : (
                <Score points={run.score} unit={t("b.", "pts")} />
              )}
            </header>
            {left <= 60 && (
              <aside>
                {t("Zbývá", "Remaining")} {left} s
              </aside>
            )}
            <div
              className="playfield"
              inert={paused}
              onGotPointerCapture={(e) => {
                if (e.target instanceof Element) fingers.current.set(e.pointerId, e.target);
              }}
              onLostPointerCapture={(e) => {
                fingers.current.delete(e.pointerId);
              }}
            >
              <game.Board
                run={run}
                t={t}
                change={change}
                paused={paused}
                reduced={reduced}
                song={p.music && !r.mute}
                effects={sound}
              />
            </div>
          </ScoreChannel.Provider>
          {countdown > 0 && <div className="countdown">{countdown}</div>}
        </div>
      ) : (
        <>
          <header>
            <div className="brand">
              <img src="/assets/cat.svg" alt="" />
              <span>
                milión <i>koček</i>
              </span>
            </div>
            <button className="user" aria-label={titles.profiles} onClick={() => show("profiles")}>
              <Cat i={p.cat} />
              <span>{p.name || t("Host", "Guest")}</span>
              <ChevronDown size={17} />
            </button>
            {audio}
            <button className="round" aria-label={titles.settings} onClick={() => show("settings")}>
              <Settings />
            </button>
          </header>
          <section className="hero">
            <div>
              <h1>
                {t("Milión", "A million")} <span>{t("koček?", "cats?")}</span>
              </h1>
              <p>{t("Jak si račte přát.", "As you wish.")}</p>
              {allowed.length > 0 ? (
                <button className="primary" onClick={() => show("wish")}>
                  <Phone />
                  {t("Přeji si…", "I wish…")}
                </button>
              ) : (
                <button className="primary" onClick={() => show("profiles")}>
                  {p.name || t("Hrát jako host", "Play as guest")}
                </button>
              )}
            </div>
            <img src="/assets/kocky.webp" alt="" />
          </section>
          {saved && resumeGame && (
            <button className="continue" onClick={() => begin(resumeGame, saved)}>
              <Play size="18" />
              {t("Pokračovat", "Resume")} · {t(...resumeGame.title)}
            </button>
          )}
          <div className="row shelf">
            <h2>{t("Herní knihovna", "Game library")}</h2>
            <div className="row">
              <button className="round" aria-label={titles.gallery} onClick={() => show("gallery")}>
                <Images />
              </button>
              <button className="cupButton" aria-label={titles.cup} onClick={() => show("cup")}>
                <Trophy />
                <span>{t("Turnaj", "Tournament")}</span>
              </button>
              <button className="stars" aria-label={titles.awards} onClick={() => show("awards")}>
                <Star fill="#eab13a" color="#192a29" />
                {p.stars.length}
              </button>
            </div>
          </div>
          <nav>
            {filters.map((Icon, i) =>
              i > 1 && !allowed.some((g) => g.cats.includes(i)) ? null : (
                <button key={labels[i]} aria-pressed={category === i} onClick={() => filter(i)}>
                  <Icon size={20} />
                  {labels[i]}
                </button>
              ),
            )}
          </nav>
          <div className="grid">
            {visible.map((g) => (
              <article key={g.id}>
                <button className="game" onClick={() => details(g)}>
                  <img alt="" src={art(g)} />
                  <span>{t(...g.title)}</span>
                  <small>
                    {g.max ? <UsersRound /> : <UserRound />}
                    {g.max ? `${g.min ?? 1}–${g.max}` : 1}
                  </small>
                </button>
                <button
                  className="heart"
                  aria-label={`${labels[1]} · ${t(...g.title)}`}
                  aria-pressed={fav(g)}
                  onClick={() => update({ fav: fav(g) ? p.fav.filter((k) => k !== g.id) : [...p.fav, g.id] })}
                >
                  <Heart fill={fav(g) ? "currentColor" : "none"} />
                </button>
              </article>
            ))}
          </div>
          {!visible.length && (
            <p>
              {category === 1
                ? t("Klepni na srdíčko u hry.", "Tap a heart on a game.")
                : t("Zatím tu nejsou žádné hry.", "No games yet.")}
            </p>
          )}
          <footer>
            {offlineInfo}
            <button onClick={() => show("profiles")}>{p.name || t("Hrát jako host", "Play as guest")}</button>
          </footer>
        </>
      )}
      {modal && (
        <Modal key={modal} en={p.lang} title={titles[modal]} close={close}>
          {modal === "wish" && (
            <Wish
              t={t}
              games={allowed}
              select={(g, n) => {
                details(g);
                if (n) count(n);
              }}
            />
          )}
          {modal === "gallery" && (
            <>
              {!p.gallery?.some((v) => allowed.some((g) => g.id === v.id)) && (
                <p>
                  {t(
                    "V části Tvoření si ulož první obrázek nebo stavbu.",
                    "Save your first drawing or creation in Create.",
                  )}
                </p>
              )}
              {p.gallery?.map((v, i) => {
                const g = allowed.find((a) => a.id === v.id);
                if (!g) return null;
                return (
                  <div key={i} className="row">
                    <button
                      onClick={() => {
                        if (
                          !p.saves[slot(v)] ||
                          confirm(t("Nahradit rozpracovanou verzi?", "Replace current draft?"))
                        )
                          begin(g, v);
                      }}
                    >
                      <img src={art(g)} alt="" width="50" />
                      {t(...g.title)} · {(p.gallery?.length ?? 0) - i}
                    </button>
                    <button
                      aria-label={t("Smazat", "Delete")}
                      onClick={() => {
                        if (confirm(t("Smazat dílo?", "Delete creation?")))
                          update({ gallery: p.gallery?.filter((_, j) => i !== j) });
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                );
              })}
            </>
          )}
          {modal === "cup" && (
            <Tournament
              close={close}
              t={t}
              cup={p.cup}
              allowed={allowed}
              save={(cup) => update({ cup })}
              play={cupStart}
            />
          )}
          {modal === "profiles" && (
            <>
              <button onClick={() => switchUser("guest")}>{t("Hrát jako host", "Play as guest")}</button>
              <p>
                {t(
                  "Host má postup jen do zavření nebo obnovení stránky.",
                  "Guest progress ends when you close or reload.",
                )}
              </p>
              {Object.entries(db.people).map(([id, a]) => (
                <button key={id} onClick={() => switchUser(id)}>
                  <Cat i={a.cat} />
                  {a.name}
                </button>
              ))}
              <h3>{t("Nový profil", "New profile")}</h3>
              <div className="choices">
                {colors
                  .slice(0, 4 + [1, 3, 6, 10].filter((x) => x <= p.stars.length).length)
                  .map((color, i) => (
                    <button
                      key={color}
                      aria-label={t("Kočka ", "Cat ") + (i + 1)}
                      aria-pressed={cat === i}
                      onClick={() => face(i)}
                    >
                      <Cat i={i} />
                    </button>
                  ))}
              </div>
              <input
                placeholder={t("Přezdívka (nepovinná)", "Nickname (optional)")}
                maxLength={16}
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
              <button
                className="primary"
                onClick={() => {
                  const k = crypto.randomUUID();
                  set({
                    ...db,
                    people: {
                      ...db.people,
                      [k]: {
                        ...profile(
                          name.trim() || t("Kočka ", "Cat ") + (Object.keys(db.people).length + 1),
                          cat,
                        ),
                        lang: p.lang,
                      },
                    },
                  });
                  switchUser(k);
                }}
              >
                {t("Vytvořit profil", "Create profile")}
              </button>
            </>
          )}
          {modal === "settings" && (
            <>
              <div className="choices">
                {["Čeština", "English"].map((l, i) => (
                  <button key={l} aria-pressed={p.lang === !!i} onClick={() => update({ lang: !!i })}>
                    {l}
                  </button>
                ))}
              </div>
              {controls}
              <button onClick={() => show("parent")}>
                <LockKeyhole />
                {titles.parent}
              </button>
              {offlineInfo}
              <p>
                {t(
                  "Na iPhonu otevři v Safari nabídku Sdílet a zvol Přidat na plochu.",
                  "In Safari on iPhone, choose Share and Add to Home Screen.",
                )}
              </p>
              <small>
                {t(
                  "Tyhle hry vznikly s pomocí umělé inteligence. Na hraní stačí tvoje zařízení.",
                  "These games were made with AI. All you need to play is your device.",
                )}
              </small>
            </>
          )}
          {modal === "awards" && (
            <>
              {decorations}
              <p>
                {t(
                  "Za každý nový splněný cíl získáš hvězdu. Vyber si kočku.",
                  "Earn one star for each new goal. Choose your cat.",
                )}
              </p>
              <div className="choices">
                {colors.map((c, i) => (
                  <button
                    key={c}
                    disabled={i >= 4 && p.stars.length < [1, 3, 6, 10][i - 4]}
                    aria-label={t("Kočka ", "Cat ") + (i + 1)}
                    aria-pressed={p.cat === i}
                    onClick={() => update({ cat: i })}
                  >
                    <Cat i={i} />
                    {i >= 4 && `${[1, 3, 6, 10][i - 4]} ★`}
                  </button>
                ))}
              </div>
            </>
          )}
          {modal === "parent" && (
            <Parents
              db={db}
              put={set}
              user={user}
              close={close}
              t={t}
              remove={(all) => {
                const d = structuredClone(db);
                delete d.people[user];
                delete d.rules.time[user];
                if (all) guestSet(profile());
                set(all ? empty() : d);
                switchUser("guest");
                if (run) home();
              }}
            />
          )}
          {game && (modal === "detail" || modal === "help") && (
            <>
              <div className="lesson-intro">
                <img src={art(game)} alt="" />
                <p>{run?.event?.quick ? eventRule(game.id, t, game.goal) : lesson?.goal}</p>
              </div>
              <Demo
                key={`${game.id}-${mode}-${level}`}
                game={game}
                hint={lesson?.hint ?? t(...game.hint)}
                t={t}
                reduced={reduced}
                mode={mode}
                level={level}
              />
              {modal === "detail" ? (
                <>
                  <div className="choices">
                    {modes.map((l, i) => (
                      <button key={l} aria-pressed={mode === i} onClick={() => difficulty(i as Mode)}>
                        {l}
                      </button>
                    ))}
                  </div>
                  {lesson?.variant && <p>{lesson.variant}</p>}
                  <div className="lesson-options">
                    {["G15", "G17"].includes(game.id) && (
                      <label>
                        <input
                          type="checkbox"
                          checked={p.music && !r.mute}
                          disabled={r.mute}
                          onChange={() => update({ music: !p.music })}
                        />
                        {t("Hudba", "Music")}
                      </label>
                    )}
                    {game.levels && (
                      <label>
                        {["G50", "G54"].includes(game.id)
                          ? t("Sada", "Set")
                          : game.creative
                            ? t("Předloha", "Template")
                            : t("Úroveň", "Level")}
                        <select value={level} onChange={(e) => select(+e.target.value)}>
                          {Array.from({ length: game.levels }, (_, i) => (
                            <option key={i} value={i + 1}>
                              {game.id === "G50" ? t(sets[i][0], sets[i][1]) : i + 1}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {game.max && (
                      <label>
                        {t("Hráči", "Players")}
                        <select value={players} onChange={(e) => count(+e.target.value)}>
                          {Array.from({ length: game.max - (game.min ?? 1) + 1 }, (_, i) => (
                            <option key={i}>{i + (game.min ?? 1)}</option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  {game.action && players > 1 && !game.min && (
                    <Touches t={t} players={players} fallback={() => count(1)} />
                  )}
                  {pending && (
                    <button onClick={() => begin(game, pending)}>
                      <Play />
                      {t("Pokračovat", "Resume")}
                    </button>
                  )}
                  <button className="primary" onClick={() => start()}>
                    <Play fill="currentColor" />
                    {t("Hrát", "Play")}
                  </button>
                </>
              ) : (
                <button onClick={close}>{titles.pause}</button>
              )}
            </>
          )}
          {modal === "pause" && game && (
            <>
              <p>{run?.event?.quick ? eventRule(game.id, t, game.goal) : lesson?.goal}</p>
              {left > 0 ? (
                <button className="primary" onClick={close}>
                  <Play />
                  {t("Pokračovat", "Resume")}
                </button>
              ) : (
                <button onClick={() => show("parent")}>{titles.parent}</button>
              )}
              <button onClick={() => show("help")}>
                <Info />
                {titles.help}
              </button>
              {controls}
              {left > 0 && (
                <button onClick={() => start()}>
                  <RotateCcw />
                  {t("Od začátku", "Restart")}
                </button>
              )}
              <button
                onClick={() => {
                  if (
                    run?.id !== "G54" ||
                    confirm(t("Ukončit hru a zahodit tajné role?", "End game and discard secret roles?"))
                  )
                    home();
                }}
              >
                <House />
                {t("Domů", "Home")}
              </button>
            </>
          )}
          {modal === "result" && run && game && (
            <>
              {game.id === "G31" && decorations}
              {game.id === "G26" || game.id === "G27" ? (
                <LineReview run={run} t={t} />
              ) : (
                <>
                  <img className="poster" src={art(game)} alt="" />
                  <h3>
                    {game.id === "G58"
                      ? t("Maják svítí!", "The beacon shines!")
                      : game.creative
                        ? t("Uloženo v galerii", "Saved to gallery")
                        : run.winner || `${t("Skóre", "Score")} ${run.score}`}
                    {!!p.best[record(run)] && (
                      <>
                        {" "}
                        · {t("Rekord", "Best")}{" "}
                        {run.id === "G08" && run.players === 1
                          ? `${10000 - p.best[record(run)]} ms`
                          : run.id === "G25" && run.players === 1
                            ? raceBest(p.best[record(run)])
                            : p.best[record(run)]}
                      </>
                    )}
                  </h3>
                  <p>{game.advice?.(run, t) ?? lesson?.hint}</p>
                </>
              )}
              {game.id === "G58" && pending && (
                <button onClick={() => begin(game, pending)}>
                  {t("Zpět na ostrovy", "Revisit islands")}
                </button>
              )}
              <button onClick={() => start()}>
                <RotateCcw />
                {t("Odveta", "Replay")}
              </button>
              {game.levels && level < game.levels && run.end === "win" && (
                <button onClick={() => start(level + 1)}>{t("Další úroveň", "Next level")}</button>
              )}
              <button onClick={home}>
                <House />
                {t("Domů", "Home")}
              </button>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
function Score({ points, unit }: { points: number; unit: string }) {
  const channel = useContext(ScoreChannel);
  const [live, notify] = useState<number>();
  useLayoutEffect(() => {
    if (!channel) return;
    channel.current = notify;
    return () => {
      channel.current = null;
    };
  }, [channel]);
  return (
    <b>
      {live ?? points} {unit}
    </b>
  );
}
