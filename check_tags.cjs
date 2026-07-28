const fs = require('fs');
const content = fs.readFileSync('App.tsx', 'utf8');

// Find all JSX tags
const jsxTags = new Set();
const regex = /<([A-Z][a-zA-Z0-9]*)(?:[\s>])/g;
let match;
while ((match = regex.exec(content)) !== null) {
  jsxTags.add(match[1]);
}

// Find all imports
const imports = new Set();
const importRegex = /import\s+{([^}]+)}\s+from/g;
while ((match = importRegex.exec(content)) !== null) {
  const names = match[1].split(',').map(s => {
    const parts = s.trim().split(/\s+as\s+/);
    return parts[parts.length - 1].trim();
  });
  names.forEach(n => imports.add(n));
}

// Find all local components (functions starting with capital letter)
const localComponents = new Set();
const funcRegex = /const\s+([A-Z][a-zA-Z0-9]*)\s*[:=]/g;
while ((match = funcRegex.exec(content)) !== null) {
  localComponents.add(match[1]);
}

const missing = [...jsxTags].filter(tag => !imports.has(tag) && !localComponents.has(tag));
console.log("Potentially missing components:", missing);
