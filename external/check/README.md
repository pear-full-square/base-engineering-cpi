# check

A task's list checked, the format only: its lines, its log's entries.

Every line of the list's format (`lib/steps.js`'s `parseLine`), a route
it carries of the notation (`route`), each problem named by its line's
position; each log entry of its shape (`lib/steps.js`'s `parseLog`).
Nothing judged: the log not walked, the list's validity the task
leader's.

## Signature

`check(exec, { flags })`: requested as `cpi/list/check [--at=<folder>]`.

## Arguments

- `flags`: `at`, the layer, the current folder by default.

## Returns

`Well formed: steps.md, <n> lines; steps.jsonl, <m> entries.` Logged
at `info`.

## Errors

- `Not well formed: steps.md, <n> problems.`, a line a problem.
- A log entry not of its shape, named by its line.
- The folder not a layer.
