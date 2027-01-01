# Installing Brightdesk Office Suite

## Do I need Node.js?

**No. You do not need to download or install Node.js to use Brightdesk.**

The Brightdesk desktop installer includes the Electron application runtime it needs. Install Brightdesk using the installer for your computer, then open Brightdesk normally.

Node.js 26.15.1 is used by the Brightdesk development team and automated build systems to prepare and test the installers. It is not a separate customer installation requirement.

## Choose the installer for your computer

Use only the installer built for your operating system:

- **Windows:** Brightdesk Windows installer (.exe)
- **Mac:** Brightdesk macOS installer (.dmg or .pkg)
- **Linux:** Brightdesk AppImage or Debian package (.deb)

Each app has its own installer on its own release page. The Suite is an optional launcher with a separate installer. In the Suite, **Install** opens the right page for you.

Download only from the official pages under `github.com/conz20`. Open the installer and follow the steps shown by your operating system.

## No warnings to get past

The Windows and Mac installers are offered to customers once they are signed and one has opened with no warning on a real computer. Until then the download page says "Coming soon" for them.

If your computer warns you about a Brightdesk file, do not install it. It may not be ours. Delete it and download it again from the official page. Never turn off your computer's security protection to install Brightdesk.

## Terms and Conditions

The Brightdesk Terms and Conditions must be accepted before the product workspace can be used.

- **Windows:** the NSIS installer (.exe) presents the agreement before installation continues.
- **macOS:** the DMG and PKG present the agreement before installation continues. For a first-time Mac installation, use the DMG or PKG rather than the ZIP archive.
- **Linux:** AppImage has no separate installer agreement page. The packaged application therefore displays the same blocking agreement on first launch, before the workspace opens.

Choose **Accept** or **Agree** to continue. Choose **Decline** or **Disagree** to cancel. Declining, or closing the blocking first-launch agreement without accepting, prevents the product workspace from opening. The application records acceptance against the current Terms text; changed terms require a fresh acceptance.

The agreement step is designed to produce the same consent outcome on all three operating systems, but its presentation differs where the operating system's package format requires it.

## Remove Brightdesk

- **Windows:** open **Settings**, choose **Apps**, then **Installed apps**, find the Brightdesk program and choose **Uninstall**.
- **Mac:** open **Applications** and drag the Brightdesk program to the Bin.
- **Linux:** remove it in your software program, or delete the `.AppImage` file.

The documents you saved yourself stay on your computer.

## Important

- Do not install Node.js just to run Brightdesk.
- Do not open Brightdesk by running a command in Terminal or Command Prompt.
- Install Brightdesk as a normal desktop application.
- Only use release files that have passed the Brightdesk release verification checks.

If an installer for your operating system is not listed on the official release page yet, that installer has not been published.

If you were invited to try Brightdesk before its release, follow the [steps for testers](TESTING_BRIGHTDESK.md).
