# Brightdesk Dictation language preferences

**Status:** first preference-selection UI and shared local preference storage implemented in this branch; no dictation model pack or microphone recognizer is installed yet.

## Language Centre

The Brightdesk Suite Language Centre keeps three separate settings:

- **Display language** changes the Brightdesk menus and controls.
- **Proofing language** controls spelling and proofing tools.
- **Dictation language** records the language the person wants to speak.

Display translations and spelling dictionaries are not speech-recognition models. They cannot be used to claim that a dictation language pack is installed.

## First-use suggestion

On first launch after installation, each product asks its protected Electron main process for the operating system's ordered preferred-language list. If no shared Brightdesk preference exists, the first valid system preference is saved once as the initial default. The store uses an atomic create-only operation, so two product processes starting together cannot overwrite a choice that has already been saved. Later, the Language Centre reads the shared preference and lets the person change it.

- If a person already selected a dictation language, that choice is retained.
- Otherwise, the first valid system preference is saved as the initial default and preselected.
- A previously saved or manually selected language is never replaced by a later operating-system language change.
- The list remains visible so the person can choose another language.
- An unavailable or invalid OS language does not cause Brightdesk to assume English.
- The user confirms the choice by selecting **Save preference**.

A computer's interface language is only a sensible default. It is not proof of the language its owner speaks.

## Shared preference storage

The main process uses \`src/dictation-preference-store.js\` to store the selected BCP 47 tag in:

\`\`\`text
<OS appData>/Brightdesk/Voice/dictation-preferences.json
\`\`\`

Electron's OS app-data directory is obtained using \`app.getPath('appData')\`. The common Brightdesk/Voice folder is independent of the individual product's user-data folder, so all ten product installations can read the same choice.

The file contains only:
- schema version;
- selected language tag.

First-launch initialisation uses an exclusive file create. If two Brightdesk products open at the same time, only one can establish the default; the other reads that saved value. A later user-selected change uses a separate atomic replace operation.

It does not contain audio, transcripts, document text, user account details, machine identifiers or usage history. The Brightdesk and Voice directories are checked as real directories (symbolic-link redirection is rejected) and use owner-only permissions on POSIX systems; the preference file is written with restricted permissions. First-launch creation publishes a fully written temporary file using an atomic no-replace hard link, while later user changes use an atomic replacement. Existing malformed or unexpected files are rejected instead of silently overwritten.

The renderer has two narrow, authorised IPC operations: read the selected language and save a selected language. It cannot choose a file path, read arbitrary app-data files or access the operating system directly.

## Current limitation: no model installation yet

The current Language Centre can detect, display and save the preferred dictation language. It currently displays that no approved offline dictation model pack is available.

It does **not** claim that dictation is active, does not download any speech model and does not pretend that the display-language pack or spelling dictionary is a speech model.

When Brightdesk-Voice has approved signed speech packs, the next integration will:
1. read the saved language preference;
2. match it only against Brightdesk-approved BCP 47 model capabilities;
3. automatically preselect an exact compatible language pack during first-run setup;
4. verify licence, platform, size, manifest signature, artifact hashes and local delivery provenance;
5. ask before downloading, show size and progress, and let the user change or skip;
6. install once into the shared Brightdesk Voice resource store and make it available to all ten products;
7. preserve an existing working pack if an update fails.

For now, upstream model language claims and unverified language/script identifiers are not eligible for automatic installation.

## Verification requirements

The new tests cover the shared preference store, cross-product path reuse, invalid tags, malformed data, protected IPC, renderer controls, saved-choice precedence and the four bundled display-language translations.

A complete exact-head test run, Windows/macOS/Linux packaged installer checks and speech-model integration are still required before customer release.
