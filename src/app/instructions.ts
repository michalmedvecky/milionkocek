import type { Game, Run, Text } from "../core/rules";

// Reuse the same instructions before play, during a pause and after a round.
export function instructions(
  game: Game,
  { mode, players, level }: Pick<Run, "mode" | "players" | "level">,
  t: Text,
) {
  let goal = t(...game.goal);
  let hint = t(...game.hint);
  let variant = mode === 1 ? "" : t(...(mode === 0 ? game.easy : game.hard));
  const solo = players === 1;
  switch (game.id) {
    case "G04":
      if (mode === 2)
        goal = t(
          "Spojuj stejná čísla, dokud nevytvoříš kámen s číslem 256.",
          "Join matching numbers to make 256.",
        );
      break;
    case "G08":
      if (!solo)
        goal = t(
          "Kdo po rozkvětu klepne první, vyhraje kolo. Hrajete na pět kol.",
          "Tap first after the flower opens to win a round. Play five rounds.",
        );
      break;
    case "G09":
      if (!solo)
        goal = t(
          "Najděte všechny dvojice zvířat. Kdo jich nasbírá nejvíc, vyhrává.",
          "Find all the animal pairs. The most pairs wins.",
        );
      break;
    case "G18":
      if (solo)
        hint =
          level === 1
            ? t(
                "Klepni na šipku nebo přejeď prstem tam, kam chceš jet. Na první louce jsi sám.",
                "Swipe to turn. You have the meadow to yourself.",
              )
            : t(
                "Zatoč šipkou nebo přejetím prstu. Dej si pozor na vlastní ocas i na tři další hady.",
                "Swipe to turn. Watch out for three other snakes.",
              );
      else
        hint = t(
          "Každý zatáčí svou dvojicí šipek. Směr ber podle toho, kam míří hlava hada.",
          "Use your own pair of arrows to turn relative to your snake’s head.",
        );
      break;
    case "G20":
      if (!mode)
        goal = t(
          "Ukliď celý přístav. Každá spolknutá zásilka tvou planetu zvětší.",
          "Clear the harbour. Each parcel you swallow makes your planet bigger.",
        );
      break;
    case "G23":
      if (solo)
        hint = t(
          "Táhni po hřišti a rozběhni se proti míči. Kopeš doprava. Čím větší rozběh, tím silnější kop.",
          "Drag on the pitch. Run into the ball to kick right. A run-up gives a stronger kick.",
        );
      break;
    case "G24":
      if (solo)
        hint = t(
          "Táhni po ledě směrem k soupeři a pusť. Vyrazíš vpřed. Další výpad můžeš udělat za dvě sekundy.",
          "Drag across the ice and release to dash. Wait two seconds between dashes.",
        );
      break;
    case "G25":
      if (!solo) {
        hint = t(
          "Drž šipku na své straně a auto zatočí. Stiskni obě šipky najednou a zabrzdíš.",
          "Hold an arrow to steer. Hold both to brake.",
        );
        if (!mode) variant = t("Auto ti v zatáčkách trochu pomůže.", "A little steering help in corners.");
      }
      break;
    case "G26":
      if (!mode) {
        goal = t(
          "Spoj tři své značky vodorovně, svisle nebo šikmo.",
          "Make a line of three horizontally, vertically or diagonally.",
        );
        hint = t(
          "Klepni na volné pole. Pokud má soupeř dvě značky vedle sebe, zablokuj třetí místo.",
          "Tap an empty cell. Block your opponent’s pair before they make three.",
        );
      } else if (!solo && mode === 2)
        variant = t("Na desce 15 × 15 hrajete bez nápovědy.", "Play on a 15 × 15 board without hints.");
      break;
    case "G30":
      if (!solo) {
        goal = t(
          "Zůstaň na plošině déle než ostatní. Pozor na žlutou tyč i mizící díly.",
          "Outlast the others. Watch the yellow bar and the disappearing floor.",
        );
        hint = t(
          "Páčkou uteč z pruhovaného dílu. Tlačítkem Skok přeskoč tyč.",
          "Drag your pad to move off stripes. Press Jump to clear the bar.",
        );
        if (mode === 2) variant = t("Tyč se otáčí rychleji.", "The bar spins faster.");
      }
      break;
    case "G38":
      if (!mode)
        goal = t("Kolik balónků zvládneš prasknout za minutu?", "How many balloons can you pop in a minute?");
      break;
    case "G42":
      if (mode === 2) {
        hint = t(
          "Vyber barvu z palety a klepni na libovolné sklíčko. Malá sklíčka si můžeš přiblížit tlačítkem 2×.",
          "Pick any color and tap a pane. Use 2× to zoom in.",
        );
        variant = "";
      }
      break;
    case "G44":
      if (mode !== 1) {
        hint = t(
          "Vyber barvu a klepni na políčko. Posuvníkem přejdi o vrstvu výš. Kladívkem můžeš kostku odstranit.",
          "Pick a color and tap a tile. Slide up a layer or remove blocks with the hammer.",
        );
        goal = t(
          "Postav si z kostek vlastní svět a ulož ho do galerie.",
          "Build your own world and save it to the gallery.",
        );
      }
      break;
    case "G50":
      if (level === 2)
        goal = t("Poznáš, jak se věc na obrázku řekne anglicky?", "Choose the English word for the picture.");
      if (level === 3)
        goal = t("Přiřaď každé hlavní město ke správné zemi.", "Match each capital to its country.");
      if (level === 4)
        goal = t(
          "Přiřaď ke každé zemi její vlajku a ke každé vlajce zemi.",
          "Match flags and countries in both directions.",
        );
      if (level === 5) goal = t("Spoj obrázek zvířete s jeho jménem.", "Match each animal to its name.");
      if (level === 6) {
        goal = t(
          "Doveď robota ke hvězdě. Cestou se vyhni překážkám.",
          "Guide the robot to the star without hitting obstacles.",
        );
        hint = t(
          "Klepej postupně na sousední políčka. Až cesta povede ke hvězdě, klepni na Spustit.",
          "Tap adjacent squares to plot a route to the star, then press Run.",
        );
        variant =
          mode === 0
            ? t("Cesta je kratší.", "Shorter routes.")
            : mode === 2
              ? t("Cesta je delší.", "Longer routes.")
              : "";
      } else if (level === 1) {
        variant =
          mode === 0
            ? t("Začneš sčítáním.", "Practise addition.")
            : mode === 2
              ? t("Čekají tě i procenta, rovnice a mocniny.", "Try percentages, equations and powers.")
              : "";
      } else {
        variant =
          mode === 2
            ? t("Po první chybě ještě nedostaneš nápovědu.", "No hint after your first mistake.")
            : "";
      }
      break;
    case "G51":
      if (solo)
        hint = t(
          "Táhni po mapě ke kapce. Přerušovaná čára tě dovede domů. Střílíš automaticky, klepnutím na mapu se bráníš.",
          "Drag on the map to a drop and follow the dashed line home. Tap to defend.",
        );
      if (solo && !mode) variant = t("Soupeři jsou pomalejší.", "Slower opponents.");
      break;
    case "G55":
      if (solo) {
        hint = t(
          "Jsi běžec číslo 1. Táhni po trati do stran. Až se kolem tebe objeví žlutý kroužek, klepni na Skok.",
          "You are runner 1. Drag sideways on the track. Tap Jump when the yellow ring appears.",
        );
        if (!mode) variant = t("Soupeři běží pomaleji.", "Slower rivals.");
      }
      break;
    case "G54":
      if (mode === 1)
        variant = t("V každém kole napověz jednou větou.", "Give a one-sentence clue each round.");
      break;
  }
  if (!solo && (["G07", "G27", "G28", "G49", "G52"].includes(game.id) || (game.id === "G19" && mode === 0)))
    variant = "";
  return { goal, hint, variant };
}
