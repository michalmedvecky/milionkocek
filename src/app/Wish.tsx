import { Dices, Phone } from "lucide-react";
import { useState } from "react";
import type { Game, Text } from "../core/rules";

const aliases = [
  "kostky skládání bloky blocks",
  "diamanty drahokamy kamínky gems",
  "zkumavky voda přelévání water",
  "2048 čísla numbers",
  "ovoce spojování fruit",
  "spojování bodů cesty connect",
  "sport puk hockey",
  "reakce postřeh reflex",
  "paměť dvojice kartičky memory",
  "stavění stack",
  "auta parkování parking",
  "střílení bubliny bubbles",
  "šrouby šroubování dílna screws",
  "šipky arrows",
  "piano klavír hudba rytmus rhythm",
  "běh běhání run",
  "hudba skákání rytmus music",
  "had hadi snake",
  "území territory",
  "vesmír díra space",
  "lano síla rope",
  "tanky střelba tanks",
  "kopaná míč sport soccer football",
  "zápas sumo",
  "auta závody závodit autíčka racing cars",
  "křížky kolečka tic tac toe",
  "žetony čtveřice four",
  "lodě loďky ships",
  "golf sport",
  "skok skákání jump",
  "diamanty drahokamy dekorace gems",
  "kuličky třídění sort",
  "hledání trojice find",
  "kostky skládání dřevo blocks",
  "kulička dráha ball",
  "míč skok jump",
  "žába skákání silnice frog",
  "malování stříkání paint",
  "létání flying",
  "skákání skok jump",
  "omalovánky malování vybarvování kočka kočky zvířata coloring cat",
  "omalovánky malování vybarvování sklo coloring",
  "domeček panenky dům dolls",
  "stavění stavět kostky svět build",
  "mazlíček péče pet",
  "hračky klid antistres toys",
  "kreslení kreslit malování malovat obrázky draw paint",
  "písek kreslení sand",
  "šachy šach chess",
  "kvíz počítání zeměpis vlajky angličtina robot zvířata quiz math",
  "týmy voda střelba team",
  "věže obrana strategie hrad strategy",
  "ostrov střelba přežití survival",
  "tajné role detektiv párty party",
  "závody závodit běh běhání závod skákání racing run",
  "věže obrana strategie zahrada defense",
  "stavění bludiště stavět závody editor maze build",
  "dobrodružství ostrovy příběh adventure story",
];
const simplify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
const numbers: Record<string, number> = {
  jeden: 1,
  jednoho: 1,
  sam: 1,
  sama: 1,
  solo: 1,
  one: 1,
  dva: 2,
  dve: 2,
  dvou: 2,
  two: 2,
  tri: 3,
  trech: 3,
  three: 3,
  ctyri: 4,
  ctyrech: 4,
  four: 4,
  pet: 5,
  sest: 6,
  sedm: 7,
  osm: 8,
};
const common = simplify(
  "já bych si prosím přeji chci zahrát zahrat hru něco hrát hry pro hráče lidi ve nás jako hra hrát a na the play please game players for want wish to",
);
export function findWish(games: Game[], query: string) {
  const words = simplify(query);
  const value = words
    .map((w) => (Object.hasOwn(numbers, w) ? numbers[w] : Number(w)))
    .find((k) => k >= 1 && k <= 8);
  const search = words.filter((w) => w.length > 1 && !common.includes(w) && !Object.hasOwn(numbers, w));
  const found = games
    .filter((g) => !value || (value >= (g.min ?? 1) && value <= (g.max ?? 1)))
    .map((game) => {
      const keys = simplify(
        [
          ...game.title,
          aliases[Number(game.id.slice(1)) - 1],
          ...game.cats.map(
            (i) =>
              [
                "",
                "",
                "hlavolamy puzzle",
                "akce action",
                "spolu together",
                "relax klid",
                "logika logic",
                "tvoření create",
                "svět world",
              ][i],
          ),
        ].join(" "),
      );
      const score = search.reduce(
        (a, w) =>
          a +
          (keys.includes(w)
            ? 5
            : keys.some((k) => k.startsWith(w.slice(0, Math.max(3, w.length - 2))))
              ? 1
              : 0),
        0,
      );
      return { game, score };
    })
    .filter((v) => v.score || !search.length)
    .sort((a, b) => b.score - a.score);
  return { found, value };
}
export function Wish({
  t,
  games,
  select,
}: {
  t: Text;
  games: Game[];
  select: (g: Game, n?: number) => void;
}) {
  const [q, set] = useState("");
  const { found, value } = findWish(games, q);
  return (
    <>
      <label>
        <Phone />
        <input
          type="search"
          autoComplete="off"
          maxLength={70}
          aria-label={t("Moje přání", "My wish")}
          value={q}
          placeholder={t("Třeba závody pro dva", "Try racing for two")}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="choices">
        {[
          t("Pro dva", "For two"),
          t("Malování", "Paint"),
          t("Závody", "Racing"),
          t("Hlavolamy", "Puzzles"),
        ].map((v) => (
          <button key={v} onClick={() => set(v)}>
            {v}
          </button>
        ))}
      </div>
      {found.length ? (
        <button
          className="primary"
          onClick={() => select(found[Math.floor(Math.random() * found.length)].game, value)}
        >
          <Dices />
          {t("Překvap mě", "Surprise me")}
        </button>
      ) : (
        <p>
          {t(
            "Takovou hru ve sbírce nemám. Zkus jiné slovo.",
            "No such game in the library. Try another word.",
          )}
        </p>
      )}
      <small>
        {t(
          "Sluchátko vybírá z her vytvořených s pomocí AI. Přání zůstává jen tady.",
          "The phone searches games made with AI. Your wish stays here.",
        )}
      </small>
      {q &&
        found.map(({ game: g }) => (
          <button className="wishRow" key={g.id} onClick={() => select(g, value)}>
            <img alt="" src={`/assets/${g.id}.webp`} />
            {t(...g.title)}
          </button>
        ))}
    </>
  );
}
