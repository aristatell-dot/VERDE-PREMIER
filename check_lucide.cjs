const lucide = require('lucide-react');
const fs = require('fs');
const content = fs.readFileSync('App.tsx', 'utf8');

const importRegex = /import\s+{([^}]+)}\s+from\s+['"]lucide-react['"]/g;
let match = importRegex.exec(content);
if (match) {
  const names = match[1].split(',').map(s => {
    const parts = s.trim().split(/\s+as\s+/);
    return parts[parts.length - 1].trim();
  }).filter(Boolean);
  
  const missing = names.filter(n => !lucide[n]);
  console.log("Missing in lucide-react:", missing);
}
