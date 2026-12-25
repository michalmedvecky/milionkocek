# Milión koček · obrázky k hrám

[Prohlédnout všech 58 obálek](obalky.webp) · [Knihovna na telefonu](screens/home-390.png)

Výtvarným východiskem jsou české obrázkové knížky a plakáty šedesátých let. V okně ústředny bere černá kočka červené sluchátko, bílá zapisuje přání a vrabec si vyžádal vlastní linku. V příběhu se vracejí střechy, pošta, ptáci, klubko i kočky s křivými vousky. Kresby vznikly pro tuto hru přímo v SVG. Postavy, kresby a záběry z televizních pohádek se v aplikaci nepoužívají.

## Kde kresby upravit

- `art/sluchatko.svg` obsahuje titulní kresbu. V `public/assets/cat.svg` je kočičí hlava pro značku a herní prvky.
- `art/edice.mjs` skládá každou obálku z vektorových tvarů na ploše 300 × 200. Každé volání `plate` označuje další hru v pořadí katalogu. Závěrečná řada obsahuje osm malých scén pod hrami.
- `art/play.mjs` skládá kresby pro samotné hraní. Funkce `mark` definuje otisk ve čtverci o straně 100 jednotek se středem v nule. U krajů ponechte mezeru. Funkce `board` kreslí prostředí o šířce 300 jednotek. Výšku určuje tvar hrací plochy.
- `node art/press.mjs` obnoví samostatně grafiku pro hraní. Aktuálních 167 otisků se vejde na pět průhledných archů. Spolu s 52 pozadími jsou v `public/tisk`. Stejný příkaz vytváří rejstřík `src/shared/stamps.json`. V komponentách `Ink` pro HTML a `Stamp` pro SVG se kresby vybírají jménem. Pravidla pro vzhled a umístění najdete v `src/app/play.css`.
- `art/print.mjs` mírně rozvlní okraje, přidá zrno a místy nechá prosvítat papír. Vše probíhá při sestavení obrázků. Při hře se textura znovu nepočítá.
- `src/app/edition.css` spojuje tiskové barvy, pohled na výšku i na šířku a výběr drobných kreseb. Herní prvky jsou součástí modulů ve složkách `src/games` a `src/shared`.
- Titulky používají Fraunces, drobný text a ovládání Nunito. Obě písma jsou přibalená včetně českých znaků. Podmínky použití jsou v [licencích](LICENSES.md).

## Obnovení grafiky

V kořeni projektu spusťte `npm run art`. Volitelně lze vybrat souvislou řadu obálek, například `npm run art -- 11 20`. Po změně obrázků spusťte `npm run build`, aby vznikl nový soupis offline souborů. Příkaz `node scripts/preview.mjs` po testech sestaví přehled obálek, trojici snímků telefonu a [porovnání všech 58 her s obálkami](herna.html).
