# Milión koček na telefonu

[Obálky vedle her](herna.html) · [Katalog](obalky.webp) · [Tři hry na telefonu](screens/edice.webp) · [Herní scénáře a otevřené body](matice.md)

Sedm rozměrů obrazovky v CSS pixelech pokrývá pohled na výšku i na šířku. Měření používá 320 × 568, 375 × 667, 390 × 844, 430 × 932, 568 × 320, 667 × 375 a 844 × 390. Pro 58 výchozích konfigurací a 24 konfigurací s nejvyšším nabízeným počtem hráčů to dává 574 kontrol v každém prohlížeči.

Test měří šířku dokumentu, spodní okraj hrací plochy a přetečení textu v nabídkách tahů, odpovědích a směrovém ovládání. Zvlášť zkouší přiblížení a přesun plátna, vrácení tahu v písku, přetažení pěšce, kresbu souvislé zdi a nápovědu na prvním ostrově. V testu je přesun plátna ověřen zapnutím režimu ruky. V tomto testu jsou tahy simulované myší, klepnutí dotykem. Další test v Chromu simuluje dotykové tažení a jeho zrušení v míse s ovocem a ve fotbale i přetažení pěšce. Soubory phone-chromium.json a phone-webkit.json obsahují naměřené rozměry pro výchozí stav každé hry v češtině. Záporná hodnota excess udává volné pixely pod plochou.

Na šířku je plocha vlevo, ovládání vpravo. U hry Mosty a bašty pro dva má každý hráč svůj okraj. Na výšku se přebytečná plocha může vyplnit jedním z osmi obrázků. Při nedostatku místa má přednost hra. Široké palety se posouvají vodorovně.

Měření pochází z Playwrightu na macOS. Nezahrnuje chování skutečných okrajových gest iOS, změny výšky lišt Safari, přidání na plochu, stav při telefonním hovoru ani fyzickou zkoušku dosahu palce na různých telefonech. Tyto kontroly a dohrání všech režimů zůstávají otevřené.

## Výsledky sestavení d86df1c0cd791dea

V Chromu i WebKitu prošlo všech 574 kontrol výchozího rozložení bez přetečení. V obou prohlížečích se podařilo otevřít všech 58 her bez sítě a nakonec znovu načíst knihovnu. V samostatné zkoušce se v každém prohlížeči knihovna bez sítě úspěšně otevřela v pěti nových kartách a po pěti obnoveních. Při měření 20 přechodů se po skončení nezjistily aktivní zdroje zvuku. Údaje z krátkého vzorku 90 snímků v Ovocné míse platí pro testovací Mac.

| Prohlížeč | První karta z místní kopie | Ověření offline souborů | Průměr snímků za sekundu |
|---|---:|---:|---:|
| Chrome 159 | 106 ms | 186 ms | 60 |
| WebKit 27.2 | 148 ms | 233 ms | 60 |

## Co se změnilo

Samostatné scénáře navíc zkoušejí přelití barvy a přenesení kuličky tahem, změnu sloupce při pokládání žetonu, zrušení umístění lodi, natažení golfové rány, přesun v pokojíčku, lupu u pixelů, zvýraznění šachových tahů a vyslání figurky dotykem cesty. Chrome také simuluje přerušenou kresbu a kontroluje, že po ní nevznikne krok v historii.

| Hra | Nová kresba a ovládání | Snímek |
|---|---|---|
| G01 · Zahrada tvarů | Dílky s květy ukazují, které řady a sloupce se po položení zaplní. Při tažení vidíš dílek o políčko nad prstem. | [Zobrazit](screens/G01.png) |
| G02 · Vodopád drahokamů | Každý druh kamene má vlastní výbrus. Po chvíli bez tahu napoví dvojice políček. | [Zobrazit](screens/G02.png) |
| G03 · Barevná laboratoř | Barvy vidíš v baňkách s hrdlem. Přelévat můžeš klepnutím i tahem mezi baňkami. | [Zobrazit](screens/G03.png) |
| G04 · Číselné ostrovy | Čísla leží na papírových kartičkách nad kopci. Příchod kartičky zvýrazní krátký pohyb. | [Zobrazit](screens/G04.png) |
| G05 · Ovocná mísa | Mísa má malovaný okraj. Obrys ukazuje, kam se ovoce při současném rozložení vejde. Pusť prst pro hod. | [Zobrazit](screens/G05.png) |
| G06 · Světelné stezky | Hvězdné nebe a barevné konce tras zůstávají vidět pod cestou. Poslední krok na aktivní trase můžeš vrátit. | [Zobrazit](screens/G06.png) |
| G07 · Polární hokej | Pálky mají kreslená madla. Při dotyku je pálka mírně před prstem, takže vidíš puk. | [Zobrazit](screens/G07.png) |
| G08 · Bleskový signál | Sleduj poupě na stonku. Signál přijde až s otevřením květu. Ve více hráčích má každý vlastní část plochy. | [Zobrazit](screens/G08.png) |
| G09 · Pexeso | Karty mají kočičí rub a kreslené obrázky. Pozice v mřížce se při otočení nemění. | [Zobrazit](screens/G09.png) |
| G10 · Věž v oblacích | Věž roste nad městem. Při srovnání s předchozím patrem pomůže barevná značka. | [Zobrazit](screens/G10.png) |
| G11 · Volná cesta | V autech sedí kočky. Po výběru můžeš odjezd potvrdit na autě nebo větším tlačítkem Vyjet. | [Zobrazit](screens/G11.png) |
| G12 · Zátoka bublin | Mezi rybami míříš perlou. Přerušovaný kroužek ukazuje výslednou pozici i po odrazu od stěny. | [Zobrazit](screens/G12.png) |
| G13 · Dílna | Šrouby sedí ve dřevě. Podržením uvidíš značku dalšího šroubu, vyjetím prstu mimo destičku výběr zrušíš. | [Zobrazit](screens/G13.png) |
| G14 · Větrné stuhy | Vrabec sedí na ocásku stuhy, šipka ukazuje volný konec. Hustou mapu lze přiblížit. | [Zobrazit](screens/G14.png) |
| G15 · Hudební kapky | Noty padají na klaviaturu. Stisk obarví klávesu i její dráhu a druhý prst může držet další tón. | [Zobrazit](screens/G15.png) |
| G16 · Lesní pošta | Liška v čepici sbírá dopisy pod městem. Ovládáš ji gesty nebo čtyřmi většími směrovými tlačítky. | [Zobrazit](screens/G16.png) |
| G17 · Skok v rytmu | Kočka skáče před kopci. V prvních dvou obtížnostech šipka nad překážkou ukáže chvíli pro odraz. | [Zobrazit](screens/G17.png) |
| G18 · Hadí louka | V trávě hledáš červené jablko. Hlava s jazýčkem hned ukáže zadaný směr dalšího kroku. | [Zobrazit](screens/G18.png) |
| G19 · Ostrovy vlajek | Vlajky na mělčině označují domov. Bíle lemovaná stopa ukazuje neuzavřenou část cesty. | [Zobrazit](screens/G19.png) |
| G20 · Hladová planeta | Žlutá planeta zůstává před předměty. Po dlouhém tahu stačí krátký pohyb zpět pro změnu směru. | [Zobrazit](screens/G20.png) |
| G21 · Přetahovaná | Dvě kočky drží lano přímo na tlačítkách. Zlatá značka ukazuje, kdy lze znovu zabrat. | [Zobrazit](screens/G21.png) |
| G22 · Papírové tanky | Kolem tanku na tahu je prstenec. Neprůjezdné směry se nedají stisknout. | [Zobrazit](screens/G22.png) |
| G23 · Mini fotbal | Modří střílejí doprava a červení doleva. Směr ukazují šipky, míč se odráží od tyčí. Soupeř si najíždí za míč a míří na volnou stranu branky. | [Zobrazit](screens/G23.png) |
| G24 · Sumo na ledu | Táhni páčkou a pusť pro výpad ve směru tahu. Návratem páčky na střed výpad zrušíš. Kroužek ukazuje zbývající čas do dalšího výpadu. | [Zobrazit](screens/G24.png) |
| G25 · Kapesní závody | V sólu přejížděj palcem mezi směry a brzdou. Hledej žlutou bránu před modrým autem. Ve více hráčích brzdí obě šipky najednou. Po návratu na trať stiskni šipku. | [Zobrazit](screens/G25.png) |
| G26 · Piškvorky | Na papíře můžeš před puštěním posunout kreslený křížek nebo kolečko. Ve zvětšení posouváš desku. | [Zobrazit](screens/G26.png) |
| G27 · Čtyři v řadě | Tečkovaná dráha vede až k místu dopadu žetonu. Posuň prst do jiného sloupce pro opravu. | [Zobrazit](screens/G27.png) |
| G28 · Tichá flotila | Náhled lodi ukazuje celou délku ještě před položením. Vyjetím mimo desku tah zrušíš. | [Zobrazit](screens/G28.png) |
| G29 · Zahradní minigolf | Klepni na cíl, dolaď směr a sílu a dej Odpal. Tečky ukážou začátek dráhy i odraz. Pro rychlý úder táhni odkudkoli zpět a pusť. Návrat prstu na začátek úder zruší. | [Zobrazit](screens/G29.png) |
| G30 · Uhni překážce | Páčka řídí pohyb. Skočíš krátkým klepnutím nebo vlastním tlačítkem. Pruhy a vykřičník varují 1,2 s před zmizením dílu. | [Zobrazit](screens/G30.png) |
| G31 · Zahrada přání | Na zeleném podkladu jsou vidět výbrusy, trny a květináče. Pro výměnu stačí krátký tah. | [Zobrazit](screens/G31.png) |
| G32 · Kuličkové věže | Kuličky mají odlesk a oddělené obrysy. Mezi dvěma věžemi lze přetáhnout jedinou kuličku. | [Zobrazit](screens/G32.png) |
| G33 · Půdní poklady | Na půdě najdeš dvanáct kreseb hraček. Číslo v rohu označuje počet karet ve sloupci. | [Zobrazit](screens/G33.png) |
| G34 · Dřevěná mozaika | Květinové kostky leží na dřevěném podkladu. Před položením se vyznačí dokončované řady. | [Zobrazit](screens/G34.png) |
| G35 · Kulička nad městem | Nad střechami vede kuličku přerušovaná čára ve směru pohybu. Po dlouhém tahu lze rychle změnit směr. | [Zobrazit](screens/G35.png) |
| G36 · Spirálová věž | Kulička padá před nočním městem. Prstenec ukazuje, kdy je pod ní otvor. | [Zobrazit](screens/G36.png) |
| G37 · Cesta k rybníku | Žabka skáče na lekníny s květy. Krátce před dopadem si zapamatuje další gesto. | [Zobrazit](screens/G37.png) |
| G38 · Švih štětcem | Malované balónky protínáš stopou štětce. Při třech zásazích jedním tahem stopa zezlátne. | [Zobrazit](screens/G38.png) |
| G39 · Let lampionu | Lampion s květem letí nad městem. Šipka ukazuje první vzlet a v prvních dvou obtížnostech je označen střed brány. | [Zobrazit](screens/G39.png) |
| G40 · Skokan v korunách | Z větví trčí lístky. Tečky pod kočkou pomáhají srovnat se s větví při dopadu. | [Zobrazit](screens/G40.png) |
| G41 · Barvy podle čísel | Na papírové mřížce vyniknou políčka vybrané barvy. Lupa ukáže devět polí kolem prstu. | [Zobrazit](screens/G41.png) |
| G42 · Ateliér vitráží | Vitráž má tmavé obrysy na hvězdném podkladu. Při přiblížení zůstane střed kresby na místě. | [Zobrazit](screens/G42.png) |
| G43 · Dům příběhů | V malovaném pokojíčku je na výběr 36 kreseb. Předmět držíš za místo, kde ses ho dotkl. | [Zobrazit](screens/G43.png) |
| G44 · Kostkový svět | Kostky mají zvlášť vykreslené stěny. Přiblížení zachová střed stavby, aby ses nemusel vracet k předloze. | [Zobrazit](screens/G44.png) |
| G45 · Můj obláček | Obláček střídá osm ozdob klobouku. Hvězda má větší dotykovou plochu než samotná kresba. | [Zobrazit](screens/G45.png) |
| G46 · Hravá dílna | Dílna dostala ozubené kolo a vlny. Kamínky se pohybují po jemnějších krocích. | [Zobrazit](screens/G46.png) |
| G47 · Pixelový sešit | Lupa ukazuje okolí malovaného pixelu a přiblížení drží střed kresby. Zrušení dotyku nezapíše tah. | [Zobrazit](screens/G47.png) |
| G48 · Písečná pláž | Pobřeží lemuje pěna a písek má zrno. Mušli i kamínek můžeš před puštěním přesunout. | [Zobrazit](screens/G48.png) |
| G49 · Šachová zahrada | Dvanáct kreseb nahrazuje znaky figurek. Při tažení se hned označí možné tahy i braní. | [Zobrazit](screens/G49.png) |
| G50 · Výpravy za poznáním | Otázky doprovází robot. Při sestavování jeho cesty vrátíš krok klepnutím na předchozí pole. | [Zobrazit](screens/G50.png) |
| G51 · Strážci pramenů | Kapky mají tvář a pramen protéká lesem. Po sebrání vede tečkovaná cesta na základnu. | [Zobrazit](screens/G51.png) |
| G52 · Mosty a bašty | Na mostech mezi věžemi se pohybují figurky. Vyslat je můžeš šipkou nebo přímo na cestě u hradu. | [Zobrazit](screens/G52.png) |
| G53 · Ostrov posledního světla | Na nočním ostrově sbíráš hvězdy. Puls můžeš držet a přerušovaný obrys ukazuje směr stavby zdi. | [Zobrazit](screens/G53.png) |
| G54 · Záhada v muzeu | Kočka za lupou zakrývá roli. Při puštění, ztrátě zaměření nebo vyjetí z karty se tajemství opět skryje. | [Zobrazit](screens/G54.png) |
| G55 · Bláznivá štafeta | Běžce doprovází pták se štafetou. Zlatý kroužek se objeví v dosahu skoku před překážkou. | [Zobrazit](screens/G55.png) |
| G56 · Obrana sadů | Sběrač, stromy a plot stojí proti mrakům. Před puštěním můžeš posunout náhled na sousední pole. | [Zobrazit](screens/G56.png) |
| G57 · Stavitel tratí | Na papíře stavíš cihlové zdi, brány a hlídky. Lupa se při zkoušce tratě zaměří na kočku. | [Zobrazit](screens/G57.png) |
| G58 · Cesta za majákem | Každý ostrov má vlastní pobřeží. Obyvatelé i poklady jsou kreslení a bednu lze ze správné strany také táhnout. | [Zobrazit](screens/G58.png) |
