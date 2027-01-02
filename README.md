# Brightdesk Suite

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


**Ten focused desktop products. One consistent Brightdesk experience.**

Brightdesk is an independent, local-first desktop productivity suite. It uses original product names, code, interface design and artwork. It is not affiliated with Microsoft, Adobe or ArtCraft.

<p align="center">
  <img src="https://img.shields.io/badge/runs%20on-Windows,%20macOS,%20Linux-navy" alt="Runs on Windows, macOS and Linux">
  <img src="https://img.shields.io/badge/languages-60-blueviolet" alt="60 languages">
  <img src="https://img.shields.io/badge/everyday%20work-offline-teal" alt="Everyday work is offline">
  <img src="https://img.shields.io/badge/account-not%20needed-blue" alt="No account needed">
  <img src="https://img.shields.io/badge/0.1.0-in%20preparation-slategray" alt="Version 0.1.0 is in preparation">
  <br>
  <a href="https://github.com/conz20/Brightdesk-suite/actions/workflows/installer-checks.yml"><img src="https://github.com/conz20/Brightdesk-suite/actions/workflows/installer-checks.yml/badge.svg" alt="Latest result of the installer checks"></a>
</p>

<p align="center">
  <a href="#at-a-glance">At a glance</a> ·
  <a href="#the-ten-brightdesk-products">The ten products</a> ·
  <a href="#installers">Installers</a> ·
  <a href="#languages">Languages</a> ·
  <a href="#build-from-source">Build from source</a> ·
  <a href="#get-help-or-share-an-idea">Get help</a> ·
  <a href="https://brightdesk-wiki.pages.dev/">Brightdesk Wiki</a>
</p>

> [!IMPORTANT]
> **Brightdesk 0.1.0 is still being prepared, so there is nothing to download yet.** When it is ready, it will be on the [releases page](https://github.com/conz20/Brightdesk-suite/releases).

## At a glance

<table>
  <tr>
    <td width="33%" valign="top"><h3>One front door</h3>See all ten products in one window, and open the ones you have installed.</td>
    <td width="33%" valign="top"><h3>Your choice of updates</h3>The bell shows when something new is out. You decide when to update an app.</td>
    <td width="33%" valign="top"><h3>Pick up where you left off</h3>Files lists your latest work from the Brightdesk apps, newest first.</td>
  </tr>
  <tr>
    <td width="33%" valign="top"><h3>Your work stays with you</h3>Documents stay on your computer. There is no account to make.</td>
    <td width="33%" valign="top"><h3>Looks the way you like</h3>Choose light or dark, and see your products as a grid or a list.</td>
    <td width="33%" valign="top"><h3>Separate programs</h3>Each product also opens by itself, without the Suite.</td>
  </tr>
</table>

## Brightdesk identity

Brightdesk has its own original visual identity: a geometric four-panel mark, a distinctive wordmark, a deep-navy foundation and a cyan-to-violet accent gradient. The identity is recognisable across the Suite and all ten products.

<p align="center"><img src="assets/brand/brightdesk-logo.svg" alt="Brightdesk Office Suite logo: the original four-panel mark and Brightdesk wordmark" width="420"></p>

The full logo combines the four-panel symbol with the **brightdesk** wordmark and **OFFICE SUITE** lettering. The standalone application mark is the four-panel symbol without the wordmark. View the [full Brightdesk logo SVG](assets/brand/brightdesk-logo.svg) or the [standalone Suite mark SVG](src/assets/brand/brightdesk-suite-mark.svg).

The Suite icon and the ten product icons were redrawn on 20 December 2026 as one family: the same ideas and product colours, on one shared grid. The interface pictures in this README show the new icons since 21 December 2026.

The Suite's identity belongs in the installed application identity and native application window, not repeated inside the Home artwork. The Home design stays focused on the customer's products and work.

## The Brightdesk Suite experience

The Suite is the front door to the ten Brightdesk programs. It opens them, shows what is installed, lists recent work and brings updates.

### Home

<p align="center"><img src="assets/product-experience/brightdesk-home.svg" alt="Brightdesk Suite Home with the navy side bar and all ten product cards" width="100%"></p>

The picture above is the refreshed Home screen design reference. Like the Suite itself, the side bar in these pictures has Home, Apps and Files; Voice is not shown. The top bar reads **Your apps**. The products are headed **Your products**, with the line **Ten focused tools, connected by one Brightdesk experience.** The redundant **MY APPS** label is hidden on Home, so the section has one clear heading.

- **The cards always keep the same order:** Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, then Workspace. Five sit side by side in a normal window, fewer in a smaller one.
- **Each card has one colour**, the same as that product's logo and window. Names, text, lines and buttons line up from card to card.
- **Each card says where it stands:** Checking, Not installed, Installed or In use.
- **Top right:** 38 px circular Notifications and Settings controls.

### Grid or List

The **Grid** and **List** buttons above the products change how Home and Apps show them. The grid of cards is the normal view. The list shows the same products in the same order as rows, with the same status, version, buttons and three dots menu. The choice is remembered on this computer.

Beside the buttons is the version of the Suite. An installed product shows its own version in both views, and says when a newer one is available. A product that is not installed has no version to show.

The list is the same cards arranged by `src/suite-shell.css`, and `tests/product-view.test.js` checks both views. The pictures in this README were drawn before these buttons were added.

### Dark mode

<p align="center"><img src="assets/product-experience/brightdesk-home-dark.svg" alt="Brightdesk Suite Home in dark mode" width="100%"></p>

In Settings, choose **Light**, **Dark** or **Match my computer**. The Suite starts in light. The choice is kept on this computer and does not change the apps or any document.

### Apps

<p align="center"><img src="assets/product-experience/brightdesk-apps.svg" alt="The Apps page with four installed products" width="100%"></p>

Apps shows only the programs that are installed. Those in use come first and are marked **In use**. The three dots hold **Update**, **Hide from Switch product** and **Uninstall**. Hiding a product removes it from the contextual navigation shown in the **Switch product** sidebar, but does not uninstall it or touch any files.

### Files

<p align="center"><img src="assets/product-experience/brightdesk-files.svg" alt="The Files page with recent work from several products, newest first" width="100%"></p>

Files lists the last 12 pieces of work that were changed in the Brightdesk apps, newest first. It refreshes by itself while it is open. A click opens the app that the work belongs to. Work whose app is not installed is greyed out, and deleted work cannot be opened. Each app keeps its own list of titles and times on this computer (`Brightdesk Recent Work`); the Suite only reads those lists (`src/recent-work-store.js`). Database, Decks, Forms, Notes, Planner, Sheets, To Do and Workspace keep such a list. Pages does not yet, and Lists has not been checked.

### Settings

<p align="center"><img src="assets/product-experience/brightdesk-settings.svg" alt="The Settings page with the light, dark and match my computer choices" width="100%"></p>

The **cogwheel** opens Settings: the appearance, the display language, the spelling language and the dictionaries. Update choices are in the bell.

### Languages

The Suite's own screens are in 60 languages. The nine kinds of English differ only in spelling.

| No. | Language | No. | Language | No. | Language |
| ---: | --- | ---: | --- | ---: | --- |
| 1 | English (Australia) | 21 | French (France): Français (France) | 41 | Persian: فارسی |
| 2 | English (United States) | 22 | German (Germany): Deutsch (Deutschland) | 42 | Polish: Polski |
| 3 | English (United Kingdom) | 23 | Greek: Ελληνικά | 43 | Portuguese (Brazil): Português (Brasil) |
| 4 | English (Canada) | 24 | Gujarati: ગુજરાતી | 44 | Punjabi: ਪੰਜਾਬੀ |
| 5 | English (New Zealand) | 25 | Hausa | 45 | Romanian: Română |
| 6 | English (Ireland) | 26 | Hebrew: עברית | 46 | Russian: Русский |
| 7 | English (South Africa) | 27 | Hindi: हिन्दी | 47 | Sinhala: සිංහල |
| 8 | English (India) | 28 | Hungarian: Magyar | 48 | Slovak: Slovenčina |
| 9 | English (Singapore) | 29 | Igbo: Asụsụ Igbo | 49 | Spanish (Spain): Español (España) |
| 10 | Amharic: አማርኛ | 30 | Indonesian: Bahasa Indonesia | 50 | Swahili: Kiswahili |
| 11 | Arabic: العربية | 31 | Italian: Italiano | 51 | Swedish: Svenska |
| 12 | Bengali: বাংলা | 32 | Japanese: 日本語 | 52 | Tamil: தமிழ் |
| 13 | Burmese: မြန်မာ | 33 | Kannada: ಕನ್ನಡ | 53 | Telugu: తెలుగు |
| 14 | Chinese (Simplified): 简体中文 | 34 | Khmer: ខ្មែរ | 54 | Thai: ไทย |
| 15 | Chinese (Traditional): 繁體中文 | 35 | Korean: 한국어 | 55 | Turkish: Türkçe |
| 16 | Czech: Čeština | 36 | Malay: Bahasa Melayu | 56 | Ukrainian: Українська |
| 17 | Danish: Dansk | 37 | Malayalam: മലയാളം | 57 | Urdu: اردو |
| 18 | Dutch: Nederlands | 38 | Marathi: मराठी | 58 | Vietnamese: Tiếng Việt |
| 19 | Filipino | 39 | Nepali: नेपाली | 59 | Yoruba: Yorùbá |
| 20 | Finnish: Suomi | 40 | Norwegian: Norsk bokmål | 60 | Zulu: isiZulu |

The first time it opens, the Suite uses the language of the computer when it is one of these, and English otherwise. Another language can be chosen in Settings, works at once and needs no internet. Arabic, Hebrew, Persian and Urdu turn the whole window around to read from right to left.

- **Not yet read by native speakers.** The translations were written by an AI assistant. Corrections are welcome.
- **Still in English:** product names, some update and error messages, the Terms, the Voice window, and the names in the spelling list.
- **The ten apps are separate.** Their own screens are not covered by this list.
- **Spelling** is separate too. 37 of the 60 languages have a word list on Windows and Linux: the nine kinds of English, and the 28 named under Spelling dictionaries and the network. Settings says when the chosen language has none.

To add a language, add its file to `src/languages/` and its line to `src/language-service.js`. The tests fail when a word, or a blank such as `{name}`, is missing.

### The side bar

The side bar is 76 px wide. This 76 px rail stays in view while a page scrolls. Every destination has its own icon above its name: **Home**, **Apps** and **Files**. Home, Apps, Files and Settings all use the same 76 px solid-navy rail and the same page frame, so nothing jumps when moving between them. [Voice conversion](#local-voice-conversion) is not shown in the Suite; each product has its own. The Suite logo is not repeated here; it belongs to the installed program and its window.

### Keyboard

| What it does | Mac | Windows | Linux |
| --- | --- | --- | --- |
| Go to Home | Cmd+1 | Ctrl+1 | Ctrl+1 |
| Go to Apps | Cmd+2 | Ctrl+2 | Ctrl+2 |
| Go to Files | Cmd+3 | Ctrl+3 | Ctrl+3 |
| Open Settings | Cmd+, (comma) | Ctrl+, (comma) | Ctrl+, (comma) |
| Move up or down in a three dots menu | Up or Down | Up or Down | Up or Down |
| Go to the first or last item in a three dots menu | Fn+Left or Fn+Right | Home or End | Home or End |
| Close a menu or the bell | Esc | Esc | Esc |

### The window

The Suite remembers its size and place. If the screen it was on is gone, it opens on the main screen. This and the appearance are kept in `window-state.json` in the Suite's own data folder (`src/window-state.js`).

### Before any app is installed

<p align="center"><img src="assets/product-experience/brightdesk-home-window.svg" alt="Brightdesk Suite Home before any product is installed" width="100%"></p>

### About these pictures

They are drawings made from the real Suite window, version 0.1.0, running from source on Linux on 20 December 2026. The installed apps and the titles in Files are made-up examples. They are not screenshots of an installed copy, and Windows and macOS have not been checked by hand.

The look of the Suite's own pages is in `src/suite-shell.css`, with one list of colours for light and one for dark. Older product screens use the wider **SWITCH PRODUCT** sidebar and `src/styles.css`.

## Independent application launching

When a standalone Brightdesk product is installed and registered with the operating system, choosing **Open** in the Suite launches that product as its own desktop application. If the product is not installed, the Suite says so and opens nothing else. It never runs a product inside itself.

Installing, hiding or closing a product remains separate from the local documents it owns.

**Terms:** people agree to the Brightdesk Terms and Conditions once. On Windows and macOS the installer shows them, so the Suite opens straight away afterwards. On Linux `installer/install-linux.sh` shows them, so the Suite opens straight away afterwards too. A Linux package installed without that script shows them the first time the Suite opens.

The native launcher checks the registrations produced by both the Suite's combined product packaging and the individual product repositories. On Windows it recognises the Brightdesk Start Menu group and a product shortcut placed directly in Programs. On macOS it uses the product's `org.brightdesk.<app-id>` bundle identifier. On Linux it recognises the canonical `org.brightdesk.<app-id>.desktop` entry and the standalone package's executable-name fallback. This keeps the Suite's **Open** action connected when a product was installed from either approved packaging path.

Opening an app starts the program already installed on that computer. Each card has one main button, **Open** or **Install**. **Update** and **Uninstall** are in the three dots menu of an installed app:

- **One download page for everything** is ready in `website/download/`: the Suite and the ten products, for Windows, Mac and Linux. It only offers what installs normally, so nobody has to get past a security warning: Windows once the installers are signed and open cleanly, Mac once Apple has notarised them, Linux from the release. Brightdesk is not in any app store. Everything else says "Coming soon". `node scripts/build-download-page.js` builds it as one file. It is not online.
- **Install** and **Update** ask GitHub for the product's latest release and open its official page in the browser. The person downloads and runs the installer. The Suite never runs a downloaded file itself. No product has been released yet, so both currently say there is nothing to download.
- **Checked downloads (switched off):** `src/product-delivery.js` can fetch an app's installer through Brightdesk Resource Delivery. It reads a sealed list from GitHub, and checks the seal and the file. The card shows a bar, the percentage and **Cancel** while it downloads, and then **Open installer**: the installer opens only when the person chooses that. Several apps can be asked for at once: one is fetched at a time, and the others show **Waiting for its turn** and can be cancelled. Before each download the Suite checks that the disk has room for it. After a lost connection, **Try again** goes on where the download stopped, and the whole file is still checked. It is used only when the Suite trusts a release key, and it trusts none yet, so nothing has changed for people using the Suite. The four files in `src/resource-delivery/` are exact copies; `SOURCE.json` there records where they come from. The words are in all 60 languages, nine of them kinds of English; people who speak the other 51 have not checked the translations. Still to do: the real keys, and tests with published installers on Windows, macOS and Linux.
- **Installer names** follow the ones electron-builder makes. For Pages 0.1.0 these are `Brightdesk-Pages-0.1.0-x64.exe`, `Brightdesk-Pages-0.1.0-universal.dmg` and `brightdesk-pages-0.1.0-x86_64.AppImage`.
- **Checking for updates** sends nothing about the person, their work or their computer. The update library would add a lasting number for each computer, so it is replaced by the same word for everyone (`tests/update-privacy.test.js`).
- **Uninstall** asks first, then starts the program's own uninstaller on Windows, moves the program to the Trash on macOS, or removes its DEB package on Linux after the system asks for permission. Documents stay on the computer. An AppImage that was added by hand has to be removed by hand.

**Updates** are in the bell. Every time the Suite opens, in both modes, it asks GitHub for the latest releases of the Suite and of the installed apps. Nothing about the person or their documents is sent. Without a connection the Suite stays quiet.

1. A new version asks once, in a pop-up with **Update** and **Later**.
2. After **Later**, or once it has been seen in the bell, that version does not pop up again. The person stays on the current version, and the update waits in the bell. Clear all does not remove it.
3. When the update is installed, it leaves the bell and a short message names the new version. A still newer version asks again.

| Mode | The Suite itself | Installed apps |
| --- | --- | --- |
| Manual (starting choice) | Asks; the person chooses Update Suite | Asks; the person chooses Update |
| Automatic | Downloads by itself, speaks up when the update is ready, and installs when the Suite closes. After Later, that version is not installed by itself. Looks again every six hours | Asks; looks again every six hours; the person chooses Update |

Automatic updates of the Suite itself need a published release. Until then the Suite says that updates are not available for this build. A Suite installed from the DEB package is updated by installing the newer DEB.

The Suite reads what is installed from the operating system when it starts and whenever its window is used again (`src/product-manager.js`). It keeps no list of its own.

Nothing is drawn while the Suite starts (`src/first-drawing.css`), so an unfinished page is never seen when its window opens.

## Installers

These are the files made for the Suite. The Windows and Mac ones will be offered once they are signed and open with no warning. Each of the ten products has its own installer, on its own releases page.

| Computer | File | What it is |
| --- | --- | --- |
| Windows, 64-bit Intel or AMD | `Brightdesk-Office-Suite-0.1.0-x64.exe` | Installer. Adds the Suite to the Start menu and the desktop. |
| Mac, Apple silicon or Intel | `Brightdesk-Office-Suite-0.1.0-universal.dmg` | Disk image. Drag the Suite to Applications. |
| Mac, Apple silicon or Intel | `Brightdesk-Office-Suite-0.1.0-universal.pkg` | Installer that puts the Suite in Applications for you. |
| Linux, 64-bit Intel or AMD | `Brightdesk-Office-Suite-0.1.0-x86_64.AppImage` | One file that runs without installing. |
| Debian, Ubuntu and similar, 64-bit Intel or AMD | `brightdesk-office-suite-0.1.0-amd64.deb` | Package. Adds the Suite to the applications menu. |

A Mac `.zip` is also built, but the DMG or PKG is the one to use for a first installation. There are no installers for Windows or Linux on Arm.

Each system also gets a list of SHA-256 checksums, such as `Brightdesk-SHA256SUMS-WIN.txt`, for checking that a download is complete and unchanged. The full steps are in [Installing Brightdesk](docs/INSTALLATION.md).

### Where things are kept

| Computer | The Suite | The Suite's settings |
| --- | --- | --- |
| Windows | The folder chosen in the installer | `%APPDATA%\brightdesk-suite` |
| Mac | `/Applications/Brightdesk Office Suite.app` | `~/Library/Application Support/brightdesk-suite` |
| Linux, DEB | Placed by the package manager | `~/.config/brightdesk-suite` |
| Linux, AppImage | Wherever the file is saved | `~/.config/brightdesk-suite` |

Uninstalling the Suite leaves its settings in place, so they are still there if it is installed again.

## The ten Brightdesk products

These are the only products in the approved suite. The ten-product lineup is complete.

| Product | Original icon | Purpose |
| --- | :---: | --- |
| **Brightdesk Pages** | <img src="assets/icons/pages.svg" alt="Pages icon" width="48"> | Create and format documents, letters and reports. |
| **Brightdesk Sheets** | <img src="assets/icons/sheets.svg" alt="Sheets icon" width="48"> | Work with spreadsheets, formulas, calculations and data. |
| **Brightdesk Decks** | <img src="assets/icons/decks.svg" alt="Decks icon" width="48"> | Create, edit and present slide presentations. |
| **Brightdesk Notes** | <img src="assets/icons/notes.svg" alt="Notes icon" width="48"> | Capture and organise quick notes and ideas. |
| **Brightdesk Database** | <img src="assets/icons/database.svg" alt="Database icon" width="48"> | Build local tables, define fields and manage records. |
| **Brightdesk Forms** | <img src="assets/icons/forms.svg" alt="Forms icon" width="48"> | Create forms, preview questions and collect responses locally. |
| **Brightdesk Lists** | <img src="assets/icons/lists.svg" alt="Lists icon" width="48"> | Organise records with custom columns, search, filters and sorting. |
| **Brightdesk Planner** | <img src="assets/icons/planner.svg" alt="Planner icon" width="48"> | Organise plans, buckets, tasks, priorities and progress. |
| **Brightdesk To Do** | <img src="assets/icons/to-do.svg" alt="To Do icon" width="48"> | Manage personal tasks, due dates and daily priorities. |
| **Brightdesk Workspace** | <img src="assets/icons/workspace.svg" alt="Workspace icon" width="48"> | Bring project pages, notes, checklists and information together. |

Brightdesk-AI is internal development tooling, not an eleventh customer product. Brightdesk-Wiki is the separate online help resource, not a product inside the Suite. Outlook, OneDrive, Teams and other unapproved products are not part of Brightdesk.

### Find each product

Each product has its own home on GitHub. The releases pages stay empty until the first release. Guides for all ten are in the [Brightdesk Wiki](https://brightdesk-wiki.pages.dev/).

| Product | Code | Downloads | Help |
| --- | --- | --- | --- |
| **Brightdesk Pages** | [Source](https://github.com/conz20/Brightdesk-Pages) | [Releases](https://github.com/conz20/Brightdesk-Pages/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Pages/issues) |
| **Brightdesk Sheets** | [Source](https://github.com/conz20/Brightdesk-Sheets) | [Releases](https://github.com/conz20/Brightdesk-Sheets/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Sheets/issues) |
| **Brightdesk Decks** | [Source](https://github.com/conz20/Brightdesk-Decks) | [Releases](https://github.com/conz20/Brightdesk-Decks/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Decks/issues) |
| **Brightdesk Notes** | [Source](https://github.com/conz20/Brightdesk-Notes) | [Releases](https://github.com/conz20/Brightdesk-Notes/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Notes/issues) |
| **Brightdesk Database** | [Source](https://github.com/conz20/Brightdesk-Database) | [Releases](https://github.com/conz20/Brightdesk-Database/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Database/issues) |
| **Brightdesk Forms** | [Source](https://github.com/conz20/Brightdesk-Forms) | [Releases](https://github.com/conz20/Brightdesk-Forms/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Forms/issues) |
| **Brightdesk Lists** | [Source](https://github.com/conz20/Brightdesk-Lists) | [Releases](https://github.com/conz20/Brightdesk-Lists/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Lists/issues) |
| **Brightdesk Planner** | [Source](https://github.com/conz20/Brightdesk-Planner) | [Releases](https://github.com/conz20/Brightdesk-Planner/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Planner/issues) |
| **Brightdesk To Do** | [Source](https://github.com/conz20/Brightdesk-To-Do) | [Releases](https://github.com/conz20/Brightdesk-To-Do/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-To-Do/issues) |
| **Brightdesk Workspace** | [Source](https://github.com/conz20/Brightdesk-Workspace) | [Releases](https://github.com/conz20/Brightdesk-Workspace/releases) | [Problems and ideas](https://github.com/conz20/Brightdesk-Workspace/issues) |

## Visual language

The Brightdesk visual language is professional, clear, calm and recognisable across the Suite and all ten products.

### Core colours

| Colour | Hex value | Use |
| --- | --- | --- |
| Deep ink | `#16224A` | Logo tile (shaded from `#2C3C70` to `#0D1630`) |
| Bright cyan | `#5AD3F0` | Large panel, shading to violet |
| Violet | `#7868E8` | Large panel finish |
| Soft violet | `#A899FF` | Top-right panel, shading to `#7C6AE6` |
| Blue | `#63A6F7` | Bottom-left panel, shading to `#3F7BDB` |
| Teal | `#56D0BC` | Bottom-right panel, shading to `#34A593` |
| Ink | `#17233D` | Primary wordmark and heading colour |
| Slate | `#63718B` | Secondary text |

### Typography and layout

- Use a clear sans-serif typeface with strong readability.
- Keep the Brightdesk wordmark visually distinct from product names.
- Use consistent spacing, alignment, corner radii and restrained shadows.
- Give each product its own recognisable accent colour and original icon.
- Keep layouts focused and uncluttered, with clear headings and readable controls.
- Use the same approved visual system across Windows, macOS and Linux; adapt only operating-system conventions where needed.

### Product identity

Use each product's original SVG icon consistently in the Suite Home cards, product navigation, application windows and product artwork. Do not substitute emoji, generic symbols or another product's icon.

Customer-facing product names use the full Brightdesk name and follow this exact order: **Brightdesk Pages, Brightdesk Sheets, Brightdesk Decks, Brightdesk Notes, Brightdesk Database, Brightdesk Forms, Brightdesk Lists, Brightdesk Planner, Brightdesk To Do and Brightdesk Workspace**. Use shorter labels only when a control is genuinely space-constrained; keep the full Brightdesk name in product headings, Home cards, app titles and installer identity.

## Brand consistency

Brightdesk is written as one word with a capital **B** in normal text. Keep the four-panel Suite mark, wordmark, colour palette, product names and original product icons consistent wherever Brightdesk is presented.

Do not add products, alter approved product names, introduce unrelated visual marks, or place Suite branding inside the Home artwork. The Suite identity and the ten product identities work together as one original Brightdesk family.

Only the logos and icons approved on 21 December 2026 are kept in this project. Pictures that showed the earlier logo, such as the old `assets/hero-showcase.png` mock-up, have been removed.


## GitHub-only build and release automation

Brightdesk development, tests, installer builds, artifact verification and release preparation run on GitHub-hosted GitHub Actions runners. The Suite release pipeline uses GitHub-hosted Linux for preparation and collection, plus GitHub-hosted Linux, Windows and macOS runners for their matching platform builds. It does not require the owner's MacBook, another personal computer, WSL or a self-hosted runner. The build reads the public product repositories directly to check their sources; the `BRIGHTDESK_PROJECT_TOKEN` Actions secret is needed only if one of them becomes private. Its platform steps all run in Bash, so a failed check stops the Windows build too. A product installer packs that product's `src` folder, plus any folder beside it that its window loads files from; Brightdesk Notes is the only product with one, `vendor-notecraft`. The product source check accepts files from that folder for Notes only. **The Suite release contains only the Suite.** Each app is built, tested and released by its own repository, which is where the Suite's Install and Update buttons send people. App installers built here with `npm run dist:apps:*` are for development only: they lack parts the apps need, such as the dictation engine, so the release workflow does not build or publish them.

**The Suite's installers are tried out, not only built.** `node scripts/verify-installer.js <win|mac|linux> <folder>` installs the finished Suite, opens it with the internet cut off, chooses the dark appearance, stops the program without warning and opens it again. It then installs the Suite over the top, uninstalls it and installs it once more, and checks each time that the choice is still there. Only the update check may ask for anything online. The *Suite installer checks* workflow does this on Windows and Linux for every change to the program, and once a day on Apple and Intel Macs too. The release workflow does it on all of them before it collects any installer. Run it only on a test computer, because it installs and removes the Suite. The macOS package always installs into Applications, even when another copy is somewhere else on that Mac.

**The download buttons are pressed, not only tested.** `npx electron tests/window/download-window.cjs` opens the real Suite window with a practice key and a pretend internet, and presses Install, Cancel, Try again and Open installer. It also tries a lost connection, no internet, a list sealed by someone else and a damaged installer. Nothing real is fetched or installed. The *Suite download window* workflow does this on Windows, macOS and Linux when the download window changes, and keeps pictures of it. On Linux without a screen, put `xvfb-run -a` in front.

The included GitHub Actions usage is the only approved compute budget. Do not enable paid usage, purchase runner minutes or fall back to a personal/self-hosted runner if capacity is unavailable. When GitHub-hosted capacity is exhausted or a job cannot be allocated, report the blocker and wait for included capacity to be available. Publishing remains a separate, explicit owner-approved action; the release workflow defaults to no publishing.

The Suite lockfile also pins ExcelJS's nested archive reader to the patched `unzipper` **0.12.5** release. A regression test checks the exact production dependency entries; the release validation runs `npm audit --audit-level=high` before any platform build.

ExcelJS's archive writer (`archiver` → `archiver-utils`) is overridden to the patched `glob` **15.0.5** release for GHSA-c6wh-w8c3-cv3g instead of downgrading ExcelJS; `tests/archiver-utils-glob.test.js` checks that both `archiver-utils` copies resolve a patched `glob` and that file expansion still works. A production-only `npm audit` reports no advisories; the remaining moderate advisories are in build-time packaging tools only.

electron-builder's YAML reader is overridden to the patched `js-yaml` **4.3.3** release for GHSA-2xrw-5p2q-h55j (high), so `npm audit --audit-level=high` passes again; `tests/dependency-security.test.js` checks that every `js-yaml` copy is 4.3.3 and that it still reads YAML.


## Standalone product source repositories

The ten root product-source directories are numbered `01-Brightdesk-Pages` through `10-Brightdesk-Workspace` so GitHub's alphabetical repository listing follows the approved product order. Each numbered directory is a Git submodule pinned to its matching standalone application repository; the original GitHub repository names and URLs are unchanged. Each follows that repository's `main` branch; the current pins are recorded in Git. The 15 December 2026 source refresh advances Pages to `290e979` and Notes to `72d4692`; the other eight product pins already matched their current standalone `main` commits. Notes now declares the same Node.js 26.14.0 LTS development runtime as the Suite. This records source revisions, not a new desktop release. Clone the Suite with `git clone --recurse-submodules`, or initialise the links in an existing checkout with `git submodule update --init --recursive`.

The Suite window start-up was repaired on 16 December 2026. The product order is now applied after its helper is loaded, and the Export button, task count, welcome description and proofing-language status are back in the window. `tests/suite-startup.test.js` runs the real page and opens the Suite home plus all ten product workspaces, and fails on any script error. Focus mode in Pages also works again, and the Lists source link now points to its own start-up repair, `9be54cd`.

On 17 December 2026 the Database, Forms, Planner, To Do and Workspace source links moved to their start-up repairs: `e561f5b`, `6528cd2`, `8366dce`, `2f108fe` and `940bbb5`. In those apps the Forms, Planner, Database and Workspace modules never loaded, because shared page scripts clashed and part of the Forms page was missing. Each repository now has `tests/page-startup.test.js` to catch this. Later that day Pages (`7d2f3ee`), Sheets (`0dc903f`), Decks (`c4a6dfa`) and Notes (`7d778b1`) moved to their own start-up repairs, and Database (`44c2c90`) and Forms (`3453f93`) to their Windows packaging fix. The other nine links then moved to the commits that stop the spell checker's background downloads, and Pages moved to `fe939a2` with the same fix. All ten links match each repository's `main`. The Suite and all ten apps open in a real Electron window on Linux without errors; Windows, macOS and the installers have not been tested this way.

All ten product repositories are public, so anyone can initialise these source links.

Run `bash scripts/update-product-repositories.sh` to refresh all ten submodule pointers together. The script refuses to update a product checkout containing local edits and stages only the Suite's gitlink changes. Review and record those changes in Brightdesk-suite; the script does not write to the standalone repositories.

Brightdesk Pages and Brightdesk Notes now point at their latest `main` revisions: Pages includes the shell-free installer build and the repaired maintenance workflow, and Notes now runs on Node.js **26.14.0** like every other Brightdesk product.

The Suite does not run these sources. They are checked out to check each product's source and for development builds; the programs themselves are built and released by their own repositories, and are installed and started separately. On 28 December 2026 all ten links moved from their 17 December commits to each repository's current `main`. On 29 December Pages, Notes and To Do moved again. On 30 December all ten moved twice, the second time to pick up the `tar` security fix in every app and the fix for words lost when saving to Word in Pages. On 1 January 2027 all ten moved again.

The Suite installer does not contain the ten products. Older copies of their screens remain in the Suite source, because the product installers built in this repository still use them; the Suite cannot open them. Each standalone app installer bundles only its own product renderer. The installer workflow checks out all ten submodules before building. Run `node scripts/verify-product-sources.js` before a local release build. Updating the submodule pins does not itself publish installers; releases still require successful artifact verification and the owner's separate approval.

## Renderer service isolation

The Suite loads its browser renderer files as classic scripts in a defined order. Database, Forms, Planner and Workspace service modules use private function scopes so their internal declarations cannot collide with other renderer scripts. Each module attaches only its named `Brightdesk…Service` API to the renderer window and retains its CommonJS export for tests and tooling.

The renderer integration regression test evaluates the real script order in one browser realm and exercises the fictional screenshot-data setup for the complete ten-product Suite. Keep this test current whenever a renderer script is added, moved or renamed.

The regression must remain part of the normal Node test suite; do not convert the renderer services back to unscoped classic-script declarations.


## Build from source

This is for people who want to work on the code. Nobody needs it to use Brightdesk.

You need Git, Node.js **26.15.1** exactly, and npm 11. npm 10 cannot install the locked packages.

```sh
git clone --recurse-submodules https://github.com/conz20/Brightdesk-suite.git
cd Brightdesk-suite
npm ci
npm start
```

| Command | What it does |
| --- | --- |
| `npm start` | Opens the Suite from source |
| `npm test` | Runs the automatic tests |
| `npm run check:node` | Checks the Node.js version |
| `npm run typecheck` | Checks the TypeScript code |
| `npm run dist:win`, `dist:mac` or `dist:linux` | Builds the installers. Run it on the matching system, with Rust **1.100.1** installed. It publishes nothing |

New contributors and AI agents: start with [`AGENTS.md`](AGENTS.md).

## Build toolchains

The integrated Suite uses Node.js **26.15.1 LTS**, Electron **45.8.3 stable** (bundled Node.js **24.24.0**) and electron-builder **26.18.1 stable**. The Suite Rust engine uses Rust **1.101.0**. These root toolchains are pinned or checked across the Suite package manifest, lockfile, local runtime selectors, developer container, contributor instructions and hosted workflows. The root Rust workflow validates the Suite engine and native Node-API addon. Each linked standalone product repository owns its own package manifest, lockfile, runtime pins, native implementation and CI results; a successful Suite check does not certify all ten independent product builds. Review the exact source repository's own checks before treating an app revision as release-ready.

The Suite and the ten linked products all use Electron 45.8.3. The Linux `.deb` package names the same maintainer as the products.

The Suite's Node-API module is generated from the root `rust/` workspace by `scripts/build-native.js` and written to `native/brightdesk_engine.node`. For macOS, the build combines the ARM64 and x64 Rust outputs into the universal module used by the Suite installer. Keep the Suite Rust source, Cargo manifests and lockfiles in version control, and regenerate native modules on the GitHub-hosted build runner rather than storing generated binaries in Git. Native engines in the independent product repositories are maintained and verified separately.

`npm run check:node` (`scripts/check-node24.js`) reads the required Node.js version only from `package.json` `engines.node`, so a runtime update never needs a second edit there; a missing value is reported as an error. `scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary instead of `npx` through a shell, so standalone app builds on Windows work from project folders whose paths contain spaces or shell characters. `tests/check-node-runtime.test.js` and `tests/build-app-invocation.test.js` cover both.

The build tools depend on `semver` 7 and `plist`. `package.json` overrides pin them to the patched `semver` **7.8.6** and `plist` **5.2.2**, so `npm audit --audit-level=high` passes. Older `semver` 5 and 6 copies used by other build tools are left as they are. ExcelJS keeps the patched `unzipper` **0.12.5**; `tests/dependency-security.test.js` checks the copy ExcelJS actually loads, whether npm nests it or shares the top-level one. The root lockfile also pins the patched transitive `js-yaml` **4.3.3** to address GHSA-2xrw-5p2q-h55j; this does not change the customer-facing runtime or any application feature.

The automated screenshot capture and screenshot-evidence helpers remain in `src/` for GitHub CI and regression tests. They load only when the explicit screenshot-test environment flag is enabled and are excluded from customer installer packages.

## Microsoft open-source reuse

Brightdesk's portfolio-wide record of selected Microsoft-published source, product destinations, source provenance, runtime-integration boundaries and screened alternatives is maintained in [the Microsoft open-source reuse register](docs/MICROSOFT_OPEN_SOURCE_REUSE_REGISTER.md). Product-local source maps record the actual files preserved in each product. A source snapshot is not a completed or verified runtime feature.

### Spelling dictionaries and the network

On Windows and Linux, Electron's built-in spell checker used to download dictionaries from a Google server when the program opened. `src/spellcheck-network.js` stops that. Word lists come with the Suite in `src/spelling/` instead, and `src/suite-spelling.js` puts one where the checker looks when its language is chosen under Settings, Spelling language. There are lists for English (Australia, Canada, United Kingdom and United States; the other kinds of English use the nearest one), French, German, Spanish, Italian, Russian, Turkish, Dutch, Swedish, Greek, Persian, Hebrew, Romanian, Danish, Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese. Arabic, Filipino, Finnish, Hungarian, Malay and Urdu are checked by `src/own-spelling.js`, which runs Hunspell in a thread of its own on this computer, with the files and licences in `src/own-spelling/`. A language without a list is not checked on Linux, and on Windows only where Windows has one. They are the lists of the ten products, with their licences beside them. macOS keeps its own spell checker.

### Saved work after a sudden stop

`src/storage-durability.js` writes saved work to disk every second. Before this, work shown as saved could be lost if the program was forced to stop within a few seconds. Changes from the last second or so can still be lost.

### Language files after an update

The program used to refuse to start when the language file on the computer differed from its own, which every update with new wording would have caused. `src/language-pack-store.js` now replaces that file with the copy inside the program. A changed file is never used.


### Mac install window and Linux software centres

The `.dmg` opens a window in the colours of the Suite icon, with the steps for opening it the first time. `scripts/make-mac-window.js` draws only the background, from `installer/mac-window/layout.js`; the icon in the window is the Suite's own. The window still needs to be looked at on a real Mac.

`installer/linux/org.brightdesk.suite.metainfo.xml` is what Linux software centres show about the Suite. The `.deb` puts it in place. The menu entry on Linux is `org.brightdesk.suite.desktop`, and the open window belongs to it. Screenshots and the release date are added when the first version is published.

### Mac microphone permission

A signed Mac build blocks the microphone unless the installer declares it. `installer/entitlements.mac.plist` now does, so dictation and local voice conversion can ask for permission once the installers are signed. This has not been tested in a signed build, because signing credentials are not set up yet.

## Local voice conversion

The Voice conversion button is hidden in the Suite's side bar. The shared Brightdesk Voice manager behind it is still included, and the ten products keep their own Voice conversion and Dictate buttons. Compatible VFRM model bundles are imported locally, with model licence and source-voice permission confirmations recorded on this device. Microphone capture, voice conversion and speaker output stay in the native process; the renderer only receives control and status events. Dictation remains a separate speech-to-text feature.

The Suite installer builds and packages the pinned CPU RVC native host with its matching oneDNN THREADPOOL runtime and legal notices. No voice weights are bundled. The standalone applications have their own manager entry and installer integration. See [Brightdesk Voice PR #68](https://github.com/conz20/Brightdesk-Voice/pull/68).

**Rollout status:** part of the current source, not yet in a released installer. Automated checks build the installers with the Voice engine inside on Windows x64, macOS universal and Linux x64. Converting a real voice with a licensed model, microphone and speakers has not been tested yet.

## Get help or share an idea

You do not need to write code to help. A clear problem report or a corrected translation is just as useful.

| You want to | Where to go |
| --- | --- |
| Learn how something works | [Brightdesk Wiki](https://brightdesk-wiki.pages.dev/) |
| Report a problem with the Suite, or suggest an idea | [Open an issue](https://github.com/conz20/Brightdesk-suite/issues) |
| Report a problem with one product | Use its link in [Find each product](#find-each-product) |
| Correct a translation | [Open an issue](https://github.com/conz20/Brightdesk-suite/issues) with the language, the words now and the words you suggest |
| Try Brightdesk before its release | Follow the [steps for testers](docs/TESTING_BRIGHTDESK.md) |

Please say what you did, what you expected, what happened instead, and which computer you use. Issues are public, so leave out passwords, personal details and private documents.

## Thanks

Brightdesk Suite is built with the work of many open-source projects. Thank you to the people behind them, including:

| Project | What it does in the Suite |
| --- | --- |
| [Electron](https://www.electronjs.org/) | Runs the Suite as a desktop program |
| [electron-builder](https://www.electron.build/) | Makes the installers and supports updates |
| [Rust](https://www.rust-lang.org/) and [NAPI-RS](https://napi.rs/) | Power the native engine |
| [ExcelJS](https://github.com/exceljs/exceljs) | Reads and writes Excel files |
| [docx](https://github.com/dolanmiu/docx) and [Mammoth](https://github.com/mwilliamson/mammoth.js) | Write and read Word files |
| [PptxGenJS](https://github.com/gitbrent/PptxGenJS) | Writes PowerPoint files |
| [nspell](https://github.com/wooorm/nspell) | Checks spelling |
