# lib/

What the handlers share: the list and the log, the backlog and `wip/`, CPI and the scripts' library.

## Parts

- **steps.js**: reads a task's list and log, checks their format (`with` on any entry, no `signedOff` written, an old one read and ignored) and walks them, every entry placed but the researcher's run, down first, then the nearest above.
- **The report**: `steps.js` gives the cases it detects in the list and the log, the one function `cpi/task/check` and the commit share.
- **Known issue**: the step logic of `steps.js` is documented in CPI's `docs/execution/`, a link upward.
- **list.js**: makes a route's lines for the task leader to add after the position.
- **layer.js**: reads a task's layer, and files at a revision such as a task's branch.
- **next.js**: says a task's next line, and each task in progress with its next line.
- **measure.js**: measures a task's steps from its logs.
- **backlog.js**: reads the backlog and `wip/` through one validator.
- **wip.js**: edits the backlog and `wip/`: a line added, a task taken, a line pulled in, a task closed.
- **orgs.js**: reads the organisations by role from CPI's `orgs.json`.
- **cpi.js**: finds CPI, its `sources/` and its repository from the working directory.
- **run.js**: runs commands, and commits and pushes what an action wrote.
- **info.js**: tells info from code in a repository's change against its base.
- **The code allowed**: an additional repository's code passes only for the own third-party repositories and the builder package; CPI, never an additional repository, has none.
- **repos.js**: syncs, pushes and resets local's own copies of the repositories.
- **modules.js**: compares two folders as they are.
- **packages.js**: reads a root's packages from its folders.
- **prerelease.js**: pre-releases a package of the task over the workspace.
- **signoff.js**: writes and pushes a package's sign-off.
- **third-party.js**: reads CPI's third-party list and installs the root's third-party code.
- **workspace.js**: reads a layer's workspace: its bases, its packages and its additional repositories.
