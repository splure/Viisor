# Neonshell IDE Agents Instructions

Neonshell IDE is made from VS Code. `README.md` lists what differs and how to build it; the rest of the code and the guidance linked below are VS Code's.

For detailed project overview, architecture, coding guidelines, and validation steps, see the [Copilot Instructions](.github/copilot-instructions.md).

Prefer `CancellationToken`/`CancellationTokenSource` internally and adapt `AbortSignal` only at native or third-party API boundaries; see the [cancellation guidance](.github/copilot-instructions.md#cancellation).
