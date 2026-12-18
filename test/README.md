# test/

The tests of base-engineering-cpi, a folder each, on fixtures the tests make.

## Links

- [backlog](backlog/)
- [cpi](cpi/)
- [info](info/)
- [measure](measure/)
- [modules](modules/)
- [orgs](orgs/)
- [packages](packages/)
- [prerelease](prerelease/)
- [repos](repos/)
- [run](run/)
- [signoff](signoff/)
- [steps](steps/)
- [third-party](third-party/)
- [wip](wip/)
- [workspace](workspace/)

## Tests

- **Fixtures**: stand-in layers, a stand-in `main` and a stand-in CPI with bare remotes, made by `stand-in.js`, never CPI's own.
- **Run**: `brittle-bare test/*/*.test.js`, Bare installed.

## Left out

- **copyOf's clone of a copy not there**: it reaches GitHub, run by local alone.
- **thirdParty's npm install and GitHub entries**: they reach npm's registry and GitHub, run by the planning list's sources update.
- **The builder's own build**: `preRelease` runs a stand-in `package-test.js`, the builder's assemble tested by its own tests.
- **Known issue**: `lib/next.js`, `lib/list.js` and `wip.js`'s `closed` are tested only through the handlers of `cpi/task` and `cpi/plan`.
