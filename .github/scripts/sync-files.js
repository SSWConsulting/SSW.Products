const fs = require('fs');
const path = require('path');
const { assertNoSymlink } = require('./assert-no-symlink');

const OPERATIONS = {
  REMOVED: 'removed',
  RENAMED: 'renamed',
  COPIED: 'copied'
};

function loadConfig() {
  const config = JSON.parse(fs.readFileSync('.github/translation-config.json', 'utf8'));
  return config.projects.YakShaver.translationMapping;
}

function getChineseFilePath(sourceFilePath, translationMapping) {
  for (const [englishPath, chinesePath] of Object.entries(translationMapping)) {
    if (sourceFilePath.startsWith(englishPath)) {
      return sourceFilePath.replace(englishPath, chinesePath);
    }
  }
  return null;
}

function ensureDirectoryExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function processOperation(operation, translationMapping) {
  const { operation: type, filename, previous_filename } = operation;
  
  switch (type) {
    case OPERATIONS.REMOVED: {
      const chineseFilePath = getChineseFilePath(filename, translationMapping);
      if (chineseFilePath && fs.existsSync(chineseFilePath)) {
        // unlink removes a symlink itself, so only the folder has to be real.
        assertNoSymlink(path.dirname(chineseFilePath));
        fs.unlinkSync(chineseFilePath);
        console.log(`Deleted: ${chineseFilePath}`);
        return true;
      }
      break;
    }
    
    case OPERATIONS.RENAMED: {
      const oldPath = getChineseFilePath(previous_filename, translationMapping);
      const newPath = getChineseFilePath(filename, translationMapping);
      
      if (oldPath && newPath && fs.existsSync(oldPath)) {
        assertNoSymlink(oldPath);
        assertNoSymlink(newPath);
        ensureDirectoryExists(newPath);
        fs.renameSync(oldPath, newPath);
        console.log(`Renamed: ${oldPath} -> ${newPath}`);
        return true;
      }
      break;
    }
    
    case OPERATIONS.COPIED: {
      const sourcePath = getChineseFilePath(previous_filename, translationMapping);
      const targetPath = getChineseFilePath(filename, translationMapping);
      
      if (sourcePath && targetPath && fs.existsSync(sourcePath)) {
        assertNoSymlink(sourcePath);
        assertNoSymlink(targetPath);
        ensureDirectoryExists(targetPath);
        fs.copyFileSync(sourcePath, targetPath);
        console.log(`Copied: ${sourcePath} -> ${targetPath}`);
        return true;
      }
      break;
    }
  }
  
  return false;
}

async function handleFileOperations() {
  try {
    const fileOperationsEnv = process.env.FILE_OPERATIONS;
    if (!fileOperationsEnv) {
      console.log('No file operations to process');
      fs.appendFileSync(process.env.GITHUB_ENV, `HAS_FILE_OPERATIONS=false\n`);
      return;
    }

    const translationMapping = loadConfig();
    const fileOperations = JSON.parse(fileOperationsEnv);
    
    console.log(`Processing ${fileOperations.length} file operations...`);
    
    const hasChanges = fileOperations
      .map(operation => processOperation(operation, translationMapping))
      .some(changed => changed);

    const status = hasChanges ? 'true' : 'false';
    fs.appendFileSync(process.env.GITHUB_ENV, `HAS_FILE_OPERATIONS=${status}\n`);
    console.log(hasChanges ? 'File operations completed' : 'No operations needed');
    
  } catch (error) {
    // As in detect-files.js, no HAS_*=false fallback: rethrowing fails the
    // step, and writing the flag first would disguise a sync failure as
    // "nothing to sync" and let the run continue with stale zh/ files.
    console.error(`::error::Failed to sync file operations: ${error.message}`);
    throw error;
  }
}

module.exports = { processOperation };

if (require.main === module) {
  handleFileOperations().catch(() => process.exit(1));
}
