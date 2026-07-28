const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(/\(activeRubro\?\.posLayout \|\| 'grocery'\) === 'grocery'/g, "activeRubro?.posLayout === 'grocery'");
code = code.replace(/\(activeRubro\?\.posLayout \|\| 'grocery'\) !== 'grocery'/g, "activeRubro?.posLayout !== 'grocery'");
code = code.replace(/rubro\.posLayout === 'standard'/g, "rubro.posLayout === 'standard' || !rubro.posLayout");
code = code.replace(/rubro\.posLayout === 'grocery' \|\| !rubro\.posLayout/g, "rubro.posLayout === 'grocery'");
code = code.replace(/posLayout: 'grocery'/g, "posLayout: 'standard'");

fs.writeFileSync('App.tsx', code);
console.log('Reverted');
