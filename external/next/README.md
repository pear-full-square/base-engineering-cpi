# next

The next line, reading only: a layer's next line not yet logged; on CPI's main, each task's, else the backlog's first.

On a layer, its list and its log walked together (`lib/steps.js`), its
answer where the list stands, the position's state; on main, each task
in progress its layer read from `origin/task/<label>`, as fetched.
Nothing written, nothing run: the task leader runs the line.

## Signature

`next(exec, { flags })`: requested as `cpi/next [--at=<folder>]`.

## Arguments

- `flags`: `at`, the folder read, a layer's root or CPI's main; the
  current folder by default.

## Returns

What it found, said:

- `Next: <line> [<directive> <side>]: <what>; its action <action>.`
- `Awaiting: <line>, done, its sign-off awaited (the reviewer).`
- A failure the position's, no evaluation after it: `Evaluate the
  failure of <line> (<note>): its evaluation to add, cpi/list/route
  --evaluate; then resume, route or halt, ...`; no line to run.
- An evaluation's `halt` the position's, no new evaluation after
  it: `Halted at <line>: nothing to run; the halt lifted by a new
  evaluation added after it, cpi/list/route --evaluate, ...`.
- An evaluation the position's (failed or halted) naming no line above
  it: `Nothing to evaluate: <line> names no line above it; ...`; no line
  to run.
- An evaluation next: its line said, then `Its entry done with its
  outcome, resume, route, halt; ...`.
- `The list's end: <line>, the last line logged.`
- On main: `In progress: <n> tasks.`, then a line a task, `<label>:
  origin/task/<label> as fetched, <short hash> of <date>:` and its next
  line said, or `not read, <why>`; none in progress,
  `Nothing in progress; the backlog's first: <label>: <text>`, or `the
  backlog empty`.

`<line>` as the log names it, its label with its pointer (`evaluate
push`, `commit`). Attached: on a layer `next` (`line`), the line, `{
position, step, directive, side, label, what, action, awaiting, last
}`, `step` the log's step for it, or `{ evaluate, command, last }`, `{ halted, command, last
}`, `{ unnamed, last }`; on main `tasks` (`tasks`), a task each, `{
label, ref, commit, date, said, next }` or `{ label, problem }`; or
`backlog` (`line`). What it said logged at `info`.

## Errors

- The folder neither a layer (`steps.md`) nor main (`wip/README.md`).
- A list or a log not of the format, or an entry the walk cannot place
  (naming no line at or below the position): the walk judges nothing
  else.
