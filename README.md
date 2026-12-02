# safety-guard

A Claude Code mod that refuses risky tool calls before they run and tells the model why.

**Bash commands blocked**
- `rm -rf` on `/`, `~` or `$HOME`
- `curl … | sh` / `wget … | bash` (running a downloaded script unseen)
- `git push --force` / `-f` / `+ref` (`--force-with-lease` is allowed)
- `mkfs`, `dd of=/dev/sdX` and similar disk wipes
- fork bombs, `chmod -R 777 /`
- printing or copying SSH private keys, `~/.aws/credentials`, `.netrc`, `.env` files (`.env.example` is fine)
- `curl` uploads of local files (`-T`, `-d @file`, `-F x=@file`)

**File tools blocked** (Read, Edit, Write, NotebookEdit): SSH private keys, cloud credentials, `.env` files, `*.pem`, `*.key`, `*.p12`, `*.pfx`.

Each block shows in the status line and as a toast. `/guard` lists the last 20 blocks; `/guard clear` empties the list.
If the guard itself errors, the call is refused (fail closed).

This is a guard rail against mistakes, not a sandbox: a determined command can be written to slip past pattern matching.
