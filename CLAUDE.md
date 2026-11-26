# Notes for Claude

Read the `firebase-github-pages-app` skill first.

eauto is a static React + Vite + TS site on GitHub Pages (`https://hgzech.github.io/eauto/`), with Google sign-in and an allowlist in Firestore. For now it is an empty shell behind the sign-in gate.

## Shared Firebase project: do not break Remimbers or Cards

This app lives in the `remimbers` Firebase project next to Remimbers (Hilmar's daily-use app) and Cards.

- Firestore database is **`eauto`** (europe-west3). Deploy rules with `firebase deploy --only firestore:eauto --project remimbers`. Write rules before any code that writes data.
- Access: `allowlist/{lowercased email}` in the `eauto` database. The owner entry (`role: "owner"`) is added from the Firebase console; the rules stop owners writing their own entry.
- No Cloud Functions yet. When the first one is added: `functions/` folder, `"codebase": "eauto"` in firebase.json (array form, as in `~/Projects/cards`), prefix names `ea_`, `maxInstances: 2`, deploy **only by name** (`--only functions:eauto:ea_name`), never a bare `--only functions`. Run `firebase functions:list --project remimbers` before and after; Remimbers' (`dryRunCards`, `ping`, `realtimeToken`, `transcribe`, `onNoteCreated`) and Cards' `hl_*` must still be there. Prefer Firestore triggers (in europe-west3) over HTTP.
- No Storage yet. The bucket is shared and has ONE rules file, currently deployed from `~/Projects/cards/storage.rules`. If eauto needs Storage, add an `eauto/{uid}/...` block to that file; never deploy a separate storage.rules from here.
- Always pass `--project remimbers`.

## Shell

Use Desktop Commander (the Mac) for npm, git, firebase and gh.

- Hilmar's shell sets `NODE_ENV=production`, so plain `npm install` skips dev dependencies. Use `NODE_ENV=development npm install --include=dev`, but `unset NODE_ENV` again before `vite build`.
- Node: `~/.nvm/versions/node/v22.23.2/bin` (prepend to PATH; non-interactive shells don't load nvm).
- Mac git is 2.18: no `git init -b`, no `git switch`.
- Long commands (npm install, deploys): run detached with nohup, poll the log; the bridge times out at 60 s.

## Git

Deploy key at `.git/eauto_deploy_key`, used via repo-local `core.sshCommand`. A plain `git push` works. A push to `main` ships the live site.
