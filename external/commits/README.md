# commits

The template's default commit lines put into a task's list after its position, each where it has none.

A commit line, `- [A <side>] Commit: <line>'s point, the layer committed
and pushed (`commit.js`)`, its side its line's, put directly after it:
after 4, 5, each `9.n`, 11, 17, and the last line on a side before a side
change, `N/A` lines passed over and never one; a line followed by a
commit line already, none. Only after the position: nothing at or above
it changed.

## Signature

`commits(exec, { flags })`: requested as `cpi/list/commits [--at=<folder>]`.

## Arguments

- `flags`: `at`, the layer, the current folder by default.

## Returns

- `Commits: <n> commit lines put in, after <line>, ...`
- Again: `No commit line to put in: each there already.`, nothing
  written.

What it put in logged at `info`.

## Errors

- The folder not a layer; its list or its log not of the format, or an
  entry the walk cannot place (naming no line at or below the position).
