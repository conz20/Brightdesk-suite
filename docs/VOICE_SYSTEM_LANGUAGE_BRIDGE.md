# Suite system-language preference bridge

**Status:** implemented in the Suite Electron main/preload layers; speech model installation and first-run UI remain outstanding.

## Shared language detection

The Suite vendors the reviewed Brightdesk Common-Libs system-language helper at:

- \`src/vendor/brightdesk-common-libs/system-language-preferences.mjs\`
- \`src/vendor/brightdesk-common-libs/UPSTREAM.json\`

The provenance record pins the exact upstream commit and Git blob SHA. The checked-in file is packaged with the app; no network request or package-registry dependency is involved.

## Main-process API

The Electron main process handles \`voice:system-language-preferences\`. It rejects requests from any renderer that is not an authorised Brightdesk product window, dynamically imports the local helper and injects Electron's app object.

The preload exposes one read-only method to the product renderer:

~~~js
const detected = await window.brightdesk.getSystemLanguagePreferences();
~~~

The result contains a source label and an ordered, de-duplicated list of BCP 47 language preferences. The helper uses Electron 45.2.1's native app.getPreferredSystemLanguages() API on Windows, macOS and Linux, with an environment fallback for non-Electron test/CLI hosts.

## First-run use

A future dictation setup surface should pass the returned preferences to the shared language matcher with **only Brightdesk-approved local speech-model capabilities**. It should present the detected language and selected model to the user. A different region or unspecified script must require confirmation; an explicit script mismatch must not be selected. If no supported pack matches, show that no pack is available and let the person select another language later.

The existing UI translation packs and spell-check dictionaries are not speech-recognition model packs and must not be used as the dictation capability list.

## Privacy

- The IPC handler is read-only and restricted to authorised app windows.
- It reads only the OS preferred-language list.
- It does not write settings, access user files, record audio, or send language preferences over the network.
- The renderer receives the preferences only when it calls the exposed method.
- The detected system language is a suggestion, not proof of the language the person speaks.
