# external/

The module's actions, each a handler of the protocol `cpi`, run on a task's layer or on a CPI checkout's main.

Each `fn(exec, form)`: the execution context first, then the form,
`{ protocol, action, uri, args, flags }`. Each logs through `exec.log`
and `exec.step` and answers in natural language, the outcome first; a
failure thrown. Kept as they are until `cpi-switch-over`, CPI's scripts
and pages running on them; `cpi-task`'s and `cpi-plan`'s handlers,
their successors, in modules of their own.

## Links

- [next](next/)
- [route](route/)
- [check](check/)
- [measure](measure/)
- [take](take/)
- [pull](pull/)
- [close](close/)
