(function () {
  const byId = (id) => document.getElementById(id);
  const modes = () => [
    ...document.querySelectorAll('input[name="update-mode"]'),
  ];

  function showMessage(text) {
    const status = byId("update-message");
    if (status) {
      status.hidden = false;
      status.textContent = text;
    }
  }

  function renderSections() {
    const panel = byId("update-settings-panel");
    if (!panel || panel.dataset.sectionsReady === "true") return;
    panel.dataset.sectionsReady = "true";
    panel.innerHTML = `
      <section class="update-settings-section" aria-labelledby="suite-update-heading">
        <div class="update-settings-header">
          <div>
            <h3 id="suite-update-heading">Updates</h3>
            <p>Choose how Brightdesk looks for new versions.</p>
          </div>
          <button class="secondary small-action" id="close-update-settings" type="button">Close</button>
        </div>
        <div class="update-mode-options" role="radiogroup" aria-labelledby="suite-update-heading">
          <label class="update-mode-option"><input type="radio" name="update-mode" value="manual" /><span><b>Manual</b><small>Nothing is checked until you press the button. You choose when to download and install.</small></span></label>
          <label class="update-mode-option"><input type="radio" name="update-mode" value="automatic" /><span><b>Automatic</b><small>The Suite checks for and downloads its own updates, and installs them when you close it. It also tells you when an installed app has a new version.</small></span></label>
        </div>
        <div class="update-settings-actions">
          <button class="primary small-action" id="update-manual-check" type="button">Check now</button>
          <button class="secondary small-action" id="update-manual-download" type="button">Download Suite update</button>
          <button class="secondary small-action" id="update-manual-install" type="button">Install Suite update</button>
        </div>
      </section>
      <section class="update-settings-section" aria-labelledby="separate-apps-update-heading">
        <h3 id="separate-apps-update-heading">Your apps</h3>
        <p>Each app is a separate program and is updated on its own. In both modes, open the three dots menu on an installed app and choose Update.</p>
      </section>`;
    byId("close-update-settings").addEventListener("click", () => {
      panel.hidden = true;
    });
    modes().forEach((option) =>
      option.addEventListener("change", saveSettings),
    );
    registerManualAction("update-manual-check", async () => {
      window.dispatchEvent(new Event("brightdesk-check-products"));
      return window.brightdesk.checkForUpdates();
    });
    registerManualAction("update-manual-download", () =>
      window.brightdesk.downloadUpdate(),
    );
    registerManualAction("update-manual-install", () =>
      window.brightdesk.installUpdate(),
    );
  }

  function syncSettings(settings) {
    modes().forEach((option) => {
      option.checked = option.value === settings.mode;
    });
  }

  async function loadSettings() {
    try {
      syncSettings(await window.brightdesk.getUpdateSettings());
    } catch (error) {
      showMessage(`Could not load update settings: ${error.message}`);
    }
  }

  async function saveSettings(event) {
    try {
      const saved = await window.brightdesk.setUpdateSettings({
        mode: event.target.value,
      });
      syncSettings(saved);
      showMessage(
        saved.mode === "automatic"
          ? "Automatic updates are on."
          : "Manual updates are on. Brightdesk checks only when you ask.",
      );
      if (saved.mode === "automatic")
        window.dispatchEvent(new Event("brightdesk-check-products"));
    } catch (error) {
      showMessage(`Could not save update settings: ${error.message}`);
      await loadSettings();
    }
  }

  function registerManualAction(id, action) {
    byId(id).addEventListener("click", async () => {
      showMessage("Working…");
      try {
        const result = await action();
        showMessage(
          result?.message ||
            (result?.ok === false
              ? "There is no Suite update to use yet."
              : "Done."),
        );
      } catch (error) {
        showMessage(
          error.message || "That update action could not be completed.",
        );
      }
    });
  }

  byId("update-settings-button")?.addEventListener("click", async () => {
    renderSections();
    const panel = byId("update-settings-panel");
    panel.hidden = !panel.hidden;
    if (panel.hidden) return;
    await loadSettings();
    panel.scrollIntoView?.({ block: "nearest" });
  });

  window.brightdesk.onUpdateState?.((state) => {
    if (!state) return;
    const manage =
      state.status === "available" || state.status === "downloaded"
        ? " Manage it in Update settings."
        : "";
    showMessage((state.message || "Update status is available.") + manage);
  });
})();
