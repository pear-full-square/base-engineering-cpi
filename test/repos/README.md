# test/repos/

The tests of `lib/repos.js`.

## Tests

- **isLocal, root**: CPI at <tree>/<its repository>; elsewhere not, root thrown.
- **copyOf**: synced with origin/main; local changes, another branch, commits not on GitHub thrown, nothing reset.
- **pushCopy**: the push; a refused push apart, merged and pushed again, never forced; resetCopy back.
- **an empty repository**: its copy an empty clone, the empty tree; a run that stops, the copy back; one ending, its commit kept.
