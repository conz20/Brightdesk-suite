(function () {
  const panel = document.getElementById("update-settings-panel");
  if (!panel || window.brightdesk.launchAppId) return;

  const DESCRIPTIONS = {
    manual:
      "Brightdesk tells you about new versions when it opens. You choose when to update.",
    automatic:
      "The Suite downloads its own updates and installs them when you close it. For your apps, it tells you and you choose Update.",
  };
  panel.innerHTML = `
    <b id="update-mode-heading">Updates</b>
    <div class="update-mode-options" role="radiogroup" aria-labelledby="update-mode-heading">
      <label class="update-mode-option"><input type="radio" name="update-mode" value="manual" /><span>Manual</span></label>
      <label class="update-mode-option"><input type="radio" name="update-mode" value="automatic" /><span>Automatic</span></label>
    </div>
    <small id="update-mode-description"></small>
    <button class="secondary small-action" id="update-check-now" type="button">Check for updates now</button>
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
    panel.querySelector("#update-mode-description").textContent =
      DESCRIPTIONS[mode];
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
    showMessage("Checking for updates…");
    window.dispatchEvent(new Event("brightdesk-check-updates"));
  });
  loadMode();
})();
