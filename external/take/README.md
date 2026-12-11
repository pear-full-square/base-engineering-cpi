# take

A task taken up in CPI's `wip/`, step 1: its backlog line and each line it pulls in moved from the backlog to `wip/`.

The task's line names what it pulls in in its closing clause,
``pulls in: `<label>`, `<label>`, ...``, each a backlog line's label; its line
put at the end of `wip/`'s list, the pulled-in beneath it, indented two
spaces, in the clause's order, each as it is; all of them out of the
backlog. The files edited only, the task leader committing on `main`
(the module's README, "Pulling in").

## Signature

`take(exec, { args, flags })`: requested as `cpi/wip/take <label>
[--at=<CPI checkout>]`.

## Arguments

- `args`: the task's label.
- `flags`: `at`, the CPI checkout (`backlog/README.md`,
  `wip/README.md`), the current folder by default.

## Returns

- `Taken: <label> moved to wip/, <n> lines pulled in beneath it:
  <label>, ...; nothing committed.` (or `no line pulled in`), logged at
  `info`.
- Again, the task in `wip/` already: `<label> in wip/ already: nothing
  written.`, warned.

## Errors

Each before anything is written:

- No label, or not a label's form.
- Not a CPI checkout: no `backlog/README.md` or `wip/README.md`.
- The task not in the backlog (in `wip/` beneath another task, said).
- A label it pulls in not in the backlog, each named (in `wip/`, where).
- `pulls in:` anywhere but the closing clause (any case), a clause not
  of the form (its labels each in backquotes, by commas), a label named
  twice, or the task pulling itself in; a pulled-in line's own clause
  not followed.
- A label, the task's or one it pulls in, in the backlog twice.
