#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Automated Internationalization (i18n) Validator
 * Ensures 100% dictionary parity and verifies that all keys used in code exist.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const EN_PATH = path.join(ROOT_DIR, 'messages/en.json');
const AM_PATH = path.join(ROOT_DIR, 'messages/am.json');

console.log('🔍 Running automated i18n validation...\n');

let hasErrors = false;

// 1. Check file existence & parse JSON
let en = {};
let am = {};

try {
  en = JSON.parse(fs.readFileSync(EN_PATH, 'utf8'));
  console.log('✅ English dictionary (messages/en.json) parsed successfully.');
} catch (err) {
  console.error('❌ Failed to parse messages/en.json:', err.message);
  process.exit(1);
}

try {
  am = JSON.parse(fs.readFileSync(AM_PATH, 'utf8'));
  console.log('✅ Amharic dictionary (messages/am.json) parsed successfully.');
} catch (err) {
  console.error('❌ Failed to parse messages/am.json:', err.message);
  process.exit(1);
}

// 2. Extract nested keys
function getAllKeys(obj, prefix = '') {
  let keys = [];
  for (const k in obj) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      keys = keys.concat(getAllKeys(obj[k], full));
    } else {
      keys.push({ key: full, value: obj[k] });
    }
  }
  return keys;
}

const enKeyEntries = getAllKeys(en);
const amKeyEntries = getAllKeys(am);

const enKeySet = new Set(enKeyEntries.map((e) => e.key));
const amKeySet = new Set(amKeyEntries.map((e) => e.key));

console.log(`\n📊 Dictionary Statistics:`);
console.log(`   - English keys: ${enKeySet.size}`);
console.log(`   - Amharic keys: ${amKeySet.size}`);

// 3. Check Dictionary Parity
const missingInAm = [...enKeySet].filter((k) => !amKeySet.has(k));
const missingInEn = [...amKeySet].filter((k) => !enKeySet.has(k));

if (missingInAm.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Keys defined in EN but MISSING in AM (${missingInAm.length}):`);
  missingInAm.forEach((k) => console.error(`   - ${k}`));
}

if (missingInEn.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Keys defined in AM but MISSING in EN (${missingInEn.length}):`);
  missingInEn.forEach((k) => console.error(`   - ${k}`));
}

// 4. Check for empty strings in values (excluding explicitly allowed empty keys)
const ALLOWED_EMPTY_KEYS = new Set([
  'Landing.planEnterprisePeriod', // Enterprise plan has custom pricing without fixed billing period
]);

const emptyInEn = enKeyEntries.filter(
  (e) => typeof e.value === 'string' && e.value.trim() === '' && !ALLOWED_EMPTY_KEYS.has(e.key)
);
const emptyInAm = amKeyEntries.filter(
  (e) => typeof e.value === 'string' && e.value.trim() === '' && !ALLOWED_EMPTY_KEYS.has(e.key)
);

if (emptyInEn.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Empty string values in messages/en.json:`);
  emptyInEn.forEach((e) => console.error(`   - ${e.key}`));
}

if (emptyInAm.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Empty string values in messages/am.json:`);
  emptyInAm.forEach((e) => console.error(`   - ${e.key}`));
}

// 5. Scan codebase for code-level translation calls
function findSourceFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
      results = results.concat(findSourceFiles(full));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(full);
    }
  });
  return results;
}

const sourceFiles = findSourceFiles(path.join(ROOT_DIR, 'src'));

let namespaceCalls = [];
sourceFiles.forEach((file) => {
  const content = fs.readFileSync(file, 'utf8');
  const tDeclRegex = /const\s+([a-zA-Z0-9_$]+)\s*=\s*useTranslations\(\s*['"]([^'"]+)['"]\s*\)/g;
  let match;
  while ((match = tDeclRegex.exec(content)) !== null) {
    namespaceCalls.push({ file, varName: match[1], namespace: match[2] });
  }
});

let missingCodeKeys = [];

// 5a. Direct static t('key') calls
namespaceCalls.forEach(({ file, varName, namespace }) => {
  const content = fs.readFileSync(file, 'utf8');
  const escapedVar = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const callRegex = new RegExp('\\b' + escapedVar + '\\(\\s*[\'"]([^\'"]+)[\'"]', 'g');
  let match;
  while ((match = callRegex.exec(content)) !== null) {
    const key = match[1];

    const checkKey = (dict) => {
      const parts = (namespace + '.' + key).split('.');
      let curr = dict;
      for (const p of parts) {
        if (curr && typeof curr === 'object' && p in curr) {
          curr = curr[p];
        } else {
          return false;
        }
      }
      return true;
    };

    if (!checkKey(en)) {
      missingCodeKeys.push({
        file: path.relative(ROOT_DIR, file),
        call: `${varName}('${key}')`,
        fullPath: `${namespace}.${key}`,
      });
    }
  }
});

// 5b. Deep Scan: Dynamic configuration properties (titleKey, descKey, roleBadgeKey, labelKey, etc.)
const knownNamespaces = Object.keys(en);

sourceFiles.forEach((file) => {
  const content = fs.readFileSync(file, 'utf8');
  const configPropRegex = /(?:titleKey|descKey|roleBadgeKey|labelKey|placeholderKey|errorKey|headingKey|subheadingKey|tooltipKey):\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = configPropRegex.exec(content)) !== null) {
    const key = match[1];

    // Check if the key exists in any valid namespace
    let foundInEn = false;
    for (const ns of knownNamespaces) {
      if (enKeySet.has(`${ns}.${key}`)) {
        foundInEn = true;
        break;
      }
    }

    if (!foundInEn) {
      missingCodeKeys.push({
        file: path.relative(ROOT_DIR, file),
        call: `config key "${key}"`,
        fullPath: key,
      });
    }
  }
});

if (missingCodeKeys.length > 0) {
  hasErrors = true;
  console.error(`\n❌ Translation keys used in components/configs but MISSING in dictionary (${missingCodeKeys.length}):`);
  missingCodeKeys.forEach((item) => {
    console.error(`   - ${item.fullPath} in ${item.file} [${item.call}]`);
  });
}

// Summary
if (hasErrors) {
  console.error('\n💥 i18n Validation FAILED with errors above.\n');
  process.exit(1);
} else {
  console.log('\n🎉 i18n Validation PASSED: 100% dictionary parity and 0 missing keys!\n');
  process.exit(0);
}
