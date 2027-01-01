# Code signing policy

**Today: Brightdesk installers are not signed, and no application for signing has been made.** This page says how signing will work. It is also what [SignPath Foundation](https://signpath.org/), which signs open-source programs for free, asks a project to publish before it applies.

## What may be signed

- Only Brightdesk's own installers and programs, built by GitHub Actions from the public source in the Brightdesk repositories under [github.com/conz20](https://github.com/conz20).
- Never a file built on somebody's own computer, and never another project's program as if it were Brightdesk's.
- Every signed file carries the product's name and the version of its release.

## Who does what

| Role | Who |
| --- | --- |
| Writes and reviews changes | [conz20](https://github.com/conz20) |
| Approves each signing | [conz20](https://github.com/conz20) |

Changes from anyone else are reviewed before they are merged. Each release is approved by hand before it is signed. Everyone with one of these roles uses two-step sign-in for GitHub and for the signing service.

## Privacy

See [Privacy](PRIVACY.md).

## Before this can be used

- [ ] The owner has chosen to keep Brightdesk open source. SignPath Foundation does not accept a project with a proprietary licence (see `PROJECT_MEMORY.md`).
- [ ] Version 0.1.0 has been released. SignPath Foundation accepts only projects that are already released.
- [ ] Two-step sign-in is on for the owner's GitHub account.
- [ ] SignPath Foundation has accepted Brightdesk. It looks at how well known a project is and may say no.
- [ ] This page and the download page name SignPath.io and SignPath Foundation as the signer.
- [ ] A signed installer has opened with no warning on a real Windows computer. Microsoft says a new download can still show one until enough people have installed it.

SignPath Foundation's certificate is for Windows. A Mac download that opens normally needs Apple's own paid membership, which has not been bought.
