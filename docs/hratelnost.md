# Jak se hraje milión koček ve 13–15 letech

V mobilním Chromu jsem zadal herní vstupy ve všech 58 hrách. Ve WebKitu jsem zopakoval vybrané situace včetně přechodu silnice a matematického kvízu, kde první pokus skončil předčasně. Šlo o krátké partie, tahy, gesta a práci v editorech na obrazovce 390 × 844. U her pro více lidí jsem ovládal jednotlivá místa postupně. Posuzoval jsem, zda jde změnit taktiku, co se dá vyčíst z prohry a proč má smysl odveta. Jsou to moje úsudky při automatizovaném hraní. Skuteční teenageři se testu neúčastnili.

## Co mě při hraní nejvíc zarazilo

**Piškvorky.** Stačilo zahrát pět polí vedle sebe. Soupeř si otevřené trojice nevšímal a po čtvrtém křížku už nemohl zablokovat oba konce. Po výhře desku zakryla obálka. V nové Klasice soupeř narušil stejný postup. Výzva počítá až čtyři půltahy a vyhodnocuje i mezery uprostřed řady. [Ukázka ovládání](screens/piskvorky-navod.png) předvede dokončení řady. [Závěr partie](screens/partie.png) se dá procházet posuvníkem i po jednotlivých tazích. V odvetě se střídá první hráč.

**Překážky.** V první zkoušce G30 mě rameno vyřadilo za 0,4 s. Výsledek byl „Paráda!“ a rekord 0. Po změně rozjezdu jsem měl v další zkoušce na první skok zhruba 1,8 s. Skočil jsem příliš brzy a prohrál. Teď je jasné, co příště změnit. V G53 jsem při pohybu přišel během dvou sekund o tři životy. Nově mají všichni dvě sekundy na rozestavení a po zásahu krátký štít.

**Obtížnost.** Když se úroveň jmenuje Výzva, očekávám, že budu muset změnit způsob hry. V lodích teď soupeř odhaduje volné místo pro lodě podle známých zásahů, v šachu si kontroluje odpověď na tah a při počítání přicházejí na řadu rovnice, procenta, mocniny a pořadí operací. Snadný režim zůstal dostupný pro společné hraní s mladšími sourozenci.

## Zápasy proti původnímu soupeři

Nový soupeř vyhrál všech 80 srovnávacích partií. V každé kombinaci hry a obtížnosti odehrály oba algoritmy deset dvojic se střídáním prvního tahu. Ve všech případech se začínalo na prázdné desce s počáteční hodnotou generátoru `15721 × číslo dvojice`. Starý algoritmus odpovídal revizi `7a474b0` s upraveným číslem hráče pro možnost začínat. Časy výpočtu pocházejí z Vitestu na Macu. Jde o porovnání dvou konkrétních algoritmů, sílu proti člověku musí ověřit živé partie.

| Hra | Režim | Výhry nové verze | Nejpomalejší výpočet nové verze |
|---|---|---|---|
| Piškvorky | Klasika | 20 z 20 | 2 ms |
| Piškvorky | Výzva | 20 z 20 | 43 ms |
| Čtyři v řadě | Klasika | 20 z 20 | 1 ms |
| Čtyři v řadě | Výzva | 20 z 20 | 5 ms |

## Poznámky po jednotlivých hrách

Každá hra teď má ilustrovanou ukázku v detailu i přes **Pauza → Jak hrát**. Tlačítkem s číslem přejdeš o jeden krok dál. V režimu omezeného pohybu se obrázky mění jen ručně. Následující tabulka rozlišuje hotové zásahy a výhrady, které zůstávají otevřené.

| Hra | Vyzkoušená situace a hodnocení | Úprava nebo otevřený bod |
|---|---|---|
| G01 · Zahrada tvarů | Tři dílky na levém okraji. Hned se začíná řešit, kam se vejde další sada. | Ukázka ilustruje přesný tvar i mezeru. |
| G02 · Vodopád drahokamů | Výměna sousedů dala body a spotřebovala tah. Body samy nevysvětlí cíl mapy. | Ukázka ukazuje, která trojice po výměně zmizí. |
| G03 · Barevná laboratoř | Přelití do prázdné baňky. První tah je jasný, plánování začíná při ubývání místa. | Ukázka rozlišuje výběr zdroje a cíle. |
| G04 · Číselné ostrovy | Po střídání čtyř směrů vznikla osmička. Náhodné tahy zpočátku stačí. | Ukázka vysvětluje sloučení. Dlouhodobou obtížnost je ještě třeba ověřit. |
| G05 · Ovocná mísa | Několik shozů za sebou. Čekání na uvolnění dalšího ovoce se snadno zamění za nefunkční dotyk. | Ukázka odděluje míření a puštění. |
| G06 · Světelné stezky | Jedním tahem jsem zaplnil čtyři pole. Písmena usnadňují sledování vlastní čáry. | Ukázka propojuje shodná písmena. |
| G07 · Polární hokej | Přejetí od vlastní branky ke středu. Záleží na úhlu a rychlosti. | Ukázka rozlišuje pohyb pálky a odlet puku. |
| G08 · Bleskový signál | Čekání na květ a jeden stisk. Zpoždění automatizovaného stisku nevypovídá o lidské reakci. | Ukázka čeká na rozkvět. |
| G09 · Pexeso | Po neshodě jsem zkusil další kartu. Obtížnost stojí hlavně na počtu párů. | Ukázka otáčí dvě různá místa. |
| G10 · Věž v oblacích | Přesný překryv dal dva body. Původně se okamžité skóre rozcházelo s horní lištou. | Lišta přebírá body průběžně. |
| G11 · Volná cesta | Jeden odjezd, dva zablokované pokusy. Odhad volného směru je podstatnější než rychlost stisku. | Ukázka nejdřív vykreslí trasu, pak vůz odjede. |
| G12 · Zátoka bublin | Šikmá střela odstranila bubliny. Při přímé střelbě není nutné využít stěnu. | Ukázka předvede zamíření a odpálení. Odraz by zasloužil samostatný příklad. |
| G13 · Dílna | Tři šrouby, z toho dva v rezervě. Nejdřív se vyplatí sledovat znak krabičky. | Ukázka přesouvá vhodný šroub stranou. |
| G14 · Větrné stuhy | Uvolnil jsem dvě stuhy. Na větších mapách hrozí záměna překrývajících se cest. | Ukázka vysvětluje směr odjezdu. |
| G15 · Hudební kapky | První pokus bez bodu. Při opakování dva zásahy za 150 bodů. | Přímo v dráze je vidět časná či pozdní reakce, zásah a pokyn k držení. |
| G16 · Lesní pošta | Skok a dvě změny dráhy. Ve vysokém tempu je důležité vidět vzdálenost i skóre. | Lišta se aktualizuje během běhu, ukázka předvede skok. |
| G17 · Skok v rytmu | Po nárazu se aktuální postup vrátil pod maximum. Možnost zkusit úsek znovu je důležitá. | Ukázka předvede načasování před překážkou. |
| G18 · Hadí louka | Dvě otočení. Při hře ve více lidech bude na telefonu obtížnější sledovat malé hlavy. | Ukázka ilustruje pohyb k potravě. Čitelnost pro čtyři lidi zůstává k ověření. |
| G19 · Ostrovy vlajek | Obrat mimo vlastní barvu. Dostat se ven je snazší než bezpečný návrat. | Ukázka ukazuje zatáčení. Uzavření oblasti by si zasloužilo druhou scénu. |
| G20 · Hladová planeta | Dlouhý tah směrem k předmětům. Množství objektů zpočátku rozptyluje. | Ukázka propojuje sběr a růst. |
| G21 · Přetahovaná | Série stisků. Proti živému soupeři dává krátký souboj větší smysl než opakování o samotě. | Ukázka předvede oddělené stisky. |
| G22 · Papírové tanky | Zamíření, zesílení střely a výstřel. Potvrzení snižuje riziko odpálení omylem. | Ukázka znázorňuje tah od tanku. |
| G23 · Mini fotbal | Rozjezd a obrat. K míči je třeba přijet ze správné strany. | Ukázka ukazuje rozjezd před dotykem. |
| G24 · Sumo na ledu | Po výpadu jsem rychle prohrál první bod. Zbrklé puštění je riskantní. | Ukázka odděluje jízdu od výpadu. |
| G25 · Kapesní závody | Krátké a delší zatáčení. Prosté klepání nestačí. | V ukázce je vidět délka držení. |
| G26 · Piškvorky | Pět stejných tahů v řadě původně stačilo na výhru. | Plánování, bloky, poslední tah, rozbor partie a střídání začátku. Malá deska má vlastní ukázku. |
| G27 · Čtyři v řadě | Opakovaně jsem házel do středu. Sloupec s okamžitým ziskem může připravit výhru soupeři. | Soupeř zkoumá až šest půltahů včetně dopadu dalšího žetonu. Přibylo přehrávání jako v G26. |
| G28 · Tichá flotila | Rozmístění lodí, zamíření a střela. Při útoku mi chyběl přehled o vlastní obraně. | Přepnutí na vlastní flotilu zachová míření. Výzva odhaduje možné pozice lodí. |
| G29 · Zahradní minigolf | Jedna rána z osmi. Intuitivně se nabízí švih dopředu, ale ve hře se natahuje dozadu. | Ukázka odděluje směr natažení a letu míčku. |
| G30 · Uhni překážce | První zásah přišel téměř ihned. | Pozvolný rozjezd, pokyn ke skoku a věcný výsledek. |
| G31 · Zahrada přání | Po výměně ubyla jedna překážka ze čtyř. Cíl je zajímavější než samotné sbírání bodů. | Ukázka vytváří trojici vedle trní. |
| G32 · Kuličkové věže | Přesun horní kuličky. Text původně mluvil o baňkách. | Opravený cíl a samostatná ukázka přesunu jediné kuličky. |
| G33 · Půdní poklady | Tři viditelná jablka ihned dala 30 bodů. Úvod je snadný. | Ukázka výběru vrchní hračky. Pozdější úrovně je potřeba hodnotit zvlášť. |
| G34 · Dřevěná mozaika | Položené dílky bez zaplnění řady nepřinesly body. Nápis zamlčoval možnost vyplnit čtverec. | Doplněný cíl a náhled dokončení bloku 3 × 3. |
| G35 · Kulička nad městem | Rozjezd po první lávce. Rozhodující je včas zabrzdit. | Ukázka předvede vedení kuličky. |
| G36 · Spirálová věž | Posunutí výseče pod kuličkou. Není zřejmé, že se posouvá právě patro. | Ukázka hýbe patrem, dokud kulička nepropadne. |
| G37 · Cesta k rybníku | Po prvním bodu další skok skončil pádem. Rychlé opakování bez plánování je trestané. | Ukázka skoku a věcné ukončení kola. |
| G38 · Švih štětcem | První dva švihy minuly, při opakování jsem zasáhl dva balónky. | Ukázka protažení celou řadou a průběžné skóre. |
| G39 · Let lampionu | Tři krátké stisky před bránou. Důležitý je odstup mezi nimi. | Ukázka dvou zdvihů a mezery. |
| G40 · Skokan v korunách | Po prvním delším podržení jsem spadl mimo start. | Širší spodní větev pro návrat a první větev přímo nad ní. |
| G41 · Barvy podle čísel | Výběr odstínu a první správně vybarvené pole z 576. Celý obrázek je dlouhý úkol. | Ukázka souvislého tahu místo stovek jednotlivých klepnutí. |
| G42 · Ateliér vitráží | Výběr barvy a vyplnění sklíčka. Trojúhelníky vyžadují přesnější zásah. | Ukázka propojuje odstín s vybraným dílem. |
| G43 · Dům příběhů | Přidal jsem déšť a květinu. Samotné přidávání dekorací rychle zevšední. | Ukázka odhaluje jednu kombinaci předmětů. |
| G44 · Kostkový svět | Výběr materiálu a pokus položit blok. Malá izometrická pole zůstávají náročná. | Ukázka ukazuje vztah materiálu a políčka. |
| G45 · Můj obláček | Dvě akce a jedna hvězda. Pro staršího hráče je to spíš krátká oddechovka. | Ukázka krmení. Hra má dál omezenou strategickou hloubku. |
| G46 · Hravá dílna | Bubliny a setrvačník. Příjemné pro zkoušení dotyků, chybí dlouhodobý cíl. | Ukázka pracuje se dvěma bublinami. Volné hraní zůstává bez skórové soutěže. |
| G47 · Pixelový sešit | Dva protínající se tahy. Přesná kresba závisí na lupě. | Ukázka ilustruje plynulý tah přes více buněk. |
| G48 · Písečná pláž | Kříž dvěma tahy. Spíš prostor na kreslení než hra na rekord. | Ukázka kreslí stopu jedním prstem. |
| G49 · Šachová zahrada | Zahájení e4 a vývin jezdce. Starý soupeř ve Výzvě přehlížel i okamžitou odpověď. | Kontrola napadených figur, vývinu a matu v příštím tahu. Síla nebyla měřena ratingem. |
| G50 · Výpravy za poznáním | Čtyři správné odpovědi v Klasice. Pouhé sčítání bylo na Výzvu slabé. | Oddělené úrovně počítání, 30 příkladů pro každou, zvláštní ukázka pro robota. |
| G51 · Strážci pramenů | Přesun páčkou a puštění. Cíl může zaniknout mezi střelami. | Ukázka zdůrazňuje sběr kapky. |
| G52 · Mosty a bašty | Vyslání jednotky snížilo energii z pěti na tři. Zásadní je poznat místo nasazení. | Ukázka předvede výběr a cestu u hradu. |
| G53 · Ostrov posledního světla | Původně dva zbývající životy během úvodního přesunu. | Po úpravě všech pět během stejného úseku. Ochrana platí pro hráče i boty. |
| G54 · Záhada v muzeu | Soukromé odkrytí a předání druhému hráči. Kvalita dedukce závisí na skupině. | Ukázka doby držení s fiktivní kartou. Skupinovou zábavnost nelze ověřit automatizací. |
| G55 · Bláznivá štafeta | Změna směru a puštění páčky. Překážku je nutné číst s předstihem. | Ukázka propojuje puštění se skokem. |
| G56 · Obrana sadů | Dva střelci vyčerpali úvodní zásobu před první vlnou. Volba řádků má důsledky. | Ukázka ilustruje výběr střelce a jeho umístění před mrak. |
| G57 · Stavitel tratí | Nakreslení zdi a přepnutí do testovacího běhu. Možnost stavět pro kamaráda je silná stránka. | Ukázka stavby jedním tahem. |
| G58 · Cesta za majákem | Rada a nalezení Mícy. Pomoc usnadňuje orientaci, může ale prozradit řešení. | Ukázka výběru postavy bez prozrazení hádanky. |
