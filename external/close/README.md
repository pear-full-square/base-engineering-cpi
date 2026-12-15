# close

A task closed in CPI's `wip/`, after the task: its block removed, its line and every line beneath it.

The lines it pulled in, when taken up or later, go with it. The file
edited only, the task leader committing on `main` (the module's README,
"Pulling in").

## Signature

`close(exec, { args, flags })`: requested as `cpi/wip/close <label>
[--at=<CPI checkout>]`.

## Arguments

- `args`: the task's label.
- `flags`: `at`, the CPI checkout (`wip/README.md`), the current folder
  by default.

## Returns

- `Closed: <label>'s block removed from wip/, with the <n> lines beneath
  it: <label>, ...; nothing committed.` (or `no line beneath it`),
  logged at `info`.
- Again, the task not in `wip/`: `<label> not in wip/: nothing to
  close, nothing written.`, warned.

## Errors

Each before anything is written:

- No label, or not a label's form.
- Not a CPI checkout: no `wip/README.md`.
- The label a line beneath a task, closed with that task.
