# Installing claude-harness-engine permanently (local directory marketplace)

Steps that worked on this machine on 2026-05-12. The plugin is loaded from the local clone of this repo, so edits under `.claude/` take effect after a session restart and no GitHub/SSH auth is needed.

## Step 1 — Create the marketplace manifest

Create `.claude-plugin/marketplace.json` at the repo root (`C:\Users\Kodam\claude-harness-engine\.claude-plugin\marketplace.json`):

```json
{
  "name": "local-harness",
  "owner": { "name": "claude-harness-engine" },
  "plugins": [
    {
      "name": "claude-harness-engine",
      "source": "./.claude",
      "description": "GAN-inspired harness for autonomous long-running application development.",
      "version": "1.0.0"
    }
  ]
}
```

The `source: "./.claude"` path is relative to the marketplace root (the directory containing `.claude-plugin/`), so it points at the plugin manifest at `.claude/.claude-plugin/plugin.json`.

## Step 2 — Register the marketplace and install the plugin

Run these from any directory:

```powershell
claude plugin marketplace add C:/Users/Kodam/claude-harness-engine
claude plugin install claude-harness-engine@local-harness
```

- `marketplace add <path>` reads the `marketplace.json` you just created and registers it under the `name` field from that file (`local-harness`). The marketplace entry is written to `~/.claude/settings.json` under `extraKnownMarketplaces`.
- `plugin install <plugin>@<marketplace>` installs the plugin and adds `"claude-harness-engine@local-harness": true` under `enabledPlugins` in the same file.

## Step 3 — Verify

```powershell
claude plugin marketplace list
claude plugin list
```

You should see `local-harness` listed as a marketplace and `claude-harness-engine` listed as an installed plugin.

Restart Claude Code (or open `/plugin` and reload) so the new plugin is picked up. After restart, commands are namespaced: `/claude-harness-engine:scaffold`, `/claude-harness-engine:brd`, `/claude-harness-engine:build`, etc.

## Notes / gotchas

- The README's Option 2 example is broken as written: `"source": "directory"` should be a nested object `{ "source": "directory", "path": "..." }`, and it points `path` at `~/claude-harness-engine/.claude` even though no `marketplace.json` existed there. The steps above fix both by adding the marketplace file at the repo root.
- An earlier attempt used an inline `settings`-source marketplace pulling from GitHub. It failed at install with `git@github.com: Permission denied (publickey)` because the plugin manager clones via SSH and there was no deploy key. The local-directory approach avoids the issue entirely.
- Plugin code loads from the local clone. Edits to skills, commands, agents, or hooks under `.claude/` take effect after a session restart.
- Forward slashes in Windows paths work fine inside JSON; backslashes would need to be escaped (`\\`).

## To uninstall later

```powershell
claude plugin uninstall claude-harness-engine
claude plugin marketplace remove local-harness
```
