# Contributing to Brightdesk

Thank you for wanting to help. You do not need to write code: a clear problem report or a corrected translation is just as useful.

Brightdesk 0.1.0 is still being prepared, so there is nothing to download yet.

## Ways to help

| You want to | What to do |
| --- | --- |
| Report a problem with the Suite | [Open an issue here](https://github.com/conz20/Brightdesk-suite/issues) |
| Report a problem with one app | Open an issue in that app's repository, listed below |
| Suggest an idea | Open an issue and say what it would help you do |
| Correct a translation | Open an issue with the language, the words now, and the words you suggest |
| Change some code | Open an issue first, and wait for a reply before you start |
| Report a security problem | Read the [security policy](SECURITY.md). Never put the details in a public issue |

The Suite is the launcher. Each app has its own repository:
[Pages](https://github.com/conz20/Brightdesk-Pages/issues),
[Sheets](https://github.com/conz20/Brightdesk-Sheets/issues),
[Decks](https://github.com/conz20/Brightdesk-Decks/issues),
[Notes](https://github.com/conz20/Brightdesk-Notes/issues),
[Database](https://github.com/conz20/Brightdesk-Database/issues),
[Forms](https://github.com/conz20/Brightdesk-Forms/issues),
[Lists](https://github.com/conz20/Brightdesk-Lists/issues),
[Planner](https://github.com/conz20/Brightdesk-Planner/issues),
[To Do](https://github.com/conz20/Brightdesk-To-Do/issues) and
[Workspace](https://github.com/conz20/Brightdesk-Workspace/issues).

## Writing a good report

Please tell us:

1. What you did, step by step.
2. What you expected.
3. What happened instead.
4. Your computer: Windows, macOS or Linux, and its version.

Issues are public. Leave out passwords, personal details and private documents, and check your screenshots for them too.

## Changing code

The owner decides what is accepted, and may say no to a change even when it works. That is why we ask you to open an issue first.

### What Brightdesk will not add

- An eleventh app. The ten above are the complete set.
- Accounts, tracking, advertising or cloud storage.
- Anything that stops everyday work when there is no internet.
- Microsoft's code, icons or artwork, or anything else you do not have the right to share.

The full rules are in the [product scope](PRODUCT_SCOPE_LOCK.md) and the [offline-first contract](docs/architecture/OFFLINE_FIRST_OPTIONAL_ONLINE_CONTRACT.md).

### Set up

You need Git and Node.js 26.14.0 exactly. In your copy of this repository, run:

```sh
npm ci
```

Using npm 12? Run `npm ci --allow-git=root` instead. One Brightdesk package comes straight from GitHub, and npm 12 blocks that unless you allow it.

### Check your work

| Command | What it checks |
| --- | --- |
| `npm run check:node` | You have the right Node.js version |
| `npm run typecheck` | The TypeScript code |
| `npm run verify:licenses` | Outside packages are credited |
| `npm test` | All the automatic tests |

Add or update a test when you change how something works.

### Send it

1. Make a branch for one change only.
2. Update the [README](README.md) if you changed anything other than a guide or a test. An automatic check looks for this.
3. Open a pull request. Say what changed and why, which checks you ran, and what you did not test.

Sending a change does not give anyone access to the repository. Only the owner merges changes and publishes releases.
