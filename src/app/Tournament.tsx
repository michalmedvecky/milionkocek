import { useState } from "react";
import { Dices, Play, Trophy } from "lucide-react";
import { shuffle, type Game, type Text } from "../core/rules";
import { candidates, type Cup } from "../shared/cup";
import { games } from "../games";
export function Tournament({
  t,
  cup,
  allowed,
  save,
  play,
}: {
  t: Text;
  cup?: Cup;
  allowed: Game[];
  save: (c?: Cup) => void;
  play: (c: Cup) => void;
}) {
  const [players, count] = useState(2),
    [team, group] = useState(false),
    [length, size] = useState(3),
    [selected, pick] = useState<string[]>([]);
  const available = candidates(allowed, players, team);
  const title = (k: string) =>
    t(...(games.find((g) => g.id === k)?.title ?? (["—", "—"] as [string, string])));
  const max = Math.min(length, available.length);
  if (cup) {
    const i = cup.rounds.length,
      current = cup.lineup[i],
      done = !current;
    const totals = Array.from({ length: cup.team ? 2 : cup.players }, (_, j) =>
      cup.rounds.reduce((sum, r) => sum + r[j], 0),
    );
    const lead = Math.max(...totals),
      blocked = !done && !candidates(allowed, cup.players, cup.team).some((g) => g.id === current);
    return (
      <>
        <h3>
          {done
            ? t("Konečné pořadí", "Final standings")
            : `${t("Disciplína ", "Event ") + (i + 1)} / ${cup.lineup.length}`}
        </h3>
        {totals
          .map((v, j) => ({ v, j }))
          .sort((a, b) => b.v - a.v)
          .map(({ v, j }) => (
            <div key={j} className="row">
              <b>
                {cup.team ? t("Tým ", "Team ") : t("Hráč ", "Player ")}
                {j + 1}
              </b>
              {done && v === lead && <Trophy />}
              {v} {t("b.", "pts")}
            </div>
          ))}
        {cup.rounds.map((r, j) => (
          <small key={j}>
            {allowed.some((g) => g.id === cup.lineup[j]) ? title(cup.lineup[j]) : "—"} · {r.join(" / ")}
          </small>
        ))}
        {!done && !blocked && (
          <>
            <p>
              {cup.team
                ? t(
                    "Týmy hrají střídavě na lichých a sudých místech.",
                    "Teams alternate between odd and even positions.",
                  )
                : t("Na zařízení začíná hráč ", "First position goes to player ")}
              {1 + (i % totals.length)}
            </p>
            <p>
              {t(
                "Přerušená disciplína začne znovu za stejných podmínek.",
                "An interrupted event restarts under the same conditions.",
              )}
            </p>
            <button className="primary" onClick={() => play(cup)}>
              <Play />
              {title(current)}
            </button>
          </>
        )}
        {blocked && (
          <p>
            {t(
              "Další hra je skrytá. Změnu povolí rodič.",
              "The next game is hidden. Ask a parent to enable it.",
            )}
          </p>
        )}
        {done && (
          <button onClick={() => save({ ...cup, id: crypto.randomUUID(), rounds: [] })}>
            {t("Odveta", "Replay")}
          </button>
        )}
        <button
          onClick={() => {
            if (done || confirm(t("Ukončit turnaj?", "End tournament?"))) save(undefined);
          }}
        >
          {t("Nový turnaj", "New tournament")}
        </button>
      </>
    );
  }
  return (
    <>
      <div className="choices">
        {[2, 3, 4].map((n) => (
          <button
            key={n}
            aria-pressed={players === n}
            onClick={() => {
              count(n);
              pick([]);
              group(false);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {players === 4 && (
        <label>
          <input
            type="checkbox"
            checked={team}
            onChange={() => {
              group(!team);
              pick([]);
            }}
          />
          {t("Dva týmy po dvou", "Two teams of two")}
        </label>
      )}
      <div className="choices">
        {[3, 5, 7].map((n) => (
          <button
            key={n}
            disabled={n > available.length && n !== 3}
            aria-pressed={n === length}
            onClick={() => {
              size(n);
              pick([]);
            }}
          >
            {Math.min(available.length, n)}
          </button>
        ))}
      </div>
      <button
        disabled={!max}
        onClick={() =>
          pick(
            shuffle(
              { seed: crypto.getRandomValues(new Uint32Array(1))[0] },
              available.map((g) => g.id),
            ).slice(0, max),
          )
        }
      >
        <Dices />
        {t("Vylosovat", "Draw games")}
      </button>
      {available.map((g) => (
        <label key={g.id}>
          <input
            type="checkbox"
            checked={selected.includes(g.id)}
            disabled={selected.length >= max && !selected.includes(g.id)}
            onChange={() =>
              pick(selected.includes(g.id) ? selected.filter((v) => v !== g.id) : [...selected, g.id])
            }
          />
          {t(...g.title)}
        </label>
      ))}
      <small>{selected.map(title).join(" → ")}</small>
      <button
        className="primary"
        disabled={!max || selected.length !== max}
        onClick={() =>
          save({
            id: crypto.randomUUID(),
            lineup: selected,
            players,
            team,
            rounds: [],
            seed: crypto.getRandomValues(new Uint32Array(1))[0],
          })
        }
      >
        {t("Připravit turnaj", "Set up tournament")} {selected.length}/{max}
      </button>
    </>
  );
}
