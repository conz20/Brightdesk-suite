# Brightdesk Suite guide

How the Suite looks and works, page by page. For a short introduction, see the [README](../README.md).

## The Brightdesk Suite experience

The Suite is the front door to the ten Brightdesk programs. It opens them, shows what is installed, lists recent work and brings updates.

### Home

<p align="center"><img src="../assets/product-experience/brightdesk-home.svg" alt="Brightdesk Suite Home with the navy side bar and all ten product cards" width="100%"></p>

The picture above is the refreshed Home screen design reference. The top bar reads **Your apps**. The products are headed **Your products**, with the line **Ten focused tools, connected by one Brightdesk experience.** The redundant **MY APPS** label is hidden on Home, so the section has one clear heading.

- **The cards always keep the same order:** Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, then Workspace. Five sit side by side in a normal window, fewer in a smaller one.
- **Each card has one colour**, the same as that product's logo and window. Names, text, lines and buttons line up from card to card.
- **Each card says where it stands:** Checking, Not installed, Installed or In use.
- **Top right:** 38 px circular Notifications and Settings controls.

### Dark mode

<p align="center"><img src="../assets/product-experience/brightdesk-home-dark.svg" alt="Brightdesk Suite Home in dark mode" width="100%"></p>

In Settings, choose **Light**, **Dark** or **Match my computer**. The Suite starts in light. The choice is kept on this computer and does not change the apps or any document.

### Apps

<p align="center"><img src="../assets/product-experience/brightdesk-apps.svg" alt="The Apps page with four installed products" width="100%"></p>

Apps shows only the programs that are installed. Those in use come first and are marked **In use**. The three dots hold **Update**, **Hide from Switch product** and **Uninstall**. Hiding a product removes it from the contextual navigation shown in the **Switch product** sidebar, but does not uninstall it or touch any files.

### Files

<p align="center"><img src="../assets/product-experience/brightdesk-files.svg" alt="The Files page with recent work from several products, newest first" width="100%"></p>

Files lists the last 12 pieces of work that were changed in the Brightdesk apps, newest first. It refreshes by itself while it is open. A click opens the app that the work belongs to. Work whose app is not installed is greyed out, and deleted work cannot be opened. Each app keeps its own list of titles and times on this computer (`Brightdesk Recent Work`); the Suite only reads those lists (`src/recent-work-store.js`). Database, Decks, Forms, Notes, Planner, Sheets, To Do and Workspace keep such a list. Pages does not yet, and Lists has not been checked.

### Settings

<p align="center"><img src="../assets/product-experience/brightdesk-settings.svg" alt="The Settings page with the light, dark and match my computer choices" width="100%"></p>

The **cogwheel** opens Settings: the appearance, the display language, the spelling language and the dictionaries. Update choices are in the bell.

### Languages

The Suite's own screens are in 52 languages:

| Language | | Language | |
| --- | --- | --- | --- |
| English (Australia) | English (Australia) | Korean | 한국어 |
| Amharic | አማርኛ | Malay | Bahasa Melayu |
| Arabic | العربية | Malayalam | മലയാളം |
| Bengali | বাংলা | Marathi | मराठी |
| Burmese | မြန်မာ | Nepali | नेपाली |
| Chinese (Simplified) | 简体中文 | Norwegian | Norsk bokmål |
| Chinese (Traditional) | 繁體中文 | Persian | فارسی |
| Czech | Čeština | Polish | Polski |
| Danish | Dansk | Portuguese (Brazil) | Português (Brasil) |
| Dutch | Nederlands | Punjabi | ਪੰਜਾਬੀ |
| Filipino | Filipino | Romanian | Română |
| Finnish | Suomi | Russian | Русский |
| French (France) | Français (France) | Sinhala | සිංහල |
| German (Germany) | Deutsch (Deutschland) | Slovak | Slovenčina |
| Greek | Ελληνικά | Spanish (Spain) | Español (España) |
| Gujarati | ગુજરાતી | Swahili | Kiswahili |
| Hausa | Hausa | Swedish | Svenska |
| Hebrew | עברית | Tamil | தமிழ் |
| Hindi | हिन्दी | Telugu | తెలుగు |
| Hungarian | Magyar | Thai | ไทย |
| Igbo | Asụsụ Igbo | Turkish | Türkçe |
| Indonesian | Bahasa Indonesia | Ukrainian | Українська |
| Italian | Italiano | Urdu | اردو |
| Japanese | 日本語 | Vietnamese | Tiếng Việt |
| Kannada | ಕನ್ನಡ | Yoruba | Yorùbá |
| Khmer | ខ្មែរ | Zulu | isiZulu |

The first time it opens, the Suite uses the language of the computer when it is one of these, and English otherwise. Another language can be chosen in Settings, works at once and needs no internet. Arabic, Hebrew, Persian and Urdu turn the whole window around to read from right to left.

- **Not yet read by native speakers.** The translations were written by an AI assistant. Corrections are welcome.
- **Still in English:** product names, some update and error messages, the Terms, the Voice window, and the names in the spelling list.
- **The ten apps are separate.** Their own screens are not covered by this list.
- **Spelling** is separate too. No Brightdesk spelling dictionary has been released yet.

To add a language, add its file to `src/languages/` and its line to `src/language-service.js`. The tests fail when a word, or a blank such as `{name}`, is missing.

### The side bar

The side bar is 76 px wide. This 76 px rail stays in view while a page scrolls. Every destination has its own icon above its name: **Home**, **Apps**, **Files** and **Voice**. Home, Apps, Files and Settings all use the same 76 px solid-navy rail and the same page frame, so nothing jumps when moving between them. Voice opens the [voice conversion](#local-voice-conversion) window. The Suite logo is not repeated here; it belongs to the installed program and its window.

### Keyboard

| Keys | What they do |
| --- | --- |
| Ctrl+1, Ctrl+2, Ctrl+3 | Home, Apps, Files |
| Ctrl+, (comma) | Settings |
| Up, Down, Home, End | Move inside a three dots menu |
| Esc | Close a menu or the bell |

On a Mac, use Cmd instead of Ctrl.

### The window

The Suite remembers its size and place. If the screen it was on is gone, it opens on the main screen. This and the appearance are kept in `window-state.json` in the Suite's own data folder (`src/window-state.js`).

### Before any app is installed

<p align="center"><img src="../assets/product-experience/brightdesk-home-window.svg" alt="Brightdesk Suite Home before any product is installed" width="100%"></p>

### About these pictures

They are drawings made from the real Suite window, version 0.1.0, running from source on Linux on 20 December 2026. The installed apps and the titles in Files are made-up examples. They are not screenshots of an installed copy, and Windows and macOS have not been checked by hand.

The look of the Suite's own pages is in `src/suite-shell.css`, with one list of colours for light and one for dark. Older product screens use the wider **SWITCH PRODUCT** sidebar and `src/styles.css`.

## Independent application launching

When a standalone Brightdesk product is installed and registered with the operating system, choosing **Open** in the Suite launches that product as its own desktop application. If the product is not installed, the Suite says so and opens nothing else. It never runs a product inside itself.

Installing, hiding or closing a product remains separate from the local documents it owns.

**Terms:** people agree to the Brightdesk Terms and Conditions once. On Windows and macOS the installer shows them, so the Suite opens straight away afterwards. On Linux `installer/install-linux.sh` shows them, so the Suite opens straight away afterwards too. A Linux package installed without that script shows them the first time the Suite opens.

The native launcher checks the registrations produced by both the Suite's combined product packaging and the individual product repositories. On Windows it recognises the Brightdesk Start Menu group and a product shortcut placed directly in Programs. On macOS it uses the product's `org.brightdesk.<app-id>` bundle identifier. On Linux it recognises the canonical `org.brightdesk.<app-id>.desktop` entry and the standalone package's executable-name fallback. This keeps the Suite's **Open** action connected when a product was installed from either approved packaging path.

Opening an app starts the program already installed on that computer. Each card has one main button, **Open** or **Install**. **Update** and **Uninstall** are in the three dots menu of an installed app:

- **Install** and **Update** ask GitHub for the product's latest release and open its official page in the browser. The person downloads and runs the installer. The Suite never runs a downloaded file itself. No product has been released yet, so both currently say there is nothing to download.
- **Installer names** follow the ones electron-builder makes. For Pages 0.1.0 these are `Brightdesk-Pages-0.1.0-x64.exe`, `Brightdesk-Pages-0.1.0-universal.dmg` and `brightdesk-pages-0.1.0-x86_64.AppImage`.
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

## Local voice conversion

Brightdesk Office Suite includes a dedicated Voice conversion entry in its launcher. It opens the same shared Brightdesk Voice manager used by the ten standalone apps. Compatible VFRM model bundles are imported locally, with model licence and source-voice permission confirmations recorded on this device. Microphone capture, voice conversion and speaker output stay in the native process; the renderer only receives control and status events. Dictation remains a separate speech-to-text feature.

The Suite installer builds and packages the pinned CPU RVC native host with its matching oneDNN THREADPOOL runtime and legal notices. No voice weights are bundled. The standalone applications have their own manager entry and installer integration. See [Brightdesk Voice PR #68](https://github.com/conz20/Brightdesk-Voice/pull/68).

**Rollout status:** part of the current source, not yet in a released installer. Automated checks build the installers with the Voice engine inside on Windows x64, macOS universal and Linux x64. Converting a real voice with a licensed model, microphone and speakers has not been tested yet.
