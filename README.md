<p align="right"><strong>Česky</strong> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src=".github/readme/baka.webp" width="365" alt="baka: Natsuki vedle nápisu Bakaláři s přeškrtnutým láři">
</p>

<p align="center">
  <a href="#android"><img src=".github/readme/android.png" width="96" alt="Android 13+"></a>
  <a href="https://github.com/ItsTesy/baka/releases/tag/v0.46"><img src=".github/readme/release.png" width="54" alt="Android v0.46"></a>
  <a href="https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk"><img src=".github/readme/apk.png" width="66" alt="Stáhnout APK, 4,4 MB"></a><br>
  <a href="#iphone"><img src=".github/readme/ios.png" width="84" alt="iOS 17+"></a>
  <a href="https://github.com/ItsTesy/baka/releases/tag/ios-0.46.1"><img src=".github/readme/ios-release.png" width="66" alt="iOS v0.46.1"></a>
  <a href="https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa"><img src=".github/readme/ipa.png" width="66" alt="Stáhnout IPA, 6,5 MB"></a>
</p>

<p align="center">
  <a href="https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk"><strong>Stáhnout APK</strong></a> ·
  <a href="#iphone"><strong>Instalace na iPhone</strong></a> ·
  <a href="themes/">Motivy</a> ·
  <a href="#mody">48 modů</a>
</p>

**baka** je neoficiální appka pro Bakaláře na Android a iPhone. Přihlásíš se školním účtem a oficiální appku si klidně můžeš nechat.

K hodinám v rozvrhu si můžeš psát poznámky a u známek si zkusit, co ti s průměrem udělá příští písemka. Každý mod si zapínáš zvlášť.

<p align="center">
  <img src=".github/readme/rozvrh.webp" width="30%" alt="Barevný rozvrh s poznámkou u pondělní matiky">
  <img src=".github/readme/znamky.webp" width="30%" alt="Matika v Minimal Blue: čtyři známky a graf průměru">
  <img src=".github/readme/upravy.webp" width="30%" alt="Přepínače modů v Material Teal"><br>
  <sub>Android: rozvrh, známky a nastavení modů na ukázkovém účtu.</sub>
</p>

<details>
<summary>Jak vypadá Baka na iPhonu?</summary>

<p align="center">
  <img src=".github/readme/iphone-today.webp" width="30%" alt="Pondělní rozvrh s první hodinou matiky v učebně 105">
  <img src=".github/readme/iphone-week.webp" width="30%" alt="Týdenní rozvrh s čísly učeben a změnou ve středu">
  <img src=".github/readme/iphone-marks.webp" width="30%" alt="Průměry podle předmětu a nová dvojka z matiky"><br>
  <sub>iPhone: dnešní hodiny, celý týden a známky na ukázkovém účtu.</sub>
</p>

</details>

<details>
<summary>Ukázky v pohybu: přepínání záložek, změna motivu a výpočet známky</summary>

<p align="center">
  <img src=".github/readme/listovani.webp" width="30%" alt="Z rozvrhu do známek, rozbalení matiky a zpátky">
  <img src=".github/readme/prepinani.webp" width="30%" alt="Přepnutí z Apple na tmavý Material Pink a zpět">
  <img src=".github/readme/co-kdyby.webp" width="30%" alt="Co udělá s průměrem trojka, dvojka a jednička s váhou 4">
</p>

Vpravo je [Výpočet známky](.github/readme/vypocet.webp). V téhle ukázce máš z matiky průměr 1,75. Jednička z písemky s váhou 4 ho stáhne na 1,50: `(14 + 4) ÷ (8 + 4) = 1,50`. Výpočet zůstane v mobilu.

</details>

## Instalace

### Android

1. Na telefonu s **Androidem 13 nebo novějším (arm64)** si stáhni [baka.apk](https://github.com/ItsTesy/baka/releases/download/v0.46/baka.apk).
2. Otevři soubor a potvrď instalaci. Jestli kvůli tomu povolíš instalace z prohlížeče, pak je zase vypni.
3. V appce najdi školu nebo zadej adresu jejích Bakalářů. **Než zadáš školní heslo, zkontroluj adresu.**

Při aktualizaci stačí otevřít nové APK. Pokud Android hlásí jiný podpis, starou verzi nemaž. Přišel bys o místní data.

[Novinky v 0.46](CHANGELOG.md) · [Nahlásit chybu](https://github.com/ItsTesy/baka/issues/new?template=bug.yml) · [Navrhnout funkci](https://github.com/ItsTesy/baka/issues/new?template=feature.yml)

### iPhone

**iOS 17 nebo novější** · [Baka 0.46.1](https://github.com/ItsTesy/baka/releases/tag/ios-0.46.1) · [Stáhnout IPA](https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa) · [SHA-256](https://github.com/ItsTesy/baka/releases/download/ios-0.46.1/baka.ipa.sha256)

Baku v App Storu nenajdeš. Přes **AltStore Classic** (ne PAL) ji nainstaluješ i s bezplatným účtem Apple. Soubor IPA si AltStore stáhne a podepíše sám, takže ho nemusíš stahovat ručně.

1. Na [Macu](https://faq.altstore.io/altstore-classic/how-to-install-altstore-macos) nebo [PC s Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) nastav AltStore Classic se svým účtem Apple. Podle návodu na iPhonu potvrď důvěru ve svůj vývojářský profil a zapni vývojářský režim.
2. V AltStore otevři **Browse → Sources → +** a vlož adresu:

   `https://raw.githubusercontent.com/ItsTesy/baka/main/altstore.json`

3. Přidej zdroj a nainstaluj Baku. Než se přihlásíš, zkontroluj adresu školy. Školní heslo zadávej jen v Bace, ne v nástroji na podepisování.

S bezplatným účtem Apple obnov podpis v **My Apps** aspoň jednou za sedm dní. Na počítači ve stejné síti přitom musí běžet AltServer. Při aktualizaci zachovej stejný účet i identifikátor appky. Když Baku smažeš, přijdeš o místní poznámky a koncepty.

Verze 0.46.1 prošla [testem v simulátoru iPhonu](https://github.com/ItsTesy/baka/actions/runs/50659006575) s ukázkovým účtem. Na skutečném iPhonu ani se školním účtem zatím vyzkoušená není.

Podržením ikony otevřeš zkratky k modulům, ke kterým máš přístup. Kontroly na pozadí plánuje iOS, takže oznámení můžou přijít později. Zámek skryje obsah oznámení, snímkům obrazovky ale nezabrání. Na výběr máš devět ikon. Widgety a přidání zástupce s vlastním obrázkem přímo z Baky fungují jen na Androidu.

<details>
<summary>Jak si Baku sestavit na Macu</summary>

Potřebuješ Xcode se simulátorem iOS, Rust přes rustup, XcodeGen, Node.js a Python 3 s knihovnou Pillow. V kořeni repa spusť:

```sh
python3 ios/prepare.py
open ios/Baka.xcodeproj
```

Vyber schéma Baka a simulátor iPhonu. Appku spustíš přes ⌘R, testy přes ⌘U. Pro vlastní iPhone nejdřív v **Signing & Capabilities** vyber tým a nastav jedinečný identifikátor appky. Po změně ikon, verze, ukázkových dat nebo struktury projektu spusť přípravu znovu.

</details>

## Mody

<img align="right" src=".github/readme/jedna.webp" width="86" alt="Natsuki s jedničkou">

V **Nastavení → Úpravy Baka** si zapni, co chceš. Klepnutím na název modu otevřeš jeho nastavení.

<details>
<summary><b>Známky a absence</b> · 13</summary>

- **Známky bez spoilerů**: novou známku uvidíš až po klepnutí. Do té doby ji neprozradí ani průměr nebo upozornění.
- **Historie změn úkolů**: posunul se termín? Po načtení úkolů uvidíš i změny zadání a úkoly, které ze seznamu zmizely nebo se do něj vrátily.
- **Výpočet známky**: zkus další známku, body nebo jiný způsob zaokrouhlení. Odhady zůstanou v mobilu.
- **Historie změn známek**: po prvním načtení hlídá nové, opravené i smazané známky na tomhle zařízení.
- **Váhy a vliv známek**: uvidíš, která písemka ti pohnula průměrem a o kolik.
- **Vývoj průměru**: graf po dnech za celé pololetí, případně seznam hodnot.
- **Cílový průměr**: vlastní cíl pro každý předmět.
- **Barevné známky**: pro čísla od 1 do 5 máš různé barvy.
- **Vlastní vážený průměr**: přepočítá známky s jejich vahami vedle školního průměru.
- **Kalkulačka absence**: kolik hodin zbývá do limitu a co s tím udělá další absence. Pravidla pro vliv na známku zadáváš ty.
- **Školní záznamy**: archiv známek, vysvědčení, absence a zpráv. Volitelně zaznamená tvoji aktivitu na tomhle zařízení.
- **Statistiky učitelů**: vychází ze známek tvého účtu. Třídy porovnáš, pokud doplníš anonymní souhrny.
- **Plán hodnocení**: seřadí úkoly a písemky podle termínu nebo dopadu na průměr.

</details>

<details>
<summary><b>Rozvrh</b> · 11</summary>

- **Další hodiny podle předmětu**: kdy máš zase matiku? V detailu hodiny klepni na **Další termíny**. Uvidíš zbytek tohohle týdne i příští týden.
- **Dohnat učivo**: vyber dny, kdy jsi chyběl ve škole. Baka ti k nim najde probranou látku, úkoly a písemky, které škola zapsala.
- **Sdílet rozvrh**: ulož nebo pošli obrázek rozvrhu na tenhle nebo příští týden. Jsou na něm jen dny, časy a předměty.
- **Odpočet hodiny**: kolik minut zbývá do zvonění.
- **Kompaktní rozvrh**: menší mezery v denním i týdenním přehledu.
- **Učebna na prvním místě**: číslo místnosti uvidíš před předmětem.
- **Dnešní výuka**: kolik už máš za sebou, bez přestávek a odpadlých hodin.
- **Přehled na zítřek**: hodiny, změny, nedodělané úkoly a večerní připomínka.
- **Odhad volných místností**: které učebny by mohly být v danou hodinu volné.
- **Poznámky k hodinám**: soukromá poznámka u konkrétní hodiny v rozvrhu.
- **Změny rozvrhu**: porovná poslední dvě různé verze pro každý z až 28 sledovaných dnů.

</details>

<details>
<summary><b>Komens</b> · 8</summary>

- **Zrušit odeslání**: po potvrzení máš 5, 10, 20 nebo 30 sekund na rozmyšlenou. Když během odpočtu odejdeš z editoru, zpráva se neodešle. Doručenou zprávu už stáhnout nejde.
- **Šablony zpráv**: často píšeš stejnou odpověď? Ulož si ji. Při vložení se za `{name}` doplní tvoje jméno a za `{date}` dnešní datum.
- **Historie zpráv**: až tři textové verze posledních 50 přijatých zpráv. Dlouhé texty se zkracují.
- **Připnuté zprávy**: vybrané zprávy zůstanou nahoře.
- **Filtry zpráv**: najdi zprávu podle učitele, titulku, data nebo přílohy.
- **Složky zpráv**: třiď ručně nebo podle vlastních pravidel.
- **Ztlumení odesílatelé**: přestanou chodit upozornění. Zprávy v Komens zůstanou.
- **Návrhy omluvenek**: vyber, jestli píšeš za sebe, nebo za dítě, pak jazyk, termín, hodiny a důvod. K odeslání potřebuješ oprávnění od školy.

</details>

<details>
<summary><b>Přehled a vzhled</b> · 7</summary>

- **Přezdívky učitelů**: nastav si vlastní jména, barvy a fotky vyučujících. Vidíš je jen ty. V Komens se tím příjemce nezmění.
- **Vlastní přehled**: schovej moduly nebo je přesuň. V nabídce zůstanou.
- **Zkratky na liště**: vyber až tři školní moduly do spodní lišty.
- **Vlastní CSS**: hned vidíš, co jsi změnil, a můžeš se vrátit k uložené verzi.
- **Galerie motivů**: prohlédni si cizí kód `BAKATHEME1` před použitím a ulož si oblíbené motivy.
- **Tapeta**: vlastní pozadí s nastavitelným krytím a rozmazáním.
- **Vlastní písma**: načti písmo z telefonu.

</details>

<details>
<summary><b>Nástroje a soukromí</b> · 9</summary>

- **Dvojité klepnutí**: dvěma klepnutími na zprávu otevřeš odpověď nebo zprávu připneš. Zvlášť si nastavíš, co udělá dvojí klepnutí na hodinu a na známku.
- **Pravidla upozornění**: vyber si zvuk a vibrace podle známky, předmětu nebo vyučujícího. Pravidla se vyhodnocují shora dolů.
- **Export do kalendáře**: vyber kalendář v telefonu a přidej do něj hodiny, písemky a úkoly. Události můžeš aktualizovat ručně nebo automaticky při načtení dat.
- **Hledat v aplikaci**: prohledá i bez internetu už načtené zprávy, známky, hodiny, úkoly a akce.
- **Vlastní gesta**: přiřaď akce přejetí nebo podržení horní lišty.
- **Vlastní upozornění**: změň texty a vyber, které předměty tě zajímají.
- **Offline přílohy**: ukládej soubory jednotlivě nebo automaticky z vybraných složek Komens a úkolů.
- **Režim pro snímky obrazovky**: schová údaje o účtu a náhledy v Komens. Otevřenou zprávu ani formulář neschová.
- **Zámek aplikace**: při návratu vyžádá ověření přes telefon. Na iPhonu skryje obsah oznámení. Na Androidu blokuje snímky obrazovky, ale oznámení a widgety zůstanou vidět.

</details>

## Vzhled

V **Nastavení → Vzhled → Styl rozhraní** si můžeš vybrat i vzhled starších Bakalářů. V [galerii motivů](themes/) najdeš všechny varianty a tři motivy ke stažení: [Dark Pink](themes/dark-pink.txt), [Cream](themes/cream.txt) a [OLED Mint](themes/oled-mint.txt).

<details>
<summary>Porovnat všech šest stylů</summary>

<p align="center">
  <img src="themes/previews/baka-light.webp" width="30%" alt="Apple, světlý">
  <img src="themes/previews/material-rose-dark.webp" width="30%" alt="Material Pink, tmavý">
  <img src="themes/previews/daybook-light.webp" width="30%" alt="Minimal, světlý"><br>
  Apple · Material Pink · Minimal
</p>
<p align="center">
  <img src="themes/previews/steel-dark.webp" width="30%" alt="Minimal Blue, tmavý">
  <img src="themes/previews/original-light.webp" width="30%" alt="Baka, světlý">
  <img src="themes/previews/bakalari-2020-dark.webp" width="30%" alt="Bakaláři OnLine 2020, tmavý"><br>
  Minimal Blue · Baka · Bakaláři 2020
</p>

[Sdílet vlastní motiv](https://github.com/ItsTesy/baka/issues/new?template=theme.yml)

</details>

V **Nastavení → Vzhled → Styl rozhraní** můžeš motivy přidávat, skrývat a zase vracet. Vlastní motivy tam taky přejmenuješ, upravíš nebo smažeš.

V **Nastavení → Vzhled → Ikona aplikace** si vybereš z [devíti ikon](.github/readme/ikony.webp). Natsuki i chibi mají modrou a růžovou variantu. Na Androidu si můžeš přidat na plochu zástupce s vlastním obrázkem. V seznamu aplikací zůstane vybraná ikona.

## Časté otázky

<details>
<summary>Co zůstává v mobilu a kam Baka posílá data?</summary>

| Co děláš | Co zůstává u tebe | Kam co jde |
| --- | --- | --- |
| Hledáš školu a přihlašuješ se | Uložené heslo a obnovovací token jsou šifrované. Klíč chrání [Android Keystore](src/sh/tesy/baka/Vault.java) nebo [Klíčenka v iOS](ios/Baka/Core.swift). | Adresář Bakalářů dostane dotaz na obec. Uživatelské jméno a heslo dostane vybraný školní server přes HTTPS. |
| Čteš rozvrh, známky a zprávy | Kopie načtených dat, poznámky k hodinám, místní historie. | Appka se školou synchronizuje data i na pozadí. Otevření zprávy může označit zprávu jako přečtenou. |
| Zkoušíš známku | V modu **Výpočet známky** zůstává tvůj odhad v mobilu. | Školní **Předvídač** ve Známkách [posílá předmět, zkušební známky, váhy a bodová maxima](assets/js/views/marks.js) na `/marks/what-if`. Známku tím nezapíšeš. |
| Píšeš do Komens | Šablony zůstávají v mobilu. Odpočet odloží jen samotné odeslání. | Přílohy se můžou nahrát a běžné koncepty uložit na školní server už při psaní. U omluvenky se tě appka před uložením na server zeptá. |
| Sdílíš rozvrh | Obrázek vznikne v mobilu. Před sdílením vidíš přesně to, co na něm bude. | Obrázek dostane až appka, kterou vybereš při sdílení. |
| Propojíš kalendář | Až při výběru kalendáře si Baka řekne o přístup ke čtení a zápisu. | Pokud se kalendář synchronizuje, události může dostat i jeho poskytovatel. Ve sdíleném kalendáři je můžou vidět další lidé. |
| Připojíš vlastní AI | Datum, hodiny, důvod a text omluvenky Baka doplní u tebe. | Po potvrzení [dostane poskytovatel](core/tests/excuse_writer.rs) z formuláře jazyk a informaci, za koho píšeš. Dostane taky název modelu a ověření potřebné pro API. |
| Otevřeš web v appce | Cookies spravuje Android nebo na iPhonu Safari. | Stránka se načte přímo z daného webu. Pořád mu posíláš běžné webové požadavky. |
| Něco vyexportuješ | **JSON ze Školních záznamů není šifrovaný.** Obsahuje i texty zpráv, bez příloh. | Soubor předáváš ty. Přenos profilů chrání heslo pro přenos, obsahuje identitu a adresu školy, ne školní heslo ani koncepty. Kód motivu může obsahovat vlastní CSS. |

Odebráním účtu smažeš i jeho místní poznámky a archiv. **Nouzový režim úprav** pozastaví i zámek aplikace. Pokud je zámek zapnutý, telefon si předtím vyžádá ověření.

</details>

<details>
<summary>Školní účet, přihlášení a podpora iPhonu</summary>

**Pozná škola, že používám Baku?** Školní server může zaznamenat přihlášení i jednotlivé požadavky. Co přesně ukládá a kdo to vidí, záleží na škole. Oprávnění účtu se nemění.

**Musím zadat školní heslo?** Pro přístup ke svému účtu ano. Bez přihlášení si můžeš vyzkoušet [demo](#demo) nebo se podívat na [kód přihlášení](core/src). Pokud škola nepovoluje jiné klienty, použij oficiální appku.

**Půjde to u nás?** Potřebuješ školní Bakaláře s dostupným API. Některé moduly závisejí na škole a typu účtu.

**Nainstaluju APK na iPhone?** Ne, stáhni si [verzi pro iPhone](#iphone).

</details>

<details>
<summary>Co má Baka navíc oproti oficiální appce?</summary>

| | [Bakaláři OnLine](https://play.google.com/store/apps/details?id=cz.bakalari.mobile&hl=cs) | baka |
| --- | --- | --- |
| Instalace | Google Play nebo App Store | APK pro Android nebo IPA pro iPhone s vlastním podpisem |
| Běžný školní den | Rozvrh, suplování, známky, úkoly, absence, Komens | Stejný základ podle oprávnění školy |
| Bez internetu | Dřív načtený rozvrh a suplování | Načtená data, místní hledání a zvolené přílohy |
| Upozornění | Push zprávy od Bakalářů | Kontroly plánuje telefon. Upozornění může dorazit později. |
| Co si upravíš | Třeba obrázek u účtu | 48 modů, šest stylů, CSS, gesta a devět ikon |

Srovnání vychází z popisu oficiální appky v obchodě. V obou appkách můžeš přepínat účty. Widget s rozvrhem má Baka jen na Androidu.

</details>

## Demo

V prohlížeči si můžeš vyzkoušet žákovský, rodičovský i učitelský účet s vymyšlenými daty. Na Linuxu s Bashem, Node.js a Rustem spusť z kořene repa:

```sh
./dev/demo.sh
```

Na `http://127.0.0.1:8795/` se otevře žákovský účet. Pro jinou roli zastav demo přes `Ctrl+C` a spusť `./dev/demo.sh parent` nebo `./dev/demo.sh teacher`.

Při prvním spuštění se stáhnou závislosti. Pak demo čte data z místních souborů a změny jen simuluje. Učitelská klasifikace je jen pro čtení. Funkce vázané na Android nebo iOS v prohlížeči nevyzkoušíš. Do dema nezadávej skutečné přihlašovací údaje.

[Jak napsat vlastní mod](docs/mods.md) · [Ukázková data](dev/demo.mjs) · [Testovací APK](https://github.com/ItsTesy/baka/actions/workflows/test-apk.yml)

<details>
<summary>Testy, vlastní APK a proč verze z Actions nenahradí tu z Releases</summary>

```sh
cargo test --locked --manifest-path core/Cargo.toml --features dev
node --test dev/*.test.js
```

[GitHub Actions](.github/workflows/test-apk.yml) při každém pushi spustí testy a zkontrolují ikony. `baka-test-arm64.apk` zůstane ke stažení sedm dní. Každý běh ho podepíše jiným dočasným klíčem. Použij čisté testovací zařízení, kvůli testu nemaž běžnou instalaci.

Na vlastní APK potřebuješ navíc `zip`, JDK, Rust přes `rustup` a Android SDK se `sdkmanager` v `PATH`. [Skript](build.sh) hledá SDK v `~/Android/sdk` a JDK v `/usr/lib/jvm/default`. Jinde nastav `ANDROID_HOME` a `JAVA_HOME`.

```sh
sdkmanager "platforms;android-36" "build-tools;36.0.0" "ndk;29.0.14206865"
rustup target add aarch64-linux-android
cargo install cargo-ndk --locked
./build.sh
```

Výsledek je `build/baka.apk`. Číslo verze určuje soubor `VERSION`. Zálohuj `release.keystore` a `keystore.pass` mimo repo. Aktualizace musí mít stejný podpis. Tvoje vlastní sestavení má jiný klíč než vydání na GitHubu.

</details>

## Proč baka?

<img align="right" src=".github/readme/coze.webp" width="90" alt="Natsuki">

Je to začátek slova **Baka**láři a zároveň japonské ばか („blbec“). Na ikoně je Natsuki z *Doki Doki Literature Club!*

<details>
<summary>Licence a obrázky</summary>

<a href="LICENSE"><img src=".github/readme/mit.png" width="51" alt="Kód: MIT"></a>

Baka je studentský projekt bez spojení s BAKALÁŘI software s.r.o. nebo Team Salvato. Kód: [MIT](LICENSE). Source Sans 3 a Daybook Sans: [SIL OFL 1.1](assets/licenses/OFL.txt). [Tabler Icons](assets/licenses/tabler-icons-MIT.txt): MIT.

Logo Bakalářů a ilustrace [Natsuki](https://doki-doki-literature-club.fandom.com/wiki/Natsuki_(DDLC)) a [Natsuki chibi](https://ddlc.moe/images/sticker_n.png) z *Doki Doki Literature Club!* (© Team Salvato, kresba Satchely) v ikonách, samolepkách a [obrázku pro sdílení](.github/social-preview.png) nejsou součástí licence MIT.

</details>
