# milión koček
Cíl je PWA na iPhonu a webu, v češtině a angličtině. Projekt začíná v prázdné složce bez repozitáře, pokynů či uživatelských změn.

- 0 · Společný základ, dvě velikosti knihovny, lokální profily, rodičovské volby, PWA a testy. Zprovozněno.
- 1A · G01 a G02. Herní logika, grafika, ukládání a testy od spuštění po výsledek.
- 1B · G03–G10, galerie a zálohy.
- 2A–2B · G11–G20, hlavolamy a arkády.
- 3A–3C · G21–G50, turnaj, tvoření a svět.
- 4A–4B · G51–G58, větší hry, editor a příběh.
- 5 · Regrese A01–A10, fyzická zařízení a předání.

## 0 · základ
Prázdný registr, profily a host, PIN, nastavení, IndexedDB, PWA a testovací prostředí zprovozněny. Chrome v mobilním rozměru 390 × 844 na localhostu ověřil instalaci, přepnutí jazyka a zvuku, návrat profilu po zavření stránky bez sítě. Tři testy úložiště prošly včetně migrace z verze 1. Fyzický iPhone zbývá ověřit.

## 1A · G01 a G02
Obě hry dokončeny do výsledku v Chrome s emulací dotyku a odpojenou sítí, uložené stavy obou her obnoveny po zavření stránky z profilu. Snímky jsou v docs/screens. Test G01 ověřuje průsečík, otočení a konec. G02 má 30 předem ověřených úrovní s uloženými tahy přehrávanými ve třech režimech. Při testu nalezena a opravena chyba prvního tahu se sníženým pohybem. Další kontrola je fyzický dotyk na iOS. Původní grafika v knihovně je rastrová, samotné dílky a kameny vektorové.

## 1B · Rodinná verze

Produkční sestavení deseti her podporuje offline otevření i v Playwright WebKitu 27.2 na macOS. WebKit ověřil čistou instalaci, návrat profilu, dohrání G01 a G02 i první otevření G01–G10 offline. Chrome navíc emuluje 2 a 4 dotyky. Rodičovský limit testován řízenými hodinami v tahu. Výchozí hraní je jako host. Trvalý profil je volitelný přes ikonu kočky. Každá položka má snímek v docs/screens. Všechny fyzické testy zůstávají otevřené.

| ID | Implementace a automatická kontrola | Další ověření |
|---|---|---|
| G01 | Tahy, rotace, konec, průsečík, obnova | Poloha prstu při tažení na iOS |
| G02 | 30 map × 3 režimy, výměny, kaskády, obnova | Zvuk kaskády a přerušení při pádu |
| G03 | 40 sestav × 3 režimy, přelití, historie | Dlouhé partie, animace proudu |
| G04 | Čtyři směry, spojení, prázdný tah | Ověřit volbu pokračovat na cíli |
| G05 | Vlastní kruhová fyzika, trojitý kontakt | Dlouhý test usazování a hranice přetečení |
| G06 | 40 map × 3 režimy, úplnost | Rychlé přejetí více polí |
| G07 | Bot a dva hráči, celý puk v brance, dotyky | Plynulost na fyzickém iPhonu |
| G08 | 1–4 osoby, tolerance, předčasné stisky | Přesnost času na skutečném panelu |
| G09 | 6/10/15 párů, dvojklik, konec | Obnova při neshodě |
| G10 | Průnik, tolerance, konec | Porovnat fyzické displeje 30 a 60 Hz |

Zbývá rozšířit individuální ukázky gest, odezvu a přístupnost drobných dílků. Kontrola schopností panelu před současnou hrou a alternativy vyžadují další ověření. Fyzický iPhone nebyl připojen a v Xcode nebyl nainstalovaný simulátor. Podrobnosti z pozdějších testů uvádí fáze 5. Není provedeno veřejné nasazení.

## 2A · Další hlavolamy

| ID | Obsah a testy | Co zbývá |
|---|---|---|
| G11 | Volná cesta, 30 map, ověření pořadí odjezdu | Brány zatím ovlivňují generování, doplnit pohyb odjezdu a prověřit čitelnost |
| G12 | Zátoka bublin, 25 map, ověřená posloupnost střel a parita řádků | Přidat plynulý let střely |
| G13 | Dílna, 25 map, úspěšné přesuny včetně automatického plnění | Propracovat vrstvy dřeva a kovu |
| G14 | Větrné stuhy, 40 map, kontrola průchodu | Ověřit přibližování a pohyb stuhy na telefonu |

Testované v emulaci Chrome 390 × 844 po studeném startu offline. Testovací řešení pro všechny mapy se přehrávají ve třech režimech. Při kontrole snímků odstraněna výplň mezi vrcholy stuh. Navazuje G15.

## 2B · Arkády

| ID | Obsah a testy | Co zbývá |
|---|---|---|
| G15 | Šest skladeb generovaných z místních melodií, klávesy, délka, souzvuk a hrany oken | Změřit latenci a přerušení držení na iOS |
| G16 | Tři pruhy, dopisy, 100 průchozích úseků | Ověřit toleranci skoku po návratu |
| G17 | 12 tratí ve třech režimech, přehrání bez zvuku | Přeměřit synchronizaci na zařízení |
| G18 | Sólo, společná hra, boti, kolize a zákaz otočení | Vyvážit chování botů |
| G19 | Obsazování území a ochrana domovů, konec po 90 s | Vyzkoušet více fyzických dotyků a souběžné zábory |
| G20 | Přesné pohlcení a shoda, soupeři, 120 s | Vyladit prostorový pohled a dostupnost předmětů |

Používáme SVG, React a vlastní malé simulace místo přidání dvou obecných enginů. Ve fázi 2B se stahovaly přibližně 3 MiB včetně ilustrací a fontů. Vizuální a zvukové doladění, fyzické testy a kontrola všech scénářů vydání zůstávají otevřené.

## 3A · Rodinný turnaj

Obě sestavy (2 a 4 hráči) ověřené v Chrome přes tři disciplíny včetně obnovy pořadí po novém načtení. Jednotkové testy zahrnují rozdělení shodných míst, opakovaný výsledek po obnovení, 15 dostupných disciplín pro dva a platné výchozí stavy všech režimů a počtů hráčů. V Chrome a WebKitu prošlo první offline otevření každé z 30 her. Opraveno ukládání neúplné instalace ve WebKitu, který po selhání první instalace při další aktivaci ztrácel prvních 14 souborů. Přidaná samostatná pracovní cache.

| ID | Ověřeno pravidly | Zbývá |
|---|---|---|
| G21 | 2 proti 1, ukončení | test panelu na stole |
| G22 | limit zásahů, 12 kol | výhled odrazu a míření bota |
| G23 | vlastní gól a reset | ladění odrazů od tyčí |
| G24 | současný pád | kresba tuleňů a drift |
| G25 | zákaz zkratek a 6 tratí | průjezd celých okruhů v reálném čase |
| G26 | diagonála a 6 v řadě | čitelnost na 15 × 15 |
| G27 | plný sloupec | animace a poslední místo |
| G28 | překryv a opakovaná střela | přetahování lodí a dokončení celé partie |
| G29 | rychlý míček nad jamkou | kompletní průchody všemi jamkami |
| G30 | dopad na chybějící díl | fyzické dotyky, rozlišit varování také vzorem |

První verze turnaje používala plná kola. Krátké varianty a dobrovolný reakční rozstřel přibyly v další úpravě popsané níže. Stav kol se ukládá mezi výsledky. U přerušeného kola se opakuje stejný seed. Nastavení týmu je zatím pro 2 proti 2. Navazuje G31.

## 3B · Další logika a akce
G31–G40 prošly spuštěním ve WebKitu a Chrome bez sítě. Testy celého vydání s 40 položkami proběhly včetně obou turnajů a obnovení přerušené instalace v obou prohlížečích.

| ID | Ověřeno | Další krok |
|---|---|---|
| G31 | 18 zahrad, trní a květináče | zapracovat výzdobu do mapy |
| G32 | 30 map × 3, pouze jedna kulička | plynulý přelet |
| G33 | 24 sad, výběr shora | propracovat překryvy a náhledy |
| G34 | průsečík řady, sloupce a sektoru | vizuální předpověď sklizně |
| G35 | návrat a reset rychlosti na 12 tratích | ověřit plynulost na iOS |
| G36 | proražení po třech průletech | dlouhý pád |
| G37 | zamknutí vstupu při skoku | průchodnost náhodných úseků |
| G38 | úplná úsečka, jediné přičtení | ovládání klávesnicí |
| G39 | impuls a kontakt na hraně | generátor průletů |
| G40 | odraz jen shora | svědci dosažitelnosti |

## 3C · Tvoření a objevování

G41 a G47 využívají společný editor pixelů, G42 má 12 rozet, G43 tři pokoje, G44 stavby s historií, G45 obláček, G46 pět hraček, G48 písek, G49 chess.js, G50 pět sad a robota. Unit testy pokrývají výplň, obnovu galerie a 20 změn, šachové pozice, jednoznačnost voleb a mezery map. Po rozšíření na 24 různých předloh zbývají další témata vitráží G42, animace reakcí a ověření všech gest na zařízení. Znalostní sady vlajek a zvířat teď mají 15 motivů se dvěma směry otázky. U tří a čtyř hráčů se používá 12 místo 10 úkolů, aby každý hrál stejný počet pokusů.

| ID | Implementace a automatická kontrola | Další krok |
|---|---|---|
| G41 | 24 rozlišitelných kreseb ve 3 velikostech, kontrola palety | ověřit zvětšování dvěma prsty a doplnit vzory |
| G42 | 12 vektorových rozet, výběr barvy | další scény včetně města a zvětšení přidržením |
| G43 | tři pokoje, šest zvířat, 30 doplňků, 10 dvojic | otestovat všechny dvojice, dopracovat vrstvení oděvů |
| G44 | obnova stavby ze zálohy, historie 20 změn | prověřit všechna patra při přiblížení |
| G45 | čtyři aktivity, osm ozdob | více reakcí na gesta a návrat |
| G46 | pět hraček | fyzické testy zvuku a více prstů |
| G47 | vyplnění, kresba a přesná obnova obrazu | klávesnicí ověřit celou sadu nástrojů |
| G48 | tři povrchy, kresba a galerie | vlna po uložení a otočení displeje |
| G49 | chess.js, rošáda přes šach, jezdec, pat a historie | hlubší bot, ověřit krajní remízy |
| G50 | 5 × 30 variant v obou jazycích, 12 map robota | více samostatných motivů a odborná kontrola vlajek |

## 4A · Větší hry

| ID | Implementace a automatická kontrola | Další krok |
|---|---|---|
| G51 | tři arény, blokování střely, návrat a jediné doručení kapky | otestovat delší souhru botů a dvě páčky |
| G52 | šest jednotek, ceny, nezáporná energie, současné zničení bašt | vykreslit dosah na mapě a vyvážit karty |
| G53 | ostrov se sedmi boty, cena a zánik bariér, konec | prověřit průchodnost kruhu a chování při stejném pořadí |
| G54 | 6 × 8 exponátů, zákaz hlasu pro sebe, rozstřel, hádání, vyloučení ze záloh | prověřit předání osmi lidem a přepnutí do pozadí na telefonu |
| G55 | 6 tratí, 3 rozběhy, časovka, body a bezpečné kontrolní body | vyladit těsné dojezdy a souběžné ovládání |
| G56 | 15 map, 3 až 8 vln, obsazené pole, cena, konec po posledním mraku | průchody všemi vlnami na všech mapách |

## 4B · Vlastní tvorba a příběh

| ID | Implementace a automatická kontrola | Další krok |
|---|---|---|
| G57 | rozměry 8 až 24, klíče, brány, přehrání cesty, publikace a opětovná editace kopie | test obnovy přesného času během závodu, náhled dílu před položením |
| G58 | všech šest pořadí ostrovů, 6 postav, 3 hádanky, konec a návrat k osvětlenému majáku | rozšířit portréty, pohyb po cestách a deník |

Trať je sdílená na stejném zařízení v galerii aktuálního profilu. Hlídkám ubíhá čas po tazích. V příběhu se na vybrané místo přeskočí klepnutím, poslední hádanka se řeší otáčením dílů mostu. Všechny položky jsou hratelné vývojové verze s odlišnou úrovní zpracování. Jednoduchá ukázka gesta je sdílená. Některé hry používají symboly nebo jednoduché vektory, před dokončením grafiky zbývají vlastní animace a tvary. Plná dostupnost klávesnicí, shodné chování všech fyzických gest a úplné dohrání katalogu zatím nejsou ověřeny.

## 5 · Ověření a předání

Sestavení `54c9cb0b5f61384e` obsahuje 73 souborů pro offline provoz o celkové velikosti 5 256 412 B a samostatný service worker o velikosti 8 780 B. Během instalace vzniká i dočasná kopie. Instalace závislostí ze zámku proběhla příkazem `npm ci --offline --no-audit --no-fund` s místní cache. npm upozornil na instalační skript fsevents. Typová kontrola, lint a 63 testů Vitest prošly. Produkční build je funkční. Vite upozorňuje na velikost jednoho balíku JavaScriptu a zpracování direktivy use client v knihovně ikon.

[Matice G01–G58](docs/matice.md) uvádí důkazy zvlášť pro jednotlivé hry. [Návod pro rodiče](docs/rodice.md) popisuje přidání na plochu a obnovu. [Soupis verze](docs/release.json) je vázaný na obsah sestavení. Veškeré uvedené výsledky prohlížečů pocházejí z macOS a izolovaných profilů Playwrightu.

| Scénář | Doložený postup | Zbývá |
|---|---|---|
| A01 | HTTP 503 při instalaci G09, zobrazení chyby, opakování, přesné porovnání cest v aktivní cache se soupisem. Skript report.mjs zvlášť ověřil SHA-256 každého souboru. | ztráta Wi-Fi na zařízení |
| A02 | zavření jediné stránky, odpojení prohlížeče, nový panel, otevření všech 58 her a návraty do nabídky. Snímek každého ID. Samostatné testy pro dokončení prvních dvou her, galerii, trať a příběh. | každou mapu a každý zvuk přehrát i fyzicky, vyzkoušet režim letadlo |
| A03 | instalace z místního testovacího serveru, žádný dotaz mimo povolené soubory v testovaném hraní G01, oddělené kontroly sw.js, kontrola hlavičky CSP a externích požadavků, G54 mimo databázi | nezávislé síťové měření všech životních situací |
| A04 | dvě rozdílné pozice G01, přes restart, skrytí hry včetně sluchátka, smazání pouze jednoho profilu a obnova druhého. V Chrome rovněž PIN, soubor a vytvoření kopie, špatná verze. Migrace v1 a validace v testech úložiště. | dlouhodobý souběh otevřených karet, velká data a všechna umístění napříč turnaji |
| A05 | přechod mezi testovacími verzemi workeru. Při chybějícím G20 i umělé výjimce QuotaExceededError v cache zůstala původní verze a postup. Nová cache převzala řízení po zavření stránky. | skutečné vyčerpání úložiště na iOS a změna mezi dvěma platformními verzemi aplikace |
| A06 | v Chrome rozložení 320 × 568, 390 × 844, 768 × 1024 a 1366 × 768 v obou orientacích. Anglické ovládání G01 klávesnicí, omezení pohybu, pauza, obnova skóre po otočení, preference zvuku. | VoiceOver, větší text, kontrast, bezbarvé tvary a všechny hry s klávesnicí |
| A07 | dva i čtyři hráči dokončili tři disciplíny. Kontrola tabulky po obnovení, bodování shody a otočení pořadí v pravidlech. Dva a čtyři současné emulované dotyky v Chrome. Ve WebKitu los pěti i sedmi různých her a dohraná týmová remíza se sdíleným pohárem. | dotyková kapacita fyzického zařízení a dohrání celé série pěti i sedmi her na telefonu |
| A08 | 20 vstupů a odchodů mezi G05, G15 a G47. Po každém návratu nula čekajících snímků a intervalů, na konci žádný aktivní měřený zdroj zvuku. | delší profil paměti s porovnáním po úklidu objektů, zařízení s nižším výkonem |
| A09 | minutu aktivní hry simuluje test Chrome. Ověřená pauza v tahu, prodloužení rodičem a přerušení hokeje v turnaji bez výsledku. Změny dne a hodin ověřují testy pravidel. | přechod půlnoci v otevřené pauze na telefonu |
| A10 | 58 návazných ID, obrázky, překladové dvojice, inicializace všech číslovaných úrovní a variant. Všechny počty hráčů, kontrola dat profilů, testovaná řešení pevných map podle tabulek výše, soupis licencí. | ověřit každý konec hry živou partií a doplnit zbylé průchody i grafiku |

### Měření na Macu

Apple M5, Darwin 27.0.0, mobilní rozměr 390 × 844. Jedno měření na prohlížeč při souběhu testů. Čas se počítá od navigace po první dostupnou kartu v nové stránce bez sítě. Druhý údaj je čas do ověření offline obsahu. FPS vychází z 90 intervalů requestAnimationFrame při hře G05. Údaj o paměti je orientační stav JS haldy před a po testu, bez vynucení garbage collection.

| Prohlížeč | Knihovna | Ověřeno offline | Průměr FPS | 95. percentil snímku | Paměť JS |
|---|---:|---:|---:|---:|---|
| [Chrome 159](docs/measure-chromium.json) | 128 ms | 155 ms | 60 | 16,8 ms | 6 875 764 → 8 381 987 B |
| [WebKit 27.2](docs/measure-webkit.json) | 105 ms | 132 ms | 60 | 18 ms | údaj nedostupný |

### Opravené chyby a hranice ověření

Test klávesnice zachytil okamžité zavření pauzy stiskem Escape. Zamezení výchozí akci při otevření dialogu opravilo chování v obou prohlížečích. Při opakování zkoušky limitu hokej skončil dříve, než měl být přerušen. Zkouška teď používá 54 sekund v hlavolamu a zbytek minuty v turnaji. Test přání ověřuje vybranou hodnotu podle přístupné role seznamu hráčů. U testu bariéry byl odstraněn náhodný souběh se sebráním článku.

Dosud bez fyzického iPhonu, skutečného vícedotykového tabletu, instalace z plochy, provozu na veřejném HTTPS nebo ověření v App Storu. PWA má vlastní webový manifest. Nativní obal není součástí tohoto sestavení. Blíže neurčená přání vybírají pomocí lokálních klíčových slov a filtru počtu hráčů z hotové knihovny. Služba pro generování her za běhu není připojena.

### Výsledek závěrečného běhu

Dne 25. 12. 2026 prošlo nad sestavením `54c9cb0b5f61384e` 21 z 21 scénářů v Chrome a 16 z 16 ve WebKitu. Použity příkazy `npm run test:e2e -- --workers=2` a `npm run test:webkit -- --workers=2`. Sady se překrývají. Při prvním otevření všech her offline se vytvořil i nový profil a po opětovném načtení zůstalo dostupné pokračování poslední hry. WebKit vynechává scénáře vyžadující protokol Chrome, časové limity, kontrolu staženého exportu a velkou sadu velikostí obrazovky. Snímky [knihovny](docs/screens/home-390.png), [přání](docs/screens/wish-390.png), [první hry na tabletu](docs/screens/tablet-G01.png) a [druhé hry na tabletu](docs/screens/tablet-G02.png) jsou pořízené v emulaci.

## Obrázková edice · 25. 12. 2026

Sestavení `d38fffdb685883a7` má 86 ověřených souborů s 5 468 052 bajty, navíc sw.js o 10 081 bajtech. Předchozí záznamy v tomto dokumentu zachycují starší verze. [Obálky](docs/obalky.webp), [výsledky a změny jednotlivých her](docs/iphone.md) a [snímky](docs/matice.md).

Vznikla titulní ilustrace, logo, 58 obálek a osm kreseb pro dolní okraj her. Nové zdroje a postup obnovení obsahuje [popis ilustrací](docs/ilustrace.md). Změny zahrnují rozvržení pro obě orientace telefonu, čitelnější stavy tahu, posouvání kreslicí plochy, práci s více prsty a úpravy obtížnosti vybraných her. Na telefonu je nadále cílem instalovatelná PWA.

TypeScript a lint prošly. Vitest ověřil 66 testů. V Chromu prošlo 25 různých scénářů a ve WebKitu 19 včetně samostatných opakování. Sady se překrývají. Při prvním průchodu WebKit hlásil čekající aktualizaci při první instalaci, selhání opětovného načtení po průchodu katalogem a dva dosud neukončené zvukové zdroje. Opraveno rozlišení čekající verze a první aktivace. Zvukový kontext se nyní pozastaví po ukončení zdrojů. V závěrečném průchodu v obou prohlížečích prošlo i načtení po 58 hrách bez sítě. Jednorázové selhání načtení se nepodařilo spolehlivě přiřadit konkrétní příčině. Kontrola oznámení o aktualizaci se po opravě testu provádí až po návratu z rozehrané hry do knihovny. Prošla v obou prohlížečích. Nový test dotykového tažení a zrušení dotyku proběhl samostatně v Chromu. V obou prohlížečích navíc samostatně prošlo pět otevření nové stránky a pět opakovaných načtení knihovny bez sítě.

Otevřené body zůstávají ve sloupci Zbývá v matici. Před vydáním ověřit na skutečném iPhonu hlavně přerušení gest a zvuku, více prstů, okraje displeje, instalaci z plochy, aktualizaci a opakované spouštění v režimu letadlo. Neproběhlo kompletní dohrání všech režimů a úrovní.

## Ilustrace přímo ve hrách a ovládání palcem · d86df1c0cd791dea

Katalog všech 58 hracích ploch porovnává snímky s obálkami v [obrázkovém přehledu](docs/herna.html). Změny jsou [rozepsané po hrách](docs/iphone.md). Kresby vznikají v `art/play.mjs`. Pět archů obsahuje 167 samostatných otisků a dalších 52 obrázků tvoří podklady her a ovládacích prvků. `dist` obsahuje 143 souborů v soupisu o velikosti 10 225 413 B a samostatný service worker.

Vedle kresby se změnil výběr dílků, přelévání, míření a ovládání po dlouhém tahu. Lupa ukazuje okolí prstu při malování. Zvětšování zachovává střed kresby a stavebnice. Po přerušení hry se uvolní zachycené dotyky. Veškeré změny používají stávající formát uložených her.

Prošlo sestavení s kontrolou typů, lint i 66 jednotkových testů. Kompletní sady prošly v Chromu (26 testů) a WebKitu (20 testů). V obou prošlo 574 měření rozložení a zkouška otevření 58 her bez sítě. Přibyly scénáře pro obě přelévací hry, změnu sloupce, umístění lodi, golf, posun předmětu, pixelovou lupu, šachy a vyslání jednotek na most. V Chromu se navíc pomocí simulace dotyků ověřilo, že přerušená kresba neobsadí krok historie. Snímky pro porovnání čekají na dekódování obrázků.

Testovací počítač běžel na macOS. Ověření na skutečném iPhonu, fyzická vícedotyková zkouška, instalace na plochu a průchod každou úrovní zůstávají otevřené. Jde o instalovatelný web. K veřejnému vydání ani k nasazení do App Storu nedošlo.

## Hratelnost pro 13–15 let · 585ee1e0d9f15092

[Průchod všemi 58 hrami, kritika a srovnávací zápasy](docs/hratelnost.md). Každý detail hry a nápověda v pauze nyní obsahují tříkrokovou ukázku s ručním režimem. Piškvorky a Čtyři v řadě mají plánujícího soupeře, zvýrazněný poslední tah, posuvník pro rozbor a střídání v odvetě. Při pokračování ze staršího uložení lze procházet tahy od okamžiku aktualizace. V lodích lze kontrolovat obranu a obtížnější soupeř využívá pozorované zásahy. Změny zahrnují i šachy, matematiku, čitelnost skóre, hudební načasování a první sekundy několika arkád.

Prošly kontrola typů, lint, 75 jednotkových testů, 29 scénářů v Chromu a 23 ve WebKitu. Přes soukromé HTTPS se zkontrolovalo 143 souborů a spuštění všech 58 her bez sítě. Testy proběhly na Macu včetně mobilního rozlišení. Ověření na fyzickém iPhonu, skupinová hra s více lidmi a zpětná vazba teenagerů zůstávají otevřené.

## Rodinný turnaj na jednom zařízení

[Pravidla pro hráče](docs/rodice.md#rodinný-turnaj) · [Výběr a pořadí](docs/screens/turnaj-vyber.png) · [Tabulka](docs/screens/turnaj-body.png)

Z patnácti disciplín má třináct volitelnou krátkou variantu. Čtyři v řadě a Tichá flotila zůstávají celé. Losování i ruční výběr respektují počet hráčů, povolené hry a týmy. Pořadí jde měnit před startem. Hráči si střídají místa a začátek hry, body zůstávají u původního čísla hráče nebo týmu. Odveta zachová výběr a posune prvního hráče.

Při shodě lze pohár sdílet nebo odehrát tři reakce. Rozstřel používá jen vedoucí hráče, případně jednoho zástupce každého týmu. Jeho výsledek se ukládá zvlášť. Skrytý Bleskový signál nelze spustit ani přes rozstřel. Uložení funguje i pro starší rozehrané turnaje bez nových volitelných polí.

Kontrola ukládání odhalila při okamžitém obnovení stránky po smazání profilu nedokončený zápis. Aplikace nyní zahájí zápis před vykreslením a po předání dat požádá IndexedDB o potvrzení transakce, pokud to prohlížeč podporuje. Stav zápisu hlásí přes `aria-busy`.

Sestavení `57f4a158e88f2ad4` prošlo kontrolou typů, lintem, 79 jednotkovými testy, 31 scénáři v Chromu a 25 ve WebKitu. Navíc prošlo osm opakování původního testu okamžitého obnovení po smazání profilu a samostatná kontrola týmové remízy. V soukromém náhledu přes HTTPS se ověřilo 143 souborů a spuštění všech 58 her bez sítě. Šlo o automatizované testy na Macu s dotykovou emulací. Ovládání více rukama na fyzickém iPhonu zbývá vyzkoušet.

## Hraní palcem · ca0a5e4058d68a67

- [Minigolf](docs/screens/G29.png) má kromě tahu i míření klepnutím, otáčení po dvou stupních a regulaci síly. Ve WebKitu při 320 × 568 stačily na první jamku dva údery, první na 55 % napravo od mantinelu a druhý na 30 % přímo do jamky.
- [Kapesní závody](docs/screens/G25.png) podporují přejetí jedním prstem mezi třemi tlačítky. Automatizovaný řidič v Chromu na první trati dokončil tři kola za 27,28 s. Test pravidel projel všech 18 kombinací trati a obtížnosti bez vracení na trať. Auto bez zásahu po uváznutí počká na pokyn.
- [Mini fotbal](docs/screens/G23.png) rozlišuje odraz od stojícího hráče a aktivní kop. Test zkouší střelu do všech čtyř tyčí, dohrání zápasu proti nehybnému hráči a střelu z rozehrávky.
- [Sumo na ledu](docs/screens/G24.png) zachová směr výpadu po puštění prstu. Náraz předá stejnou rychlost při výměně stran. Klepnutí na páčku v klidu ani zrušené gesto nevyčerpá výpad.
- [Uhni překážce](docs/screens/G30.png) odděluje běh od skoku. Každý má vlastní tlačítko. Ve WebKitu se podařilo přeskočit první rameno a ověřit pruhované varování i zmizení podlahy.

Prošlo 88 jednotkových testů, 35 scénářů v Chromu, 29 ve WebKitu, kontrola typů, lint i produkční sestavení. Soukromý náhled ověřil všech 143 souborů a spuštění všech 58 her bez sítě. Ovládání se testovalo na Macu s emulací mobilního prohlížeče. Zbývá hra více lidmi na fyzickém iPhonu.

## Dotykové ovládání zbývajících 53 her · cc8c719fa9b6a27a

- G01–G06, G09, G31, G32 a G34 dovolují před puštěním zkontrolovat zamýšlený tah nebo snáz opravit chybu.
- G07, G08 a G10–G22 mají úpravy podle způsobu hraní. Hadí louka a Ostrovy vlajek zpracují dvě zatáčky po sobě. V Papírových tancích lze měnit sílu bez posunu směru.
- G26–G28, G33, G35–G40 a G49 ukazují cíl tahu, možnosti pohybu nebo načasování. Ve Spirálové věži určuje otočení délka tahu. Test kontroluje začátek všech dvaceti věží.
- G41–G48 usnadňují práci s drobnými detaily. V půdorysu Kostkového světa lze postupovat po vrstvách. První předloha prošla testem od prvního bloku po uložení.
- G50–G58 rozlišují krátká klepnutí, tažení a souběžné dotyky podle hry. Na Ostrově posledního světla lze řídit a držet puls zároveň. Stavitel tratí vrátí celou čáru i výměnu mřížky. Rada u majáku reaguje na polohu bedny.

[Ovládání všech her a výsledky měření](docs/iphone.md) doplňují krátké automatizované partie ve WebKitu. Prošlo 94 jednotkových testů, 38 scénářů ve WebKitu a 45 v Chromu, kontrola typů, lint i produkční sestavení. V každém prohlížeči prošlo všech 574 kontrol rozložení. Soukromý náhled na novém sestavení ověřil 143 offline souborů a spuštění všech 58 her bez sítě. Na předchozím sestavení jeden průchod skončil chybou dekódování obrázku. Kontrola nově hlásí konkrétní hru a soubor. Příčina tohoto jednotlivého výpadku zůstala neověřená.

Zbývá zkouška v Safari a z plochy na skutečném iPhonu, zejména přerušení dotyku systémovým gestem, ovládání dvěma palci a čitelnost drobných polí. Automatizace nepokrývá dohrání všech úrovní ani hodnocení hráči ve věku 13–15 let.

## Partie do konce · a4b65d966c605b2f

[Výsledky všech 58 her](docs/partie.md) rozlišují simulace pravidel, přehrání řešení a testy v mobilním prohlížeči. U her na rekord je výsledkem konec pokusu, u tvorby uložené dílo nebo dokončená aktivita.

- Nápověda pro Vodopád drahokamů a Zahradu přání bere v úvahu dílčí cíle. Na Pohodu dokončila všech 48 map.
- Polární hokej po uvolnění puku mění úhel vhazování. Devadesát testovacích partií skončilo pátým gólem. V Papírových tancích umí soupeř najít střelu odrazem.
- Řízení stačí na všech šest tratí Kapesních závodů a všech 20 Spirálových věží v každé obtížnosti. Obrana sadů prošla 45 kampaněmi od prvního sázení až po poslední mrak.
- Přibyly testy vybarvení, tvorby, matu, početního kvízu a deseti tras robota v mobilním rozložení. Na Macu prošlo 124 jednotkových testů, 47 scénářů ve WebKitu a 54 v Chromu. Přes soukromé HTTPS se ověřilo 143 souborů a offline spuštění všech 58 her ve WebKitu.

Na fyzickém iPhonu zbývá ověřit přesnost gest, chování při přerušení a délku zápasů s hráči ve věku 13–15 let.

## První partie na telefonu · a66e660aecc60e13

- Český úvod ke každé z 58 her popisuje cíl a první tah. Test v souboru `tests/lessons.spec.ts` otevírá každou hru ve třech režimech na obrazovkách 320 × 568 a 568 × 320 a kontroluje, zda se první nabídka vejde bez posouvání.
- [Uhni překážce](docs/screens/G30.png) v jednom hráči čeká na první klepnutí do kola. V Pohodě a Klasice počká i na první skok z pruhů. Při hře více lidí zůstávají samostatné páčky. Simulace se řídila výzvami ve hře s pěti různými prodlevami až do 400 ms. Ve všech třech obtížnostech přežila 60 sekund.
- [Obrana sadů](docs/screens/G56.png) ukazuje dráhy mraků a navrhuje, kam postavit střelce. Před spuštěním vlny vrátí lopatka vodu za nově umístěné rostliny. V prvním sadu se před další vlnou doplní voda potřebná na ochranu nových řad. Na všech třech obtížnostech stačilo v prvním sadu sázet podle značek +.
- V mobilním WebKitu na Macu dokončil automat na Klasiku minutu na plošině za 39 klepnutí a tři vlny v prvním sadu s 80 body a všemi třemi životy. Čitelnost pokynů během hry a pohodlí při držení telefonu je ještě potřeba ověřit s hráči na fyzickém iPhonu.

## První tah ve zbývajících 56 hrách · 4b0245cfbd365caf

Po hrách Uhni překážce a Obrana sadů prošlo dalších 56 her dvěma krátkými průchody v mobilním WebKitu při rozměru 390 × 844. Automat v každé hře vyzkoušel první akci přes uživatelské rozhraní. V jednotlivých hrách se liší rozsah změn i délka zkoušky. Podrobnosti jsou v [přehledu ovládání](docs/iphone.md).

- U hlavolamů se dá opravit nepřesné klepnutí. Barevná laboratoř zachová vybranou baňku, Šachová zahrada figurku. V Tiché flotile hra vysvětlí, proč na dané místo nelze loď postavit.
- V sólovém fotbalu, sumu, obou ostrovních arénách a štafetě jde řídit přímo na hrací ploše. První tah spustí čas i soupeře. V štafetě lze současně řídit a skočit druhým palcem.
- V Kuličce nad městem stačilo na první trati na Klasiku držet směr vzhůru. Výsledný čas byl 6,15 s. V Letu lampionu vedlo sedm klepnutí podle nápovědy přes první tři brány.
- Ve vitrážích a u kostek se liší pokyny pro volnou tvorbu a práci podle předlohy. Záhada v muzeu vyžaduje podržení karty před předáním telefonu. Stavitel tratí při zkoušení mapy vysvětlí zablokovaný krok.
- [Testy prvních tahů](tests/first-move.spec.ts) doplňují kontroly dokončených partií, práce s galerií a čitelnosti pokynů. Soukromý náhled přes HTTPS ověřil 143 souborů a spuštění všech 58 her bez sítě včetně načtení obrázků. Při dřívějším běhu se dvě pozadí ve WebKitu jednou nenačetla. Na tomto sestavení uspělo i 72 samostatných načtení obou pozadí bez sítě.

Zkoušky proběhly na Macu. Zbývá pozorovat první hru skutečných hráčů na fyzickém iPhonu, hlavně při řízení a skoku současně.
