# external/

The module's actions, each a handler of the protocol `cpi`, run on a task's layer or on a CPI checkout's main.

Each `fn(exec, form)`: the execution context first, then the form,
`{ protocol, action, uri, args, flags }`. Each logs through `exec.log`
and `exec.step` and answers in natural language, the outcome first; a
failure thrown.

## Links

- [next](next/)
- [commits](commits/)
- [route](route/)
- [check](check/)
- [measure](measure/)
- [take](take/)
- [pull](pull/)
- [close](close/)
