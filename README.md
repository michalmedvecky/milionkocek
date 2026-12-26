# milión koček

Milión koček? Jak si račte přát.

Rodinná webová aplikace vytvořená s pomocí AI. Tlačítko **Přeji si…** vyhledá přání jako „závody pro dva“, „šachy“ či „kreslit“. Sluchátko porovnává slova s povolenými tituly a místními hesly. Umí i losovat. Přání se nikam neodesílá, nezapisuje do profilu a hra podle něj nevytváří nový program. Hraní nepoužívá mikrofon, cloudovou AI ani vzdálené účty. Jde o web s instalací jako PWA. Podporu plochy iPhonu je třeba ověřit na skutečném zařízení.

[Obálky a hrací plochy všech 58 her](docs/herna.html) · [Obrázkový katalog](docs/obalky.webp) · [Jak se hraje ve 13–15 letech](docs/hratelnost.md) · [Úpravy a ovládání jednotlivých her](docs/iphone.md) · [Návod pro rodiče](docs/rodice.md) · [Stav 58 her](docs/matice.md) · [Otevřené body a výsledky](PROGRESS.md) · [Snímek telefonu](docs/screens/home-390.png) · [Snímek větší obrazovky](docs/screens/home-1366.png)

## Rodinný turnaj na jednom telefonu

V knihovně klepněte na pohár. Pro rychlou hru ve dvou zkuste **Krátké disciplíny** a vyberte Piškvorky, Čtyři v řadě a Bleskový signál. Při shodě můžete pohár sdílet nebo rozhodnout třemi reakcemi. **Odveta** zachová výběr her a vystřídá prvního hráče.

[Pravidla turnaje](docs/rodice.md#rodinný-turnaj) · [Výběr her](docs/screens/turnaj-vyber.png) · [Tabulka a další hra](docs/screens/turnaj-body.png)

## Docker a Kubernetes

Po každém pushi do `main` [GitHub Actions](https://github.com/michalmedvecky/milionkocek/actions/workflows/publish-image.yml) sestaví a po úspěšných testech publikují image pro AMD64 i ARM64 do `ghcr.io/michalmedvecky/milionkocek`. [Návod pro Kubernetes a iPhone](k8s/README.md) popisuje výběr verze, nasazení přes Kustomize a přístup z telefonu přes HTTPS.

## Vyzkoušení na iPhonu přes tento Mac

Po prvním stažení z GitHubu spusťte v kořeni projektu `npm ci` a `npm run build`.

1. Připojte Mac a iPhone ke stejnému osobnímu účtu Tailscale. Ve Finderu otevřete [Spustit na iPhonu.command](Spustit%20na%20iPhonu.command). Pokud náhled už běží, příkaz pouze ukáže QR kód.
2. Na iPhonu namiřte Fotoaparát na QR kód a otevřete hru v Safari. Pro ikonku na ploše zvolte **Sdílet → Přidat na plochu** a potvrďte. Je-li dostupná volba **Otevřít jako webovou aplikaci**, nechte ji zapnutou.
3. Nechte Mac připojený a vzhůru. Otevřete hru z nové ikony. V nastavení počkejte na **Připraveno offline**. Pokud chcete ukládat postup, vytvořte si profil až v tomto okně. Pak můžete vyzkoušet některou z her i v režimu letadlo.
4. Náhled ukončíte příkazem [Zastavit přístup z iPhonu.command](Zastavit%20přístup%20z%20iPhonu.command) nebo klávesami Ctrl+C v okně běžícího serveru. Po restartování Macu nebo při instalaci nového sestavení spusťte náhled znovu.

Skript vyžaduje místní Node, aplikaci Tailscale s dostupným HTTPS a pro QR kód nástroje Swift na Macu. Spouští Tailscale Serve na samostatném portu 9443 a kontroluje účet uvedený v požadavku od proxy. Počítač poskytuje jen hotovou verzi z `dist` odpovídající `docs/release.json`. QR kód a provozní údaje jsou v ignorované složce `.iphone`. Kontrolu z čistého profilu WebKitu spustíte při zapnutém náhledu příkazem `node scripts/check-iphone.mjs`.

## Místní spuštění

Použité prostředí je Node 26.13, npm 11 a Chrome na macOS. Testy spouštějte nad čerstvým sestavením. Vývojový režim neinstaluje service worker.

```sh
npm ci
npm run art
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run preview -- --port 4279
npm run test:e2e
npx playwright install webkit
npm run test:webkit
node scripts/report.mjs
node scripts/preview.mjs
```

Dlouho běžící servery spouštějte v samostatném terminálu. Testy používají Chrome a WebKit s izolovanými profily. Náhled na http://localhost:4279/ si spustí samy, pokud ještě neběží. Po aktualizaci zavřete všechna okna hry a otevřete ji znovu. Místní náhled je na [localhostu](http://localhost:4279/). Na jiném zařízení tato adresa odkazuje na něj samotné.

## Instalace pro rodinu

Pro iPhone je potřeba zabezpečený web s obsahem dist v kořeni vlastní domény. Localhost na Macu slouží pouze místnímu náhledu. V Safari na iPhonu otevřete Sdílet, Přidat na plochu a potvrďte přidání. Pokud je k dispozici volba Otevřít jako webovou aplikaci, zapněte ji. V Chromu na Androidu použijte nabídku Instalovat aplikaci nebo Přidat na plochu. Otevřete ikonu ještě s připojením a vyčkejte na „Připraveno offline“ dole v knihovně. Při chybě zopakujte stažení. Zkontrolujte otevření z plochy v režimu letadlo. Safari a aplikace z plochy mohou mít oddělené úložiště.

Sestavení obsahuje všechna herní data i písma. Nastavte hlavičky podle vite.config.ts včetně CSP, zakažte přístupové logy, pokud server spravujete, a nepřidávejte analytiku. Server může při instalaci či kontrole aktualizací obdržet IP adresu a běžné údaje prohlížeče. Prohlížeč může sám ověřovat sw.js. Hra za běhu neodesílá profil ani herní tahy. Veřejný server ani obchod s aplikacemi nejsou součástí tohoto projektu.

## Profil, záloha a rodičovské volby

Hrát lze rovnou jako host. Pro trvalé uložení klepněte na kočku nahoře, zvolte obrázek a vytvořte místní profil. Stejnou cestou lze profily přepínat. Ve druhém současném okně používá aplikace s podporou Web Locks pouze dočasná data. Před přechodem na jiné zařízení nebo smazáním dat zálohujte každý profil. Úložiště může odstranit i sám prohlížeč.

V Nastavení → Pro rodiče zvolte místní PIN o 4–8 číslicích. Jde o zábranu v rozhraní. Správce zařízení může údaje změnit či smazat. Rodič spravuje dostupnost her, pohyb, zvuk a denní čas na profil. Nula vypne limit i smaže časové údaje. Počítají se aktivní sekundy. Nový místní den obnoví rozpočet, dřívější datum znovu neobnovuje už použitý den. Rodič může přidat 10 minut. Limit není ochranou proti manipulaci s hodinami.

Zálohovat stáhne aktuální profil do souboru JSON. Obsahuje přezdívku, obrázek, nastavení, uložené hry a výsledky. PIN ani rodičovské volby se neexportují. Při obnově vyberte soubor do 10 MiB a po kontrole údajů vytvořte kopii nebo potvrďte nahrazení aktuálního profilu. Smazání profilu a úplné vymazání je v části Změnit PIN a spravovat data. Dříve stažené zálohy spravujte samostatně.

### Co se ukládá

- Každá kombinace hry, režimu a počtu hráčů má v profilu jedno rozehrané místo. Tahové hry ukládají potvrzené změny, hry v reálném čase průběžné kontrolní body a pauzu. Data hosta končí obnovením stránky. Při zapnutém limitu se ukládá i spotřeba času hosta.
- Galerie je místní pro každý profil. Po dosažení 100 děl vyžaduje nahrazení nejstarší položky souhlas. Uložené pixelové obrázky obsahují hotové plátno, rozepsané kresby také historii. Trať nejprve projděte od startu k vlajce, pak ji uložte do galerie. Úprava vyžaduje nové ověření. Uložená verze zůstane přístupná přes ikonu obrázků.
- U Záhady v muzeu se při zavření celé kolo zahodí. Tajná karta odhaluje roli jen při držení. V turnaji se ukládají dokončené disciplíny. Přerušená disciplína začne znovu se stejnou počáteční náhodou.
- Uchovávejte jen zvolené herní přezdívky. Soubor zálohy čte kdokoli, kdo má k souboru přístup. Před odstraněním dat obnovte zálohu jako kopii a zkontrolujte rozehrané pozice a galerii.

## Vývoj

Přidejte modul do src/games/Gxx, oddělte pravidla nad stavem Run od komponenty Board a dodejte validátor stavu, obě jazykové sady a obrázek public/assets/Gxx.webp. Zdrojovou kresbu přidejte do art/edice.mjs a upravte očekávaný počet obálek v art/render.mjs. Animované hry používají pevný simulační krok 1/60 s. Vytvořte jednotkové testy a pro mapy opakovatelná řešení. Po ověření hry přidejte Game do src/games/index.ts, rozšiřte offline test, přegenerujte sestavení a zkontrolujte docs/release.json. Úložiště tvoří IndexedDB oddělená od cache, záznamy jsou pod profilem, hrou, režimem a počtem hráčů, schéma je verzované jako celek. Migrace se ověřuje uvnitř transakce. PIN je uložen se solí pomocí PBKDF2. Při změně závislostí aktualizujte licence příkazem node scripts/licenses.mjs.

[Průběh a otevřené body](PROGRESS.md) · [Původ ilustrací](docs/ilustrace.md) · [Licence](docs/LICENSES.md)


## Ověření a hlášení problémů

Skript report.mjs po testech porovná obsah sestavení s kontrolními součty a sestaví katalog z PROGRESS.md. Snímky pro porovnání najdete v docs/screens. Testy používají umělé profily v izolovaných kontextech. Záznam měření je v docs/measure-chromium.json a docs/measure-webkit.json. Čísla se mění s prostředím. Vývojové testy v několika procesech mohou měření ovlivnit.

Pro reprodukci problému stačí uvést ID hry, verzi z docs/release.json, model zařízení, verzi systému, prohlížeč, způsob spuštění, orientaci, režim, počet hráčů a jednotlivé kroky s očekávaným a skutečným výsledkem. Použijte zkušební profil. Vynechte rodinné údaje, skutečný PIN i osobní zálohy.
