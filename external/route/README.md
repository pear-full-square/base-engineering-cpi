# route

A route's lines printed, to add directly after a task's position: the route its line carries, one given, or lines given.

On a review without a sign-off or a failure, wherever the list stands:
the route the task leader's, judged by none. Nothing written: the task
leader adds the lines, nothing at or above the position changed. A line
repeated directly below the position is not reached (the module's
README, "Its limit, the task leader's to manage"): a failure's route
goes after its evaluation, `--evaluate` first.

## Evaluation

After a failure, its evaluation: `--evaluate` prints, to add directly
after the position (the failed line, or a halted evaluation), `- [C
<side>] evaluate <label>: <label>'s failure; resume, route or halt (the
task leader with the collaborator)`, its label the failed line's (past
an evaluation, the line it names), its side that line's. A route then
goes directly after that evaluation line while it is not yet logged,
the route the failed line carries by default: first the route's lines
added, then the evaluation's `done` logged, outcome `route`.

## Notation

The last clause of a line's `what`, `; route: <item>, ...`; an item a
line's label (the list's last line with it, as is, its number kept;
`commit` a commit line, its side the line's directly before it in the
route, the anchor's when it is first), or `item <n>` (plan.md's item `n`, its line
drafted: `- 9.<n>. [<directive> <side>] <label>: plan.md's item <n>;
route: <label> (<action>)`, its label the item's `plan.md` title, its
directive, side and action the last item's line's, the list's last line
labelled as one of `plan.md`'s items, its own label its route; `item
n`, `plan.md`'s last item or `--item`'s); `plan.md` read for it, its
"## Items" section only.

## Signature

`route(exec, { args, flags })`: requested as `cpi/list/route [<line>...]
[--route=<item>,...] [--item=<n>] [--label=<label>] [--at=<folder>]`, or
`cpi/list/route --evaluate [--at=<folder>]`.

## Arguments

- `args`: the lines to print, each of the list's format, as given;
  none, the route's.
- `flags`: `evaluate`, a failure's evaluation line, nothing else;
  `route`, a route given, else the position's line's own (after an
  evaluation, the line failed's); `item` (a whole number) and `label` (a
  label), `item n`'s, else `plan.md`'s last item (or item `item`) and
  its label; `at`, the layer, the current folder by default.

## Returns

- `Routed: <n> lines to add directly after <line>; nothing written.`,
  then the lines.
- `Evaluation: 1 line to add directly after <line>; nothing written.`,
  then the line.
- Again, the lines directly after the position the route's already:
  `Routed already: ...; nothing to add.` (`Evaluation already: ...`),
  warned.

`<line>` its label with its pointer. What it printed logged at `info`.

## Errors

- `--evaluate` with no position, no line placed yet: none to evaluate;
  an evaluation naming no line above it.
- No route: the line carries none, and none given.
- `--item` not a whole number; `--label` not a label.
- A route not of the notation; a label no line of the list has.
- An `item <n>`: no `plan.md`; a `plan.md` item's title not a label; no
  such item in `plan.md` (nor given); no line of `plan.md`'s items in the
  list to take from.
- A line given not of the format; the folder not a layer; its list or
  its log not of the format, or an entry the walk cannot place.
