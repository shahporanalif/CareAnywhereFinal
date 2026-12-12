# Development rules

[AGENTS.md](../AGENTS.md) contains the permanent project rules. Read it before changing the workspace.

Run `npm run dev`, `npm run lint`, `npm test` and `npm run build` from `frontEnd/react`. Record completed work, decisions and limitations in [PROGRESS.md](PROGRESS.md).


A controlled QA build uses explicitly named test data and enables image experiments at build time. Never distribute a QA build.

```powershell
$env:VITE_CAREANYWHERE_QA='true'
$env:VITE_ENABLE_EXPERIMENTAL_SKIN='true'
npm run build
Remove-Item Env:VITE_CAREANYWHERE_QA,Env:VITE_ENABLE_EXPERIMENTAL_SKIN
```
