(function () {
  const panel = document.getElementById("update-settings-panel");
  if (!panel || window.brightdesk.launchAppId) return;

  const { t } = window.BrightdeskI18n;
  const DESCRIPTIONS = { manual: 'bell.manualDescription', automatic: 'bell.autoDescription' };
  panel.innerHTML = `
    <b id="update-mode-heading" data-i18n="bell.updates">Updates</b>
    <div class="update-mode-options" role="radiogroup" aria-labelledby="update-mode-heading">
      <label class="update-mode-option"><input type="radio" name="update-mode" value="manual" /><span data-i18n="bell.manual">Manual</span></label>
      <label class="update-mode-option"><input type="radio" name="update-mode" value="automatic" /><span data-i18n="bell.automatic">Automatic</span></label>
    </div>
    <small id="update-mode-description"></small>
    <button class="secondary small-action" id="update-check-now" type="button" data-i18n="bell.check">Check for updates now</button>
    <div class="update-message" id="update-message" role="status" hidden></div>`;
  const modes = [...panel.querySelectorAll('input[name="update-mode"]')];
  const message = panel.querySelector("#update-message");

  function showMessage(text) {
    message.textContent = text;
    message.hidden = !text;
  }

  function showMode({ mode }) {
    modes.forEach((option) => {
      option.checked = option.value === mode;
    });
    const description = panel.querySelector("#update-mode-description");
    // Keeps its key, so that it follows a change of language.
    description.dataset.i18n = DESCRIPTIONS[mode];
    description.textContent = t(DESCRIPTIONS[mode]);
  }

  async function loadMode() {
    try {
      showMode(await window.brightdesk.getUpdateSettings());
    } catch (error) {
      showMessage(`Could not load the update setting: ${error.message}`);
    }
  }

  modes.forEach((option) =>
    option.addEventListener("change", async () => {
      try {
        showMode(
          await window.brightdesk.setUpdateSettings({ mode: option.value }),
        );
        showMessage("Saved.");
      } catch (error) {
        showMessage(`Could not save the update setting: ${error.message}`);
        await loadMode();
      }
    }),
  );
  panel.querySelector("#update-check-now").addEventListener("click", () => {
    showMessage(t("bell.checking"));
    window.dispatchEvent(new Event("brightdesk-check-updates"));
  });
  loadMode();
})();
