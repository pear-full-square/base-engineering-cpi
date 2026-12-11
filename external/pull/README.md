# pull

A backlog line pulled into a task in progress: moved from CPI's backlog to beneath the task in `wip/`.

Put after the lines beneath the task already, indented two spaces, as
it is; the task's own line unchanged. The files edited only, the task
leader committing on `main` (the module's README, "Pulling in").

## Signature

`pull(exec, { args, flags })`: requested as `cpi/wip/pull <label>
<item> [--at=<CPI checkout>]`.

## Arguments

- `args`: the task's label, then the backlog line's.
- `flags`: `at`, the CPI checkout, the current folder by default.

## Returns

- `Pulled: <item> moved beneath <label> in wip/; nothing committed.`,
  logged at `info`.
- Again, beneath the task already: `<item> beneath <label> in wip/
  already: nothing written.`, warned.

## Errors

Each before anything is written:

- Either label missing, or not a label's form; the item the task
  itself.
- Not a CPI checkout.
- The task not a task in `wip/` (a line beneath another, said).
- The item not in the backlog (in `wip/`, where), or in it twice.
