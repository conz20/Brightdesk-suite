# Installing Brightdesk Office Suite

## Do I need Node.js?

**No. You do not need to download or install Node.js to use Brightdesk.**

The Brightdesk desktop installer includes the Electron application runtime it needs. Install Brightdesk using the installer for your computer, then open Brightdesk normally.

Node.js 26.14.0 is used by the Brightdesk development team and automated build systems to prepare and test the installers. It is not a separate customer installation requirement.

## Choose the installer for your computer

Use only the installer built for your operating system:

- **Windows:** Brightdesk Windows installer (.exe)
- **Mac:** Brightdesk macOS installer (.dmg or .pkg)
- **Linux:** Brightdesk AppImage or Debian package (.deb)

Each app has its own installer on its own release page. The Suite is an optional launcher with a separate installer. In the Suite, **Install** opens the right page for you.

Download only from the official pages under `github.com/conz20`. Open the installer and follow the steps shown by your operating system.

## If your computer shows a warning

Brightdesk installers are not signed with a paid developer certificate yet, so Windows and macOS cannot confirm who made them and may show a warning. The warning does not mean a problem was found, and it does not mean the file was checked. Continue only if you downloaded the file yourself from the official page. If you are unsure, do not install it.

- **Windows:** if a blue "Windows protected your PC" window appears, choose **More info**, check the file name, then choose **Run anyway**.
- **Mac:** try to open the installer once and close the warning. Then open **System Settings**, choose **Privacy & Security**, scroll to **Security** and choose **Open Anyway**. Apple shows this button for about an hour after you try to open the file. See [Apple's instructions](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unidentified-developer-mh40616/mac).
- **A work or school computer** may not allow this. Ask the person who manages it.

Never turn off your computer's security protection to install Brightdesk.

## Terms and Conditions

The Brightdesk Terms and Conditions must be accepted before the product workspace can be used.

- **Windows:** the NSIS installer (.exe) presents the agreement before installation continues.
- **macOS:** the DMG and PKG present the agreement before installation continues. For a first-time Mac installation, use the DMG or PKG rather than the ZIP archive.
- **Linux:** AppImage has no separate installer agreement page. The packaged application therefore displays the same blocking agreement on first launch, before the workspace opens.

Choose **Accept** or **Agree** to continue. Choose **Decline** or **Disagree** to cancel. Declining, or closing the blocking first-launch agreement without accepting, prevents the product workspace from opening. The application records acceptance against the current Terms text; changed terms require a fresh acceptance.

The agreement step is designed to produce the same consent outcome on all three operating systems, but its presentation differs where the operating system's package format requires it.
## Important

- Do not install Node.js just to run Brightdesk.
- Do not open Brightdesk by running a command in Terminal or Command Prompt.
- Install Brightdesk as a normal desktop application.
- Only use release files that have passed the Brightdesk release verification checks.

If an installer for your operating system is not listed on the official release page yet, that installer has not been published.

If you were invited to try Brightdesk before its release, follow the [steps for testers](TESTING_BRIGHTDESK.md).
