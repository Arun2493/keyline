# Security

## Found a weak spot?

Please tell us before you tell others. The address stands on the page "Help and contact" of the website. Say what you did and what happened. Please do not open a public issue for it.

## What protects Keyline

| Part | Protection |
|---|---|
| Readers | No accounts, no passwords, no payments and no tracking. What somebody reads and saves stays on the phone. So there is nothing about readers to steal |
| The website | Only files, no server program and no database. A strict page policy (CSP) lets only the app's own script run |
| News from outside | Headlines and texts are always shown as text, never run as code. Only links to public web pages are opened (`src/lib/address.ts`) |
| The edition on its way to a phone | Everything is checked before the app keeps it (`src/lib/guard.ts`). A broken story is left out |
| Reading the feeds | Only over https, never into a private network, with a limit on size and time (`newsroom/src/net.ts`) |
| The newsroom on GitHub | No rights by default. Every building block has a fixed version or checksum. Keys are GitHub secrets and only one step sees them |
| The writer | A small AI model on the newsroom's own machine. It runs as a user of its own, who sees no keys and has no way out to the internet (`newsroom/pen.sh`). It can only change the words of a story, and every text has to pass checks (`newsroom/src/pen.ts`) |
| The phone app | Asks for internet, rough location (only when the reader wants it) and notifications. No open connections, and no links that let another app start it |

## What the owner of the project has to do

Whoever gets into the GitHub account can change the news. So:

1. Sign in to GitHub with a passkey or two-factor sign-in.
2. In Settings, Advanced Security: switch on Dependabot alerts and private vulnerability reporting. The two guards against leaked keys, secret scanning and push protection, are on already.
3. In Settings, Rules, Rulesets: protect `main` against force pushes and deletion.
4. Put keys only into Settings, Secrets and variables, Actions. Never into a file, an issue or a chat. Set a monthly spending limit where the key comes from.
