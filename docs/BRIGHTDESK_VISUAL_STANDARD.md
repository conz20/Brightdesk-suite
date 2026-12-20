# Brightdesk visual and interaction standard

This is the shared design contract for Brightdesk Office Suite and all ten approved applications. It draws on familiar productivity-software conventions while keeping Brightdesk's own brand, layout, icon artwork and interaction language. It must not copy proprietary Microsoft, Adobe or ArtCraft code, logos, screenshots or distinctive trade dress.

## Owner-approved launcher preservation

The owner has explicitly approved the current Brightdesk Suite launcher appearance and layout. Keep the existing launcher, Home screen, Apps grid, navigation rail, cards, spacing and visual hierarchy as they are. Do not redesign or replace them while implementing these product requirements.

The required change is that every product works both ways: it opens directly from its own installed operating-system application icon/shortcut, and it can also be opened or focused from the Suite launcher. Both entry paths must start the same separately installed native application. The launcher must not embed the product or replace its own renderer. Keep the product's original icon consistent in the existing launcher and in its native window, desktop shortcut, Dock/taskbar, installer, metadata and product README. This is an application identity and packaging requirement, not permission to change the launcher design.


### Finish approved on 20 December 2026

The owner asked for the same launcher with a more professional finish. The layout above stays. These points are now part of it, and win over older measurements in this file where they differ:

- Home, Apps, Files and Settings share one page frame: the same heading, the same left edge and the same round buttons at the right.
- Every product card uses that product's one colour from [One colour for the logo and the window](#one-colour-for-the-logo-and-the-window). The parts of neighbouring cards line up.
- The side bar holds Home, Apps, Files and Voice, and stays in view while a page scrolls.
- Readable text is at least 11 px and has a contrast of at least 4.5 to 1, in light and in dark.
- Settings offers Light, Dark and Match my computer. Light is the starting choice.
- Languages and dictionaries are short rows, not tall boxes.

The styles are in `src/suite-shell.css`. The pictures in `assets/product-experience/` are drawn from the running window.

## The ten app windows: owner direction, 18 December 2026

This section applies to the ten app windows only, and wins over older wording in this file where they differ. The Suite launcher keeps its approved design.

- **Separate apps.** Each app is its own program with its own window. It opens by itself or from the Suite. The Suite is only a launcher and never shows an app inside itself.
- **Very close to the owner's reference screenshots** in layout, ribbon tabs, groups, panes, status bar and the way things work. Names, icons and artwork stay Brightdesk's own. Never use Microsoft or ArtCraft logos, icons or artwork.
- **AutoSave on/off switch** at the top left of all ten apps, and nowhere else. On saves by itself. Off waits for Save, shows "Not saved", and closing asks Save, Don't save or Cancel. The choice is remembered. Crash recovery still works when it is off.
- **Dictation** in the apps, worked out on the computer with no internet. It uses sherpa-onnx with the English Moonshine tiny model, pinned by checksum and added when an installer is built. The microphone is blocked unless Dictate is pressed, and no sound is stored or sent.
- **Email** from the apps. It opens a new message in the person's own mail program. Brightdesk never signs in to mail, reads contacts or sends anything.
- **Light, dark and match my computer** in every app.
- **Windows, macOS and Linux** share one design. Each system supplies its own window buttons.
- A command with nothing behind it is left out, or shown as not ready with the reason. Never fake one.

The drawings for every app are on the owner's private design canvas, titled "Brightdesk ten-app look". The shared window lives in `src/frame/` in each product repository. Change it there and carry the same change to the others; do not write a second window. Pages and Sheets hold an earlier copy, without `frame-history.js` and `frame-print.css`.

| App | Looks and works like | Light accent / tint | Dark accent / tint |
| --- | --- | --- | --- |
| Pages | Word and WordCraft | `#4650D0` / `#DEE1F9` | `#9AA4FF` / `#33386B` |
| Sheets | Excel and GridCraft | `#12703F` / `#DCF0E4` | `#63CF95` / `#1F4A34` |
| Decks | PowerPoint and DeckCraft | `#B24A00` / `#FBE6D4` | `#FFA564` / `#54331B` |
| Notes | OneNote and NoteCraft | `#0B6480` / `#D3E9F0` | `#69C6E0` / `#1D4350` |
| Database | Access | `#7433A8` / `#EEDFF8` | `#CD9FF3` / `#452F59` |
| Forms | Microsoft Forms | `#B13A33` / `#FADFDC` | `#FF9C93` / `#56302E` |
| Lists | Microsoft Lists | `#0A665E` / `#D4EEEB` | `#5FD0C4` / `#1C4541` |
| Planner | Microsoft Planner | `#2B52C0` / `#DFE7FB` | `#92B0FF` / `#2B3C69` |
| To Do | Microsoft To Do | `#2F6E1D` / `#DFF0D8` | `#98D47C` / `#2F4726` |
| Workspace | Microsoft Loop | `#5A55B8` / `#E6E5F7` | `#B4B0FF` / `#3A3868` |

Views each app offers, as its Microsoft counterpart does: Database has Datasheet and Design view. Lists has All items, Board, Calendar and Gallery. Planner has Board, Grid, Schedule and Charts. Notes has coloured section tabs above the page. Every app has a full page File area with a coloured list at the side, and a Print page with the choices on the left and the real paper on the right. Pages shows comments in a pane at the right of the page, and Track changes sits on its Review tab. Workspace adds content with `/`. Keep these names and places when adding to them.

Two layouts share that window. Pages, Sheets, Decks, Notes and Database have ribbon tabs with groups. Forms, Lists, Planner, To Do and Workspace have one command bar, as the matching Microsoft products do.

| Surface | Light | Dark |
| --- | --- | --- |
| Title bar | The app's light accent, with white text | `#1F1F22` |
| Tabs row | `#F0F0F2` | `#1F1F22` |
| Ribbon | `#FBFBFC` | `#2A2A2E` |
| Lines | `#D8D8DD` | `#434349` |
| Text | `#232327` | `#F1F1F4` |
| Quiet text | `#5C5C66` | `#B8B8C2` |
| Behind the page | `#E6E6E9` | `#131315` |
| Side panes | `#F8F8FA` | `#232327` |

## Brand foundation

- Keep the Suite's Brightdesk Office Suite name and original icon in its native application identity and window title so it is recognisable when opened or closed. Do not repeat the Suite logo or wordmark inside the Suite Home interface, README hero or Home SVG artwork.
- Use a calm, light workspace canvas, deep navy navigation, clear white content surfaces and restrained product-specific accents.
- Use the product's original application icon artwork everywhere: launcher card, sidebar, window icon, application metadata, product README and approved interface artwork. For Windows, macOS and Linux installers, pass the same canonical SVG to Electron Builder so its icon pipeline converts it into the correct platform format. Never reuse the Suite mark as a substitute for a product-specific icon.
- Application icons must be original, designed SVG or raster assets. **Do not use emoji, Unicode symbols, text glyphs, generic placeholders or single-letter initials as application icons.**
- Never substitute emoji for application icons in the launcher, navigation, README files, screenshots, approved interface artwork, documentation or release artwork.
- Keep icon silhouettes recognisable at small sizes and ensure each product has a distinct visual metaphor.
- Use consistent spacing, border radii, typography hierarchy, button heights, focus rings and motion across the portfolio.

## Ten application identities
The Home product cards, Apps catalogue and Switch product navigation must all use the same fixed order: **Brightdesk Pages, Brightdesk Sheets, Brightdesk Decks, Brightdesk Notes, Brightdesk Database, Brightdesk Forms, Brightdesk Lists, Brightdesk Planner, Brightdesk To Do and Brightdesk Workspace**. Do not sort alphabetically or by installation time. Filtering hidden or uninstalled products must never change the relative order of the remaining products. Home cards use the full Brightdesk product name.


Each installed product must open as its own top-level application window and process, with its own product name, original icon, application identity and local document context. Opening a product from the Suite must launch or focus that product; it must never silently replace the Suite renderer.


| Product | Icon metaphor | Accent family |
| --- | --- | --- |
| **Brightdesk Pages** | Document page and editing pen | Blue-violet |
| **Brightdesk Sheets** | Spreadsheet grid and chart | Green |
| **Brightdesk Decks** | Layered presentation slides | Amber |
| **Brightdesk Notes** | Open notebook and bookmark | Blue-teal |
| **Brightdesk Database** | Structured data cylinder and rows | Violet |
| **Brightdesk Forms** | Form page and response checkboxes | Coral |
| **Brightdesk Lists** | Ordered checklist rows | Teal |
| **Brightdesk Planner** | Calendar and schedule | Royal blue |
| **Brightdesk To Do** | Task list and completion check | Green |
| **Brightdesk Workspace** | Connected project panels | Slate indigo |

### One colour for the logo and the window

Each product has one colour. Its window, its buttons and its logo all use it. The logo starts a little lighter at the top left, reaches the exact window colour, and ends a little deeper. The marks on the white paper use the same hue. All ten logos share this light, depth and paper, so they look like one family.

| Product | Colour |
| --- | --- |
| Pages | `#4650D0` |
| Sheets | `#12703F` |
| Decks | `#B24A00` |
| Notes | `#0B6480` |
| Database | `#7433A8` |
| Forms | `#B13A33` |
| Lists | `#0A665E` |
| Planner | `#2B52C0` |
| To Do | `#2F6E1D` |
| Workspace | `#5A55B8` |

White words on every one of these colours have a contrast of at least 4.5 to 1. `tests/brand-colour.test.js` in each product fails when its logo and window stop matching.

The product-specific accents should help recognition, not create ten unrelated design systems. Shared surfaces, typography and interaction patterns remain common. Use the full **Brightdesk [Product]** name on Home cards, the Apps catalogue, product headings, application/window titles and installer identity. Keep the product names in the approved order: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Do not abbreviate or alter the brand in primary labels.

## Suite Home and Apps experience

The suite home should make each product immediately recognisable and manageable:

- Use one clear Settings cog in the top-right as the suite-wide entry point for local app, language and update management; do not repeat it as a sidebar item.
- Use a clean, professional **76 px-wide, full-height Suite navigation rail** with only **Home**, **Apps** and **Files**. Use a solid deep-navy background (`#14233F`), not a gradient. Stack each original navigation icon above its short label, centre both, and highlight the selected destination. Do not add secondary captions, a section heading, repeated Brightdesk branding, divider, or footer to this compact rail. The Files icon must visibly communicate a folder containing documents (an open folder plus a visible document stack), not a generic rectangle or ambiguous box. The README must show one unified Home image, not separate competing screen designs. **Apps** is the plain-language destination for all ten approved products; do not use the technical label “App Centre”. Do not add a **Create** navigation item. Keep the ten product choices in the main Apps grid, not repeated as sidebar shortcuts.
- In the Suite's own workspace context, show only products included in the Suite and not hidden by the user in a **Switch product** sidebar group. In a separately packaged product application, show the other nine approved product choices so users can move between independent applications. Selecting another product must launch its separately installed OS application; never embed it or swap the current renderer. Hide the group on the Suite's Apps and language/settings screens.
- After first-use setup, Home is the landing screen and displays all ten product cards. Apps opens the product-management screen. Files lists the work that was changed last in the Brightdesk apps, and a click opens the app it belongs to. Do not describe it as a full file browser.
- Label product-card options **Product settings** in the three-dot menu so they are clearly distinct from suite-wide Settings. The current menu lets users hide or restore a product in **Switch product** without changing its inclusion in the Suite; save this preference locally.
- Show all ten approved products in a responsive app grid with strong, product-specific application artwork.
- On Home, use the top-bar eyebrow **YOUR WORKSPACE** and heading **Your apps**. The product section below uses the heading **Your products** and the description **Ten focused tools, connected by one Brightdesk experience.** Do not place an additional eyebrow label above this heading. Keep this wording and hierarchy consistent in the running desktop interface and `assets/product-experience/brightdesk-home.svg`.
- At the 1600 × 900 reference size, use a 76 px solid deep-navy navigation rail for Home, Apps and Files. The main area starts immediately beside the rail and keeps a 36 px top inset and 38 px circular Notifications and Settings controls. The Home heading is 34 px. Keep the wider contextual Switch product sidebar for active product workspaces.
- At the 1600 × 900 reference size, use a five-column, two-row product grid with 240 px minimum card width, 240 px minimum card height, 16 px column gaps and 18 px row gaps. Reduce the column count responsively without horizontal clipping; keep the original product icons and card actions visible.
- Every card contains the app icon, product name, a concise purpose line, and a truthful In your Suite or Available to add state. Show Open plus Remove from Suite when included, or Add to Suite when not included. These are workspace-inclusion controls, not native operating-system installation actions.
- Keep Suite-inclusion state and primary actions visible; do not hide them in overflow menus.
- Users may hide every product from Switch product. Always keep Home and Apps reachable so hidden products can be restored.
- Confirm removal from the Suite and make clear that it removes workspace availability only; it does not uninstall a separate OS application or delete local documents. Native installation and removal must be handled and verified through Windows, macOS and Linux package workflows.
- Put language packs, spelling dictionaries and update preferences in the Settings area.
- Show progress and clear success/failure feedback for downloads and updates. Update availability and completion appear as dismissible desktop notifications and remain in the Notifications bell history; do not place install or update explanation cards on Home.
- Never show fabricated update states, availability or version numbers. If an action is only a design target, label it as such in documentation.

The suite is local-first desktop software. Do not add account creation, sign-in, cloud storage, online workspace or cloud-sync imagery or language. Keep navigation focused on local desktop work: Home, Apps and Files. Do not add online-service destinations or a Create sidebar button. Settings must describe controls and resources on this device. Local save states should be explicit and truthful.

## Microsoft-level completeness and individual product windows

Microsoft productivity applications are the completeness and usability benchmark for the corresponding Brightdesk product. Before a product is considered complete, compare its workflows against the current relevant Microsoft application and record missing, applicable capabilities. Add every missing capability that fits the approved Brightdesk product scope, local-first architecture, accessibility requirements and supported platforms. Do not omit a useful, established productivity feature merely because it was not in the first-use prototype. Do not copy Microsoft branding, proprietary assets, code or distinctive trade dress.

The Suite is the launcher and product manager, not a substitute workspace for the ten products. Selecting **Open** must launch or focus the separately packaged operating-system application using its registered identity: the Start Menu shortcut on Windows, its bundle identifier on macOS, or its registered desktop entry on Linux. Each product package must have a unique runtime/application identity so different products can run concurrently and a repeated launch focuses the existing product instance. Do not create product windows inside the Suite process, or silently replace the Suite renderer. Selecting another product from a product's **Switch product** control must launch that product's own installed executable. Closing a product must not close the Suite or another product; preserve local files and settings. A missing product package must produce a clear install instruction. Linux AppImages require desktop integration before this launcher can discover them; a registered DEB entry is discoverable.

## Application workspaces

Each application should use a predictable layout: brand and product navigation, page title and context, task-specific toolbar or controls, a generous working canvas, clear saved/local status and consistent empty/loading/error states. The workspace should put the core task first rather than fill space with decoration.

Product-specific controls must use the same visual language:
- Pages: document canvas, page layout, readable ribbon groups and print/export affordances.
- Sheets: formula bar, clear grid, row/column headers, selected-cell focus and chart/data tools.
- Decks: slide filmstrip, canvas, design controls and obvious presentation mode.
- Notes: notebook/page navigation, note canvas, headings, lists and quick capture.
- Database: table navigation, fields, record grid, search and export.
- Forms: question editor, preview and responses as clear workspace tabs.
- Lists: searchable, filterable table with visible columns and status.
- Planner: board and timeline views with readable task cards and priority/status metadata.
- To Do: fast task entry, My Day and other task views, completion state and daily progress.
- Workspace: project pages, notes, task and resource blocks with simple navigation.

## Accessibility and responsive quality

- Keyboard access and visible focus for every actionable control.
- Semantic labels, accessible names and logical reading order.
- High contrast for normal text; never communicate state by colour alone.
- Respect reduced-motion preferences.
- At narrow sizes, navigation and grids must adapt without clipping controls or hiding essential actions.
- Keep touch/click targets comfortable and avoid tiny three-dot menus.

## Cross-platform parity (Windows, macOS and Linux)

The same approved Brightdesk visual system and supported feature scope apply on every supported desktop operating system. Do not create a separate visual design for Windows, macOS or Linux.

- Keep shared navigation, information hierarchy, typography, spacing, radii, controls, empty/loading/error states, focus treatment and interaction behaviour aligned across platforms.
- Keep each product's original icon and approved product accent identical across platforms. Product accents distinguish the ten products; they are not operating-system themes.
- Use the same application modules and first-use workflow coverage on every platform. Do not hide or downgrade a supported feature merely because a different operating system is being used.
- Adapt only where the operating system requires it: window chrome, standard file/folder dialogs, keyboard conventions, permissions, notifications, installer surfaces and native removal controls.
- Keep text, labels, validation, save status, update status and accessibility behaviour consistent. Never use colour alone to communicate status.

### Package and release parity

The configured Suite and standalone product package targets are:

| Operating system | Suite targets | Each product's targets |
| --- | --- | --- |
| Windows | x64 NSIS installer (.exe) | x64 NSIS installer (.exe) |
| macOS | Universal DMG (.dmg), PKG (.pkg) and ZIP (.zip) | Universal DMG (.dmg), PKG (.pkg) and ZIP (.zip) |
| Linux | x64 AppImage (.AppImage) and Debian package (.deb) | x64 AppImage (.AppImage) and Debian package (.deb) |

The full release matrix contains 66 installer files: six for the Suite plus six for each of the ten products. These are build targets, not proof of a published or verified release. The manual release workflow must build the Suite and each product independently, then verify each product's expected files and checksum manifest. A release is ready only after each target operating system has completed its own native build and verification. Test install, first launch, agreement acceptance/decline, upgrade, launch after upgrade, removal and local-data handling on the actual target OS. A successful build on one OS does not verify another.

The suite's Windows and macOS installers present the Terms and Conditions during installation. Linux AppImage has no installer agreement page, so the packaged suite enforces the same blocking agreement before the first workspace opens. A valid agreement must be accepted; declining or closing the agreement exits without opening the product.

The suite owns the customer-facing version. All platform packages for one release must use the same approved source commit, version, product scope and release notes. Do not advertise automatic update delivery until a publisher/feed and its signed or otherwise approved artifacts have been configured and verified on all supported platforms. The current suite package has an empty build publishing-provider list, so an active cross-platform update feed is not yet established.

### Consistent removal outcome

Native uninstall controls differ between Windows, macOS and Linux. The interface and documentation must still give users a consistent outcome: remove the requested Brightdesk product or suite software, clearly distinguish product removal from full-suite removal, and never silently delete local project data. Confirm the exact data-retention behaviour through native uninstall tests on each OS before describing it as verified.

## README, approved interface artwork and genuine screenshots

Each product README should show the Brightdesk brand, its own original product icon, an approved product-specific interface reference, a short explanation, accurate first-use scope and truthful build/release status.

Approved interface artwork is the visual specification for the intended production interface. It is not a runtime screenshot. Never describe a design image, rendered mockup, HTML prototype or composited illustration as a capture from the running desktop software.

Genuine screenshots must:
- Be captured directly from the current Electron build running on its target desktop platform.
- Show the real product window and actual controls, not a mockup or composite.
- Demonstrate a real first-use workflow with clearly fictitious sample content.
- Avoid personal data, secrets, developer tools, debug overlays and unrelated desktop clutter.
- Retain the complete Brightdesk application content area at a readable resolution, including its own navigation, top bar, workspace and controls; do not crop away errors or incomplete controls.
- Automated Electron captures may use `webContents.capturePage()` and therefore exclude native operating-system window chrome. Record the capture method and do not use these images to claim that native title-bar, Dock, taskbar or desktop integration has been visually checked.
- Be labelled with the product name and the tested version or commit.
- Be captured only after the visible workflow has been checked against the product's acceptance criteria.

Use `assets/screenshots/<product>-workspace.png` for verified captures. Keep approved interface references under `assets/product-experience/`. Do not replace an approved reference with a screenshot until the screenshot has passed the checks above. Do not imply that screenshots exist when the repository contains only approved design artwork.

All product icons shown in Markdown must be embedded image assets with meaningful alt text. Do not use emoji, Unicode pictographs, initials or text characters as product icon substitutes.

## Completion criteria

A visual change is not complete until:
1. The same original application icon is used in the app, launcher and documentation.
2. No emoji or text-glyph placeholders are used as application icons.
3. The view remains legible at desktop and narrow widths.
4. Navigation, focus, keyboard and empty/error states are checked.
5. The affected app's tests and shared-suite tests pass.
6. The README accurately distinguishes implemented behaviour from planned behaviour.


The **Apps** sidebar entry uses the original four-tile launcher icon from `assets/icons/apps.svg`, not the Brightdesk brand mark or a document icon. Keep the icon paired with the Apps label in both the desktop interface and Home artwork.


## Native platform icon requirements

- The Suite and each of the ten integrated product builds must point to their matching original icon identity in Electron Builder. Decks and Workspace use the `decks` and `workspace` native asset filenames while retaining their internal product IDs `slides` and `loop`.
- Prepare the native icon sets from `assets/platform-icons/brightdesk-platform-icons.zip` with `npm run release:prepare:icons` before packaging.
- Keep multi-resolution Windows ICO, macOS ICNS and Linux PNG outputs aligned to the canonical SVG source artwork. Validate file signatures and expected dimensions before invoking Electron Builder.
- Native icon configuration is not proof of a verified installed icon. Check real Windows shortcuts and taskbar, macOS Dock and Finder, and Linux desktop launcher after each platform installer has been installed.


## Native platform icon requirements

- Keep one canonical SVG for the Suite and each of the ten products; use the exact same artwork in the launcher, workspace, README and package identity.
- Run `npm run release:prepare:icons` before packaging. This copies the Suite mark and ten product SVGs into the isolated Electron Builder build-resources directory and verifies each source.
- Pass each copied SVG to Windows, macOS and Linux Electron Builder targets. Electron Builder performs the platform conversion; do not maintain a second manually edited icon set.
- Decks and Workspace use the `decks.svg` and `workspace.svg` build-resource names while retaining internal product IDs `slides` and `loop`.
- Icon configuration is not proof of a verified installed icon. Check real Windows shortcuts and taskbar, macOS Dock and Finder, and Linux desktop launcher after each platform installer has been installed.
