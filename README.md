# base-engineering-cpi

CPI's functionality, a function each entry of the package `base-engineering-cpi`.

Its package, `haiccing/base-engineering-cpi`, invokes CPI's
functionality through its entries, each a handler exported here by
`index.js`, `ENTRIES` naming them: `cpi/next`, the next line of a task's
list, reading only; `cpi/list/route` and `cpi/list/check`, the list's
maintenance, reading only, the task leader's calls;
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
  first `## `: `- [<n>. ][<directive> <side>] <label>[ <pointer>]:
  <what> (<action>)`; commits and routes lines like any other.
- **A line named by its label**: a word, `[a-z0-9][a-z0-9-]*`, the
  template's content, none in the code; where it needs one, a pointer,
  another line's label (`evaluate push`); not unique, none checked.
- **A number orders and groups, never identifies**: `<n>` or `<n>.<m>`,
  on any line or none (the plan's items `9.<n>`, grouped under 9); no
  tool names a line by it.
- **The words read for meaning**: the labels `commit` (a commit line)
  and `evaluate` (a failure's evaluation), and the action's `the
  reviewer` (a line ending on its sign-off); nothing else of a line.
- **A line named by its label alone**: everywhere, the log, the walk,
  what is said and measured; none by its position, a commit line's
  `commit` as any other's.
- **The list the task leader's**: its management, its logic and its
  validity (nothing at or above the position changed, an entry where it
  belongs); no tool judges it nor writes it: `cpi/list/route` prints
  lines for the task leader to add after the position, the walk places,
  `cpi/list/check` checks the format only.
- **The log**: `steps.jsonl`, append only, a JSON line an entry, `{
  time, event, step, by, note }`; `step` the line's label with its
  pointer where it has one (`evaluate push`; its form `STEP`, exported
  for the scripts that take a step), on every entry, a commit
  line's `commit`; a failure's evaluation's `done` its `outcome`, `resume`, `route` or `halt`; the
  headline's fields and entries ("The headline log").
- **The format checked**, at `append` and at each read (the list and
  the log files the task leader may edit by hand): each line of the
  list's format, each entry of the log's shape ("The headline log"); one
  not, a failure, named by its line.
- **The walk places, it does not judge**: each entry placed at the first
  line naming it from the position down (labels repeat; execution goes
  only down the list), from the line below it when the position is
  halted (a halt ends its line until a new evaluation is added after
  it); one naming no line at or below the position not placed, thrown,
  `entry <k> (<event> <line>): names no line at or below the position,
  <line>; not placed`, its one throw. A checkpoint and the researcher's
  run place nothing. The position: the line last placed; its state its
  own: open, a sign-off line (its action naming `the reviewer`) whose
  ending entry is a `done`, its `signed-off` awaited;
  failed, a `failed`; halted, an evaluation's `halt`. The next line: the
  open one, else the list's line after the position. Commits and routes
  lines like any other: a failure's route is lines added after its
  evaluation, walked as any other.
- **Its limit, the task leader's to manage**: placed from the position
  down, the position included, a line repeated directly below the
  position, nothing between, is not reached: each entry naming it lands
  on the position. So a plan's item is done again in place, never
  routed to its own copy while open; a failure's route is added after
  its evaluation (`cpi/list/route --evaluate` first), the evaluation the
  line between.
- **A failure evaluated**, an exception path: on a `failed`, its
  evaluation a line added directly after it, `- [C <side>] evaluate
  <label>: <label>'s failure; resume, route or halt (the task leader
  with the collaborator)`, its pointer the failed line's label, the line
  it names the nearest above it with that label (a second evaluation of
  the same line the same again), its side the failed line's; its entry's
  `step` `evaluate <label>`, placed on its own; its `done` with its
  outcome: `resume`, on to the next line; `route`, first the route's
  lines added after it, then its `done` logged; `halt`, stopped, the
  layer and `wip/` kept.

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
  `false`, on a `done` only, a commit line's; a commit line closes each
  line before it, back to the commit line above (or the list's start);
  its value from the walk, `true` only if at least one closed line signs
  off and each that does ended on its `signed-off` (`closing`, for the
  commit line next, with the lines closed and the last one's ending
  entry), written by its writer, not checked on read.
- **The researcher's run**: `researcher` an actor, its run an entry
  placing nothing.

## The next line

`cpi/next [--at=<folder>]`, reading only, the folder the current one by
default:

- **A task's layer** (`steps.md` there): the next line not yet logged,
  said by its label with its pointer,
  its action said, the task leader running it; a sign-off line done,
  its sign-off awaited; a failure the position's, no evaluation after it
  yet: `evaluate the failure of <line>`, its command
  (`cpi/list/route --evaluate`, printing it) and its evaluation to add,
  not the next line; an evaluation's `halt` the position's: halted at
  the line failed, nothing to run, until a new evaluation is added after
  it, the halt lifted, its outcome logged as any; an evaluation the
  position's naming no line above it, that said, nothing to run; the
  list's end said.
  Its side the line's; a skip a line like any other.
- **CPI's main** (`wip/README.md` there): each task in progress, a
  top-level line of `wip/` (the lines pulled in beneath it aside), its
  next line from its layer's list and log on `origin/task/<label>`, as
  fetched, that ref's commit named (its short hash and date); one that
  cannot be read said; none in progress, the
  backlog's first line.

## The list's maintenance

Reading only: lines printed for the task leader to add after the
position, nothing at or above it changed, nothing written; the commit
lines the template's, the task leader adding or removing them;
`--at=<folder>` the layer, the current folder by default.

- **`cpi/list/route --evaluate`**, on a failure or a halt: the
  evaluation line of the position's line (past an evaluation, the line
  it names), to add directly after it; no position, refused. Again,
  said.
- **`cpi/list/route`**, on a review without a sign-off or a failure: a
  route's lines, to add directly after the position, or after a
  failure's evaluation not yet logged, wherever the list stands (the
  task leader's). The route its line carries, the last clause of its
  `what`, `; route: <item>, ...`; or one given, `--route=<item>,...`; or
  the lines given, as arguments. An item a line's label (the list's last
  line with it, as is, its number kept; `commit` a commit line, its side
  the line's directly before it in the route, the anchor's when first),
  or
  `item <n>` (plan.md's item `n`, a reset's, its line drafted: its label
  the item's `plan.md` title, `<n>. **<label>**`, its number `9.<n>`,
  its directive, side and action the last item's line's, the list's
  last line labelled as one of `plan.md`'s items, `plan.md` read for
  it, its "## Items" section only, a title not a label refused; its what `plan.md's item <n>; route:
  <label>`, its own label its route; `item n` `plan.md`'s last item, or
  `--item=<n>` (a whole number), its label `plan.md`'s or `--label=` (a
  label)). After an evaluation the route the failed line carries. Where
  a route goes so its lines are reached: "The walk places, it does not
  judge". Again, the lines there already, said, warned.
- **`cpi/list/check`**: the format only: every line of the list's
  format, a route of the notation; each log entry of its shape. Nothing
  judged: the log not walked.

## The steps measured

`cpi/measure [--at=<folder>]`, reading only, on a task's layer while it
is there: the digester's at digest (CPI's `docs/execution/digest.md`, "What
persists"), the question where a task's time and failures go, per step,
read beside the autonomy measure.

- **Its time**: from the step log's times, each entry's time since the
  entry before it, the step's it names; summed over its entries and
  over its lines (a step again after a route); the log's first entry
  none. A checkpoint's or the researcher's run's time its step's.
- **Its tool runs**: from the tool log, `log.jsonl` (CPI's
  `scripts/action.js`, `{ time, task_step, level, event, line }`, a
  step's `ms`; `task_step` a label, as the step log's `step`), a run its
  one `<protocol>.<action>.answered` entry, written whatever the level
  kept: its outcome (`ok`, `not ok`, `refused`, its exit code) and its
  `ms`, the run's own time, from `action.js`'s start to its answer (an
  answered entry without it, a log written before, its run's `ms` 0);
  the other entries not read, a run cut short, no answered entry, none;
  counted on its `task_step`.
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
  list's order (a step the list does not have last, said), `step` its
  line's label, its pointer aside (`commit`, `evaluate`, ...); `group`
  its first line's number's first part where
  it has one (the plan's items under 9), else `null`: `{ step, group,
  directive, timeMs, runs, runsMs, failed, runsNotOk }`, the `measure`
  type's `byStep` fields (`digests`, `types/measure.avsc`) beside the
  directive.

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
- **`cpi/wip/take <label>`**, before the task: the task's line and each
  it pulls in moved from the backlog to the end of `wip/`, the pulled-in
  beneath it in the clause's order; a label, the task's or one it pulls
  in, not in the backlog refused; the task in `wip/` already, nothing.
- **`cpi/wip/pull <label> <item>`**: a backlog line pulled into a task
  in progress, moved beneath it after the lines there; the task's line
  unchanged.
- **`cpi/wip/close <label>`**, after the task: the task's block removed
  from `wip/`, its line and every line beneath it; a line beneath a task
  refused, closed with its task; not in `wip/`, nothing.

## Where it reads

A layer's `steps.md`, `steps.jsonl`, `plan.md`, `log.jsonl`; main's
`wip/README.md`, `backlog/README.md`, and its tasks' layers through `git
show origin/task/<label>:<file>`, no fetch of its own. What it writes: a
CPI checkout's `backlog/README.md` and `wip/README.md` (`cpi/wip/`),
never a commit; a layer nothing.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): on stand-in layers and
  a stand-in main made by the tests (`test/stand-in.js`); each test by its
  name in [test/](test/).
