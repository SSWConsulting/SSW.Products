const fs = require('fs');
const path = require('path');

// A merged PR can commit a symlink. Following one would let a script read, move
// or overwrite whatever it points at (e.g. /proc/self/environ, which holds the
// step's secrets). Refuse any path that is or goes through one. The path may not
// exist yet, so check from its closest existing parent.
function assertNoSymlink(filePath) {
  let existing = path.resolve(filePath);
  let stat;
  while (!(stat = fs.lstatSync(existing, { throwIfNoEntry: false }))) {
    existing = path.dirname(existing);
  }
  if (stat.isSymbolicLink() || fs.realpathSync(existing) !== existing) {
    throw new Error(`Refusing to follow a symlink: ${filePath}`);
  }
}

module.exports = { assertNoSymlink };
