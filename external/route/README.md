# route

A route's lines put directly after a task's position: the route its line carries, one given, or the lines given.

On a review without a sign-off or a failure, wherever the list stands:
the route the task leader's, judged by none; nothing at or above the
position changed. A line repeated directly below the position is not
reached (the module's README, "Its limit, the task leader's to
manage"): a failure's route goes after its evaluation, `--evaluate`
first.

## Evaluation

After a failure, its evaluation: `--evaluate` puts in, directly after
the position (the failed line, or a halted evaluation), `- [C <side>]
Evaluate failure: <line>'s failure; resume, route or halt (the task
leader with the collaborator)`, its line the position's (past an
evaluation, the line failed), its side that line's. A route then goes
directly after that evaluation line while it is not yet logged, the
route the failed line carries by default: first the route's lines put
in, then the evaluation's `done` logged, outcome `route`.

## Notation

The last clause of a line's `what`, `; route: <item>, ...`; an item a
line's number (that line again, as the list has it last), `commit` (a
commit line after the line before it; after an evaluation, closing the
line failed), or `9.n` (the plan's item's line, a reset's: its
directive, side and action the last `9.n` line's, its what `plan.md's
item <n>; route: 9.<n>`, its own number its route, as every `9.n`'s).

## Signature

`route(exec, { args, flags })`: requested as `cpi/list/route [<line>...]
[--route=<item>,...] [--item=<n>] [--title=<title>] [--at=<folder>]`, or
`cpi/list/route --evaluate [--at=<folder>]`.

## Arguments

- `args`: the lines to put in, each of the list's format, as given;
  none, the route's.
- `flags`: `evaluate`, a failure's evaluation line put in, nothing
  else; `route`, a route given, else the position's line's own (after an
  evaluation, the line failed's);
  `item` and `title`, a `9.n`'s, else `plan.md`'s last item (or item
  `item`) and its title; `at`, the layer, the current folder by default.

## Returns

- `Routed: <n> lines put in directly after <line>.`, then the lines.
- `Evaluation: 1 line put in directly after <line>.`, then the line.
- Again, the lines directly after the position the route's already:
  `Routed already: ...; nothing put in.` (`Evaluation already: ...`),
  warned.

What it put in logged at `info`.

## Errors

- `--evaluate` with no position, no line placed yet: none to evaluate.
- No route: the line carries none, and none given.
- A route not of the notation; a number no line of the list has; a
  `9.n` with no item given nor in `plan.md`, or no `9.n` line to take
  from.
- A line given not of the format; the folder not a layer; its list or
  its log not of the format, or an entry the walk cannot place.
