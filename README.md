# base-engineering-cpi

CPI's functionality, a function each entry of the package `base-engineering-cpi`.

Its package, `haiccing/base-engineering-cpi`, invokes CPI's
functionality through its entries, each a handler exported here by
`index.js`, `ENTRIES` naming them: `cpi/next`, the next line of a task's
list, reading only; `cpi/list/commits`, `cpi/list/route` and
`cpi/list/check`, the list's maintenance, the task leader's calls;
`cpi/measure`, a task's steps measured, reading only, the digest's;
`cpi/wip/take`, `cpi/wip/pull` and `cpi/wip/close`, a task's lines
in CPI's `wip/`, the task leader's calls on `main`.

## Links

- [external](external/)
- [lib](lib/)
- [test](test/)

## List and log

- **The list, the plan of execution just in time**: a task's
  `steps.md`, a line a step, the lines beginning `- ` before the page's
  first `## `: `- [<directive> <side>] <title>: <what> (<action>)`,
  numbered only where the number means something, `- <n>. [...]` (the
  template's steps) or `- 9.<n>. [...]` (the plan's items); commits and
  routes lines like any other.
- **A line's identity**: its position among the list's lines, counted
  from 1; its number where it has one.
- **The list the task leader's**: its management, its logic and its
  validity (nothing at or above the position changed, an entry where it
  belongs); no tool judges it: `cpi/list/` puts lines in after the
  position, the walk places, `cpi/list/check` checks the format only.
- **The log**: `steps.jsonl`, append only, a JSON line an entry, `{
  time, event, step, by, note }`; an unnumbered line's entry naming it
  by its position, `line` (a number), in place of `step`; a numbered
  line's may carry `line` too, its own; a failure's evaluation's `done`
  its `outcome`, `resume`, `route` or `halt`; the
  headline's fields and entries ("The headline log"). Today's format,
  every line numbered and every entry a `step`, read as it is.
- **The format checked**, at `append` and at each read (the list and
  the log files the task leader may edit by hand): each line of the
  list's format, each entry of the log's shape ("The headline log"); one
  not, a failure, named by its line.
- **The walk places, it does not judge**: each entry placed at the first
  line naming it from the position down (a route repeats numbers;
  execution goes only down the list); one naming no line at or below the
  position not placed, thrown, `entry <k> (<event> <line>): names no
  line at or below the position, <line>; not placed`, its one throw. A
  checkpoint and the researcher's run place nothing. The position: the
  line last placed; its state its own: open, a sign-off step (5, 11, a
  `9.n`) whose ending entry is a `done`, its `signed-off` awaited;
  failed, a `failed`; halted, an evaluation's `halt`. The next line: the
  open one, else the list's line after the position. Commits and routes
  lines like any other: a failure's route is lines put in after its
  evaluation, walked as any other.
- **Its limit, the task leader's to manage**: placed from the position
  down, the position included, a line repeated directly below the
  position, nothing between, is not reached: each entry naming it lands
  on the position. So a `9.n` is done again in place, never routed to
  its own copy while open; a failure's route is put in after its
  evaluation (`cpi/list/route --evaluate` first), the evaluation the line
  between.
- **A failure evaluated**, an exception path: on a `failed`, its
  evaluation a line put in directly after it, `- [C <side>] Evaluate
  failure: <line>'s failure; resume, route or halt (the task leader
  with the collaborator)`, its side the failed line's; its `done` with
  its outcome: `resume`, on to the next line; `route`, first the
  route's lines put in after it, then its `done` logged; `halt`, stopped,
  the layer and `wip/` kept.

## The headline log

What a digest would otherwise reconstruct from the transcript, said in
the log; each entry's shape checked (`checkEvent`), its place and who
wrote it not judged: `with`, `checkpoint` and the researcher's run
optional, a missing one the digester's to note:

- **Who signed off**: `signed-off`, its `by`; `with: "collaborator"` a
  sign-off settled with the collaborator (on a `signed-off` only, never
  a `done`).
- **A `C` line's checkpoint**, an entry of its own: event `checkpoint`,
  its `outcome` `approved` or `decided` (by the task leader, its writer,
  not judged); placing nothing. Each outcome set its own: `resume`,
  `route`, `halt` a `done`'s, a failure's evaluation's; `approved`,
  `decided` a checkpoint's.
- **A commit with or without a sign-off**: `signedOff`, `true` or
  `false`, on a `done` only, a commit line's; its value from the walk,
  `true` only if the line the commit line closes (its text, `<line>'s
  point`, the nearest such line above it) ended on its `signed-off`
  (`closing`, for the commit line next), written by its writer, not
  checked on read; a commit line naming no line above it not well formed
  (`cpi/list/check`).
- **The researcher's run**: `researcher` an actor, its run an entry
  placing nothing.

## The next line

`cpi/next [--at=<folder>]`, reading only, the folder the current one by
default:

- **A task's layer** (`steps.md` there): the next line not yet logged,
  its action said, the task leader running it; a sign-off step done,
  its sign-off awaited; a failure the position's, no evaluation after it
  yet: `evaluate the failure of <line>`, its command
  (`cpi/list/route --evaluate`), not the next line; an evaluation's
  `halt` the position's: halted at the line failed, nothing to run, until a
  new evaluation is put in after it (`cpi/list/route --evaluate`
  again), the halt lifted, its outcome logged as any; the list's end
  said. Its side the line's; a skip a line like any other.
- **CPI's main** (`wip/README.md` there): each task in progress, a
  top-level line of `wip/` (the lines pulled in beneath it aside), its
  next line from its layer's list and log on `origin/task/<label>`, as
  fetched, that ref's commit named (its short hash and date); one that
  cannot be read said; none in progress, the
  backlog's first line.

## The list's maintenance

Lines put in after the position only, nothing at or above it changed;
`--at=<folder>` the layer, the current folder by default.

- **`cpi/list/commits`**, at 4: the template's default commit lines,
  `- [A <side>] Commit: <line>'s point, the layer committed and pushed
  (`commit.js`)`, each directly after its line where it has none: after
  4, 5, each `9.n`, 11, 17 (the log's last line, whatever 18), and the
  last line on a side before a side change (`N/A` lines passed over,
  never one); its side that line's. Again,
  none.
- **`cpi/list/route --evaluate`**, on a failure or a halt: the
  evaluation line of the position's line (past an evaluation, the line
  failed) put in directly after it; no position, refused. Again, none.
- **`cpi/list/route`**, on a review without a sign-off or a failure: a
  route's lines put directly after the position, or after a failure's
  evaluation not yet logged, wherever the list stands (the task
  leader's). The route its line
  carries, the last clause of its `what`, `; route: <item>, ...`; or one
  given, `--route=<item>,...`; or the lines given, as arguments. An item
  a line's number (that line again, as the list has it last), `commit`
  (a commit line after the line before it), or `9.n` (the plan's item's
  line, a reset's: `plan.md`'s last item, or `--item=<n>`, its title
  `plan.md`'s or `--title=`; its directive, side and action the last
  `9.n` line's; its what `plan.md's item <n>; route: 9.<n>`, its own
  number its route; a commit directly after an evaluation closing the line
  failed). After an evaluation the route the failed line carries. The
  defaults: 5 `route: 4, commit, 5`; a `9.n` its own number; 11 `route:
  commit, 9.n, 10, 11`. Where a route goes so its lines are reached:
  "The walk places, it does not judge". Again, the lines there already,
  none put in, warned.
- **`cpi/list/check`**: the format only: every line of the list's
  format, a route of the notation, a commit line naming a line above it
  (`<line>'s point`); each log entry of its shape. Nothing judged: the
  log not walked.

## The steps measured

`cpi/measure [--at=<folder>]`, reading only, on a task's layer while it
is there: the digester's at 16 (CPI's `docs/execution/digest.md`, "What
persists"), the question where a task's time and failures go, per step,
read beside the autonomy measure.

- **Its time**: from the step log's times, each entry's time since the
  entry before it, the step's it names; summed over its entries and
  over its lines (a step again after a route); the log's first entry
  none. A checkpoint's or the researcher's run's time its step's.
- **Its tool runs**: from the tool log, `log.jsonl` (CPI's
  `scripts/action.js`, `{ time, task_step, level, event, line }`, a
  step's `ms`), a run its one `<protocol>.<action>.answered` entry,
  written whatever the level kept: its outcome (`ok`, `not ok`,
  `refused`, its exit code) and its `ms`, the run's own time, from
  `action.js`'s start to its answer (an answered entry without it, a log
  written before, its run's `ms` 0); the other entries not read, a run
  cut short, no answered entry, none; counted on its `task_step`.
- **Only `action.js` writes the tool log**: a step run by another script
  (`commit.js`, `test.js`, ...) has no runs there, its time its span
  only; no `log.jsonl`, no runs, said.
- **Its failures**: its `failed` entries; its runs not ok, `not ok` or
  `refused`.
- **With no step**: a run with `task_step` null no step's, counted
  apart (`between`): `cpi/next`'s, the dispatcher's, run between steps,
  and `action.js`'s own refusals before a step was taken (its usage,
  `--step` missing or not a step; no such bundle, or not a bundle, only
  without a valid `--step`, else its step's).
- **Per step**, an entry for each step logged or carrying a run, in the
  list's order (a step the list does not have last, said), its number
  or `line <position>`: `{ step, title,
  directive, timeMs, runs, runsMs, failed, runsNotOk }`, the `measure`
  type's `byStep` fields (`digests`, `types/measure.avsc`) beside the
  title and directive.

## Pulling in

A task's lines in CPI's `wip/`, moved from and out of a CPI checkout's
`backlog/README.md` and `wip/README.md` (`lib/wip.js`); the files edited
only, `--at=<CPI checkout>` (the current folder by default), the task
leader committing on `main`. A refusal writes nothing; each again,
nothing written, warned. Where lines left, a blank line on both sides
kept once.

- **What a task pulls in**: its backlog line's closing clause, ``pulls
  in: `<label>`, `<label>`, ...``, the last clause of its text (after a
  `;`, or its text whole), each a backlog line's label; `pulls in:`
  anywhere else in the line, in any case, refused. A pulled-in line's
  own clause not followed: only the task's.
- **A label once**: a label in the backlog twice refused, naming its
  lines.
- **`wip/`'s lines**: a task's line, ``- `<label>`: ...``, the lines it
  pulls in beneath it, indented two spaces, each as it was in the
  backlog; a task and the lines beneath it its block.
- **`cpi/wip/take <label>`** (step 1): the task's line and each it
  pulls in moved from the backlog to the end of `wip/`, the pulled-in
  beneath it in the clause's order; a label, the task's or one it pulls
  in, not in the backlog refused; the task in `wip/` already, nothing.
- **`cpi/wip/pull <label> <item>`**: a backlog line pulled into a task
  in progress, moved beneath it after the lines there; the task's line
  unchanged.
- **`cpi/wip/close <label>`** (step 17): the task's block removed from
  `wip/`, its line and every line beneath it; a line beneath a task
  refused, closed with its task; not in `wip/`, nothing.

## Where it reads

A layer's `steps.md`, `steps.jsonl`, `plan.md`, `log.jsonl`; main's
`wip/README.md`, `backlog/README.md`, and its tasks' layers through `git
show origin/task/<label>:<file>`, no fetch of its own. What it writes: a
layer's `steps.md` (`cpi/list/`); a CPI checkout's `backlog/README.md`
and `wip/README.md` (`cpi/wip/`), never a commit.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): on stand-in layers and
  a stand-in main made by the tests (`test/stand-in.js`); each test by its
  name in [test/](test/).
