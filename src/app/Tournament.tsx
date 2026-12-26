import { useState } from "react";
import { Dices, Play, Trophy, ChevronUp, ChevronDown, X } from "lucide-react";
import { shuffle, type Game, type Text } from "../core/rules";
import {
  candidates,
  eventRule,
  leaders,
  positions,
  rematch,
  resolveTie,
  totals,
  winners,
  type Cup,
} from "../shared/cup";
import { symbols } from "../shared/arena";
import { Ink } from "../shared/ink";

type Props = {
  t: Text;
  cup?: Cup;
  allowed: Game[];
  save: (c?: Cup) => void;
  play: (c: Cup) => void;
  close: () => void;
};

function Badge({ i }: { i: number }) {
  return (
    <span className="cupBadge" aria-hidden="true">
      <Ink name={["fox", "frog", "mourek", "blackbird"][i]} size={33} />
    </span>
  );
}

export function Tournament(props: Props) {
  const { t, cup, allowed, save } = props;
  const [players, count] = useState(2);
  const [team, group] = useState(false);
  const [quick, speed] = useState(false);
  const [length, size] = useState(3);
  const [selected, pick] = useState<string[]>([]);
  const available = candidates(allowed, players, team);
  const lengths = available.length < 3 ? [available.length] : [3, 5, 7].filter((n) => n <= available.length);
  const max = lengths.includes(length) ? length : lengths[lengths.length - 1];
  const title = (k: string) => {
    const game = allowed.find((g) => g.id === k);
    return game ? t(...game.title) : "—";
  };
  function swap(index: number, delta: number) {
    const next = selected.slice();
    const j = index + delta;
    [next[index], next[j]] = [next[j], next[index]];
    pick(next);
  }
  if (cup) return <Standings {...props} cup={cup} title={title} />;
  const ready = max > 0 && selected.length === max;
  return (
    <section className="cupPanel">
      <div className="cupPicker">
        <b>{t("Hráči", "Players")}</b>
        <div className="choices">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              aria-pressed={players === n}
              onClick={() => {
                if (n === players) return;
                count(n);
                pick([]);
                group(false);
                size(3);
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      {players === 4 && (
        <label className="cupOption">
          <input
            type="checkbox"
            checked={team}
            onChange={() => {
              group(!team);
              pick([]);
              size(3);
            }}
          />
          {t("Dva týmy po dvou", "Two teams of two")}
        </label>
      )}
      {max > 0 ? (
        <>
          <div className="cupPicker">
            <b>{t("Disciplíny", "Events")}</b>
            <div className="choices">
              {lengths.map((n) => (
                <button
                  key={n}
                  aria-pressed={max === n}
                  onClick={() => {
                    size(n);
                    pick(selected.slice(0, n));
                  }}
                >
                  {t(n === 1 ? "1 hra" : n < 5 ? `${n} hry` : `${n} her`, n === 1 ? "1 game" : `${n} games`)}
                </button>
              ))}
            </div>
          </div>
          <label className="cupOption">
            <input type="checkbox" checked={quick} onChange={() => speed(!quick)} />
            <span>
              {t("Krátké disciplíny", "Short events")}
              <span className="cupNote">
                {team
                  ? t("Jedno přetahování a fotbal do dvou gólů.", "One tug and football to two goals.")
                  : t("Třeba jeden okruh nebo jedna jamka.", "For example, one lap or one hole.")}
              </span>
            </span>
          </label>
          <div className="row">
            <b>
              {selected.length}/{max} {t("vybráno", "selected")}
            </b>
            <button
              onClick={() =>
                pick(
                  shuffle(
                    { seed: crypto.getRandomValues(new Uint32Array(1))[0] },
                    available.map((g) => g.id),
                  ).slice(0, max),
                )
              }
            >
              <Dices size={21} />
              {t("Vylosovat", "Draw games")}
            </button>
          </div>
          {ready && (
            <ol className="cupOrder">
              {selected.map((id, i) => (
                <li key={id}>
                  <span>
                    {i + 1}. {title(id)}
                    {quick && <span className="cupNote">{eventRule(id, t)}</span>}
                  </span>
                  <button
                    disabled={!i}
                    aria-label={`${t("Posunout výš", "Move up")} · ${title(id)}`}
                    onClick={() => swap(i, -1)}
                  >
                    <ChevronUp size={19} />
                  </button>
                  <button
                    disabled={i === max - 1}
                    aria-label={`${t("Posunout níž", "Move down")} · ${title(id)}`}
                    onClick={() => swap(i, 1)}
                  >
                    <ChevronDown size={19} />
                  </button>
                  <button
                    aria-label={`${t("Odebrat", "Remove")} · ${title(id)}`}
                    onClick={() => pick(selected.filter((v) => v !== id))}
                  >
                    <X size={19} />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="cupList" hidden={ready}>
            {available.map((g) => (
              <label key={g.id}>
                <input
                  type="checkbox"
                  aria-label={t(...g.title)}
                  checked={selected.includes(g.id)}
                  onChange={() =>
                    pick(selected.includes(g.id) ? selected.filter((v) => v !== g.id) : [...selected, g.id])
                  }
                />
                <img src={`/assets/${g.id}.webp`} alt="" />
                <span>
                  {t(...g.title)}
                  {quick && <span className="cupNote">{eventRule(g.id, t)}</span>}
                </span>
              </label>
            ))}
          </div>
          <button
            className="primary"
            disabled={!ready}
            onClick={() =>
              save({
                id: crypto.randomUUID(),
                lineup: selected,
                players,
                team,
                quick,
                rounds: [],
                seed: crypto.getRandomValues(new Uint32Array(1))[0],
              })
            }
          >
            {t("Připravit turnaj", "Set up tournament")} {selected.length}/{max}
          </button>
        </>
      ) : (
        <p>
          {t(
            "Pro tuto sestavu nejsou dostupné žádné hry. Zkus jiný počet hráčů.",
            "No games available for this lineup. Try a different player count.",
          )}
        </p>
      )}
    </section>
  );
}

function Standings({
  cup,
  t,
  title,
  allowed,
  save,
  play,
  close,
}: Props & { cup: Cup; title: (id: string) => string }) {
  const i = cup.rounds.length,
    current = cup.lineup[i],
    done = !current;
  const scores = totals(cup),
    first = leaders(cup),
    champs = winners(cup);
  const seats = positions(cup);
  const blocked = !done && !candidates(allowed, cup.players, cup.team).some((g) => g.id === current);
  const canDecide = done && !cup.decider && first.length > 1;
  const canReact = allowed.some((g) => g.id === "G08");
  const participant = (j: number) => (cup.team ? t("Tým ", "Team ") : t("Hráč ", "Player ")) + (j + 1);
  const result = cup.decider;
  function assignment() {
    if (cup.team) return `● ◆  ${participant(seats[0])}    ·    ▲ ■  ${participant(seats[1])}`;
    if (current === "G08")
      return t("Na displeji hledej číslo svého hráče.", "Look for your player number on screen.");
    if (current === "G07")
      return t(
        `Dole hraje hráč ${seats[0] + 1}, nahoře hráč ${seats[1] + 1}.`,
        `Player ${seats[0] + 1} at the bottom, player ${seats[1] + 1} at the top.`,
      );
    if (["G09", "G22", "G26", "G27", "G28", "G29"].includes(current))
      return t(`Začíná hráč ${seats[0] + 1}.`, `Player ${seats[0] + 1} starts.`);
    return seats.map((j, k) => `${symbols[k]} ${participant(j)}`).join("  ·  ");
  }
  const ordered = scores
    .map((value, j) => ({ value, j }))
    .sort((a, b) => b.value - a.value || Number(champs.includes(b.j)) - Number(champs.includes(a.j)));
  return (
    <section className="cupPanel">
      <h3>
        {done
          ? t("Konečné pořadí", "Final standings")
          : `${t("Disciplína ", "Event ")}${i + 1} / ${cup.lineup.length}`}
      </h3>
      <div className="cupScores">
        {ordered.map(({ j, value }) => (
          <div key={j} className="row" data-winner={done && champs.includes(j)}>
            <Badge i={j} />
            <b>{participant(j)}</b>
            {done && champs.includes(j) && <Trophy aria-label={t("Vítěz", "Winner")} size={20} />}
            {i > 0 && <span className="cupGain">+{cup.rounds[i - 1][j]}</span>}
            <strong>
              {value} {t("b.", "pts")}
            </strong>
          </div>
        ))}
      </div>
      {!done && !blocked && (
        <>
          <div className="cupNext">
            <img src={`/assets/${current}.webp`} alt="" />
            <div>
              <b>{title(current)}</b>
              <span className="cupNote">
                {cup.quick ? eventRule(current, t) : t("Celá partie", "Full game")}
              </span>
            </div>
          </div>
          <p className="cupSeats">{assignment()}</p>
          <button className="primary" onClick={() => play(cup)}>
            <Play size={19} fill="currentColor" />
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
      {canDecide && (
        <>
          <b>{t("Shoda na prvním místě", "Tied for first")}</b>
          {canReact && (
            <>
              <p>
                {cup.team
                  ? t(
                      "Každý tým vyšle jednoho hráče na tři reakce.",
                      "Each team sends one player for three reactions.",
                    )
                  : t(
                      "Tři reakce pro vedoucí hráče. Při další shodě si pohár rozdělí.",
                      "Three reactions for the leaders. Another tie shares the cup.",
                    )}
              </p>
              <button className="primary" onClick={() => play(cup)}>
                {t("Reakční rozstřel", "Reaction tie-break")}
              </button>
            </>
          )}
          <button onClick={() => save(resolveTie(cup, "share"))}>
            {t("Rozdělit pohár", "Share the cup")}
          </button>
        </>
      )}
      {Array.isArray(result) && (
        <p>
          {t("Rozstřel", "Tie-break")} · {first.map((j, k) => `${participant(j)} (${result[k]})`).join(" · ")}
        </p>
      )}
      {done && champs.length > 1 && !canDecide && <b>{t("Sdílený pohár", "Shared trophy")}</b>}
      {i > 0 && (
        <div className="cupLog">
          <b>
            {t("Body v pořadí", "Points in order")} · {scores.map((_, j) => j + 1).join(" / ")}
          </b>
          {cup.rounds.map((r, j) => (
            <small key={j}>
              {title(cup.lineup[j])}
              <span>{r.join(" / ")}</span>
            </small>
          ))}
        </div>
      )}
      {!done && (
        <p className="cupNote">
          {t(
            "Přerušená disciplína začne znovu za stejných podmínek.",
            "An interrupted event restarts under the same conditions.",
          )}
        </p>
      )}
      {done && (
        <div className="choices">
          <button onClick={() => save(rematch(cup))}>{t("Odveta", "Replay")}</button>
          <button onClick={close}>{t("Domů", "Home")}</button>
        </div>
      )}
      <button
        onClick={() => {
          if (done || confirm(t("Ukončit turnaj?", "End tournament?"))) save(undefined);
        }}
      >
        {t("Nový turnaj", "New tournament")}
      </button>
    </section>
  );
}
