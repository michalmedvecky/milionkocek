# Milión koček na telefonu

[Obálky vedle her](herna.html) · [Katalog](obalky.webp) · [Tři hry na telefonu](screens/edice.webp) · [Herní scénáře a otevřené body](matice.md)

Sedm rozměrů obrazovky v CSS pixelech pokrývá pohled na výšku i na šířku. Měření používá 320 × 568, 375 × 667, 390 × 844, 430 × 932, 568 × 320, 667 × 375 a 844 × 390. Pro 58 výchozích konfigurací a 24 konfigurací s nejvyšším nabízeným počtem hráčů to dává 574 kontrol v každém prohlížeči.

Test měří šířku dokumentu, spodní okraj hrací plochy a přetečení textu v nabídkách tahů, odpovědích a směrovém ovládání. Zvlášť zkouší přiblížení a přesun plátna, vrácení tahu v písku, přetažení pěšce, kresbu souvislé zdi a nápovědu na prvním ostrově. V testu je přesun plátna ověřen zapnutím režimu ruky. V tomto testu jsou tahy simulované myší, klepnutí dotykem. Další test v Chromu simuluje dotykové tažení a jeho zrušení v míse s ovocem a ve fotbale i přetažení pěšce. Soubory phone-chromium.json a phone-webkit.json obsahují naměřené rozměry pro výchozí stav každé hry v češtině. Záporná hodnota excess udává volné pixely pod plochou.

Na šířku je plocha vlevo, ovládání vpravo. U hry Mosty a bašty pro dva má každý hráč svůj okraj. Na výšku se přebytečná plocha může vyplnit jedním z osmi obrázků. Při nedostatku místa má přednost hra. Široké palety se posouvají vodorovně.

Měření pochází z Playwrightu na macOS. Nezahrnuje chování skutečných okrajových gest iOS, změny výšky lišt Safari, přidání na plochu, stav při telefonním hovoru ani fyzickou zkoušku dosahu palce na různých telefonech. Tyto kontroly a dohrání všech režimů zůstávají otevřené.

## Výsledky sestavení cc8c719fa9b6a27a

V Chromu i WebKitu prošlo všech 574 kontrol výchozího rozložení bez přetečení. V obou prohlížečích se podařilo otevřít všech 58 her bez sítě a nakonec znovu načíst knihovnu. V samostatné zkoušce se v každém prohlížeči knihovna bez sítě úspěšně otevřela v pěti nových kartách a po pěti obnoveních. Při měření 20 přechodů se po skončení nezjistily aktivní zdroje zvuku. Údaje z krátkého vzorku 90 snímků v Ovocné míse platí pro testovací Mac.

| Prohlížeč | První karta z místní kopie | Ověření offline souborů | Průměr snímků za sekundu |
|---|---:|---:|---:|
| Chrome 159 | 95 ms | 175 ms | 60 |
| WebKit 27.2 | 131 ms | 159 ms | 60 |

## První spuštění

Před hrou uvidíš cíl, ukázku pohybu a postup prvního tahu. Návod se přizpůsobí třeba velikosti desky v Piškvorkách, počtu hráčů v závodech nebo sadě otázek ve Výpravách za poznáním. Během hry ho otevřeš z nabídky pauzy.

## Ovládání jednotlivých her

Po úpravách pěti sportovních her následovaly krátké automatizované partie ve zbývajících 53 hrách. Ve WebKitu se střídají dotyková klepnutí a tažení ukazatelem při rozměru 390 × 844. Zbývá vyzkoušet všechny úrovně a sledovat, jak se na fyzickém iPhonu hraje dospívajícím hráčům. Snímky v tabulce pocházejí i ze starších sestavení.

Samostatné scénáře navíc zkoušejí přelití barvy a přenesení kuličky tahem, změnu sloupce při pokládání žetonu, zrušení umístění lodi, natažení golfové rány, přesun v pokojíčku, lupu u pixelů, zvýraznění šachových tahů a vyslání figurky dotykem cesty. Chrome simuluje přerušenou kresbu a současnou chůzi a držení pulsu dvěma prsty. V obou prohlížečích se zkouší také změna velikosti tratě se zachováním historie a stavba celé první předlohy z osmnácti kostek.

| Hra | Jak hrát na telefonu | Snímek |
|---|---|---|
| G01 · Zahrada tvarů | Vybraný dílek můžeš posouvat po zahradě. Náhled ukáže hotové řádky a sloupce. Puštěním mimo zahradu tah zrušíš. | [Zobrazit](screens/G01.png) |
| G02 · Vodopád drahokamů | Přetáhni kámen na sousední políčko. Dvojice se zvýrazní. S další výměnou počkej na konec kaskády. | [Zobrazit](screens/G02.png) |
| G03 · Barevná laboratoř | Při tažení z baňky se ukáže, jestli do druhé můžeš přelít barvu. | [Zobrazit](screens/G03.png) |
| G04 · Číselné ostrovy | Před puštěním prstu vidíš směr posunu čísel na šipkách. | [Zobrazit](screens/G04.png) |
| G05 · Ovocná mísa | Plod spustíš puštěním v míse. Mimo mísu shoz zrušíš. Další plod počká na dopad. | [Zobrazit](screens/G05.png) |
| G06 · Světelné stezky | Načatou stezku prodloužíš od označeného konce. Smazání všech stezek vyžaduje potvrzení. | [Zobrazit](screens/G06.png) |
| G07 · Polární hokej | Pálka se drží před prstem. Pokud systém dotyk přeruší, pálka přestane sledovat poslední cíl. | [Zobrazit](screens/G07.png) |
| G08 · Bleskový signál | Rámeček potvrzuje reakci každého hráče. Zásah v prvním snímku po otevření květu se počítá i při 0 ms. | [Zobrazit](screens/G08.png) |
| G09 · Pexeso | Na druhou kartu můžeš přejet prstem. Až puštěním ji otočíš. | [Zobrazit](screens/G09.png) |
| G10 · Věž v oblacích | Procenta ukazují, jak velká část patra leží nad věží. Rychlé nechtěné dvojklepnutí položí jen jedno patro. | [Zobrazit](screens/G10.png) |
| G11 · Volná cesta | Zkontroluj cestu od auta. Křížkem zrušíš výběr bez pohybu. | [Zobrazit](screens/G11.png) |
| G12 · Zátoka bublin | Šipky jemně mění úhel. Pokud si to rozmyslíš, odtáhni prst za okraj před puštěním. | [Zobrazit](screens/G12.png) |
| G13 · Dílna | Podrž šroub a uvidíš, co je pod ním a kam půjde. Rezerva ukazuje počet volných míst. | [Zobrazit](screens/G13.png) |
| G14 · Větrné stuhy | Na velkých mapách od deseti polí na stranu vyber stuhu a potvrď její vytažení. Křížkem výběr zrušíš. | [Zobrazit](screens/G14.png) |
| G15 · Hudební kapky | Každá klávesa hodnotí načasování zvlášť. Při předčasném puštění dlouhé noty se objeví výzva k delšímu držení. | [Zobrazit](screens/G15.png) |
| G16 · Lesní pošta | Během jednoho tahu můžeš změnit směr. Těsně před koncem skoku či podlezu už můžeš zadat další. | [Zobrazit](screens/G16.png) |
| G17 · Skok v rytmu | Vlaječka v prvních dvou obtížnostech označuje místo návratu. Nahoře vidíš počet pokusů. | [Zobrazit](screens/G17.png) |
| G18 · Hadí louka | Dvě rychlé zatáčky se provedou ve dvou krocích. Směr můžeš změnit i bez zvednutí prstu. | [Zobrazit](screens/G18.png) |
| G19 · Ostrovy vlajek | Šipka ukazuje chystanou zatáčku. Dvojité odbočení vede kolem rohu a nevrací tě rovnou do vlastní stopy. | [Zobrazit](screens/G19.png) |
| G20 · Hladová planeta | Šipka u planety ukazuje směr jízdy. Puštění nebo přerušení dotyku pohyb ukončí. | [Zobrazit](screens/G20.png) |
| G21 · Přetahovaná | Fajfka ukazuje uznaný záběr. V rytmickém režimu táhni při zlatém záblesku. | [Zobrazit](screens/G21.png) |
| G22 · Papírové tanky | Tahem namiř. Směr a sílu pak doladíš dvěma samostatnými posuvníky. | [Zobrazit](screens/G22.png) |
| G23 · Mini fotbal | Modří střílejí doprava a červení doleva. Směr ukazují šipky, míč se odráží od tyčí. Soupeř si najíždí za míč a míří na volnou stranu branky. | [Zobrazit](screens/G23.png) |
| G24 · Sumo na ledu | Táhni páčkou a pusť pro výpad ve směru tahu. Návratem páčky na střed výpad zrušíš. Kroužek ukazuje zbývající čas do dalšího výpadu. | [Zobrazit](screens/G24.png) |
| G25 · Kapesní závody | V sólu přejížděj palcem mezi směry a brzdou. Hledej žlutou bránu před modrým autem. Ve více hráčích brzdí obě šipky najednou. Po návratu na trať stiskni šipku. | [Zobrazit](screens/G25.png) |
| G26 · Piškvorky | Na větších deskách zkontroluj souřadnice před potvrzením. Křížek ruší výběr. | [Zobrazit](screens/G26.png) |
| G27 · Čtyři v řadě | Při tažení vidíš číslo sloupce a místo dopadu. Plný sloupec zruší předchozí volbu. | [Zobrazit](screens/G27.png) |
| G28 · Tichá flotila | Při rozmisťování vidíš počet lodí. Zaměřovač a souřadnice sledují prst až do puštění. | [Zobrazit](screens/G28.png) |
| G29 · Zahradní minigolf | Klepni na cíl, dolaď směr a sílu a dej Odpal. Tečky ukážou začátek dráhy i odraz. Pro rychlý úder táhni odkudkoli zpět a pusť. Návrat prstu na začátek úder zruší. | [Zobrazit](screens/G29.png) |
| G30 · Uhni překážce | Klepni na kolo, když se blíží žlutá tyč. Na pruzích tě stejný skok přenese na sousední díl. Při hře ve více lidech má každý vlastní páčku a tlačítko Skok. | [Zobrazit](screens/G30.png) |
| G31 · Zahrada přání | Při tažení se zvýrazní dvojice k výměně. Pokračuj, až se kameny usadí. | [Zobrazit](screens/G31.png) |
| G32 · Kuličkové věže | Při přenosu kuličky vidíš, zda ji vybraná věž přijme. | [Zobrazit](screens/G32.png) |
| G33 · Půdní poklady | Podrž hračku a uvidíš počet do trojice i hračku vespod. Při posledním volném místě tě hra upozorní. | [Zobrazit](screens/G33.png) |
| G34 · Dřevěná mozaika | Před puštěním dílku zkontroluj, které řady, sloupce a čtverce dokončíš. | [Zobrazit](screens/G34.png) |
| G35 · Kulička nad městem | Puštěním prstu kuličku přibrzdíš. Hra ukazuje postup po trati a trestné sekundy. | [Zobrazit](screens/G35.png) |
| G36 · Spirálová věž | Věž sleduje délku vodorovného tahu. Když prst zastavíš, zastaví se i otáčení. | [Zobrazit](screens/G36.png) |
| G37 · Cesta k rybníku | Šipka nebo křížek v prvních dvou obtížnostech předpovídají bezpečnost doskoku vpřed podle pohybu brouků a listů. | [Zobrazit](screens/G37.png) |
| G38 · Švih štětcem | Švih přes tři a více balónků přinese bonus. Hra jeho výši krátce ukáže u skóre. | [Zobrazit](screens/G38.png) |
| G39 · Let lampionu | V prvních dvou obtížnostech tečky před lampionem naznačují, kam poletí bez dalšího klepnutí. | [Zobrazit](screens/G39.png) |
| G40 · Skokan v korunách | Držením po stranách řídíš směr. Ve středu obrazovky se pohyb do stran zastaví. | [Zobrazit](screens/G40.png) |
| G41 · Barvy podle čísel | Tlačítko Najít políčko nejdřív hledá vybranou barvu. Po dokončení odstínu se vybere další. | [Zobrazit](screens/G41.png) |
| G42 · Ateliér vitráží | Přidržením sklíčka zobrazíš detail nad prstem. U přiblížení vidíš i počet hotových dílků. | [Zobrazit](screens/G42.png) |
| G43 · Dům příběhů | Přesuň předmět k jinému. Pokud k sobě patří, uvidíš jejich názvy. Puštěním mimo pokoj přesun zrušíš. | [Zobrazit](screens/G43.png) |
| G44 · Kostkový svět | Půdorys odkryje skrytá pole. Najít vybere materiál a vrstvu. Červené plus ukáže místo pro další kostku. | [Zobrazit](screens/G44.png) |
| G45 · Můj obláček | Přetáhni jídlo nebo oblečení na obláček. Umyj ho kroužením a chyť pět hvězd. | [Zobrazit](screens/G45.png) |
| G46 · Hravá dílna | Směr a rychlost švihu mění roztočení setrvačníku. Klepnutí funguje také. | [Zobrazit](screens/G46.png) |
| G47 · Pixelový sešit | Kbelík vyplní jedinou oblast podle místa puštění. Kapátko po odebrání barvy vrátí tužku. | [Zobrazit](screens/G47.png) |
| G48 · Písečná pláž | Klepnutím uděláš tečku. Při dlouhém tahu se starší část čáry zjednoduší, abys mohl kreslit dál. Razítko zrušíš puštěním mimo pláž. | [Zobrazit](screens/G48.png) |
| G49 · Šachová zahrada | Poslední tah vidíš na šachovnici i v souřadnicích. Dalším klepnutím na figurku výběr zrušíš. | [Zobrazit](screens/G49.png) |
| G50 · Výpravy za poznáním | Chybná odpověď se pro daný pokus vypne. V úloze s robotem můžeš vrátit poslední krok. | [Zobrazit](screens/G50.png) |
| G51 · Strážci pramenů | Tahem řídíš. Klepni na páčku nebo na tlačítko štítu či skoku. Odpočet ukazuje, za jak dlouho bude schopnost znovu připravená. | [Zobrazit](screens/G51.png) |
| G52 · Mosty a bašty | Podrž cestu na své straně a vyber pruh. Puštěním uprostřed nebo mimo cestu vyslání zrušíš. | [Zobrazit](screens/G52.png) |
| G53 · Ostrov posledního světla | Jedním palcem řiď, druhým drž puls. Červený obrys ukazuje, kde zeď postavit nelze. | [Zobrazit](screens/G53.png) |
| G54 · Záhada v muzeu | V tajném hlasování můžeš změnit volbu před potvrzením. Po potvrzení předáš telefon dalšímu hráči. | [Zobrazit](screens/G54.png) |
| G55 · Bláznivá štafeta | Tahem měníš směr. Klepnutím na páčku skočíš. Zlatý kroužek pomůže s načasováním. | [Zobrazit](screens/G55.png) |
| G56 · Obrana sadů | Zasaď střelce na žlutá políčka se znaménkem + a spusť vlnu. Střelci pálí sami doprava. Dokud vlna neběží, lopatkou získáš zpět vodu za právě zasazené rostliny. | [Zobrazit](screens/G56.png) |
| G57 · Stavitel tratí | Jeden krok zpět vrátí celý tah zdi nebo změnu velikosti mřížky. Vykřičník značí příští krok hlídky. | [Zobrazit](screens/G57.png) |
| G58 · Cesta za majákem | Rada ukáže další předmět, jeho majitele i další krok hádanky. Po chybném posunutí bedny se přepočítá. | [Zobrazit](screens/G58.png) |
