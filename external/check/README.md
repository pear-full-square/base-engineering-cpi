# check

A task's list checked: its format, its log, nothing at or above its position changed against an earlier copy.

Every line of the list's format, a route it carries of the notation
(`route`), a commit line naming a line above it (`<line>'s point`,
`lib/steps.js`'s `closedBy`), each problem named by its line; the log walked with the list
(`lib/steps.js`); given an earlier copy, its lines at or above the
position the same, text for text.

## Signature

`check(exec, { flags })`: requested as `cpi/list/check
[--against=<file or revision>] [--at=<folder>]`.

## Arguments

- `flags`: `against`, the earlier copy, a file, else a revision of the
  layer's repository (`<revision>:steps.md`); `at`, the layer, the
  current folder by default.

## Returns

`Well formed: steps.md, <n> lines, its log walked with it, the position
<line> (line <position>)`, and with `against`, `; nothing at or above it
changed against <copy>`. Logged at `info`.

## Errors

- `Not well formed: steps.md, <n> problems.`, a line a problem.
- The log not walking with the list, said.
- `Changed at or above the position, ...`, a line each changed.
- The folder not a layer; the earlier copy not there.
