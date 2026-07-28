const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

code = code.replace(/activeRubro\?\.posLayout === 'grocery'/g, "(activeRubro?.posLayout || 'grocery') === 'grocery'");
code = code.replace(/activeRubro\?\.posLayout !== 'grocery'/g, "(activeRubro?.posLayout || 'grocery') !== 'grocery'");
code = code.replace(/rubro\.posLayout === 'standard' \|\| !rubro\.posLayout/g, "rubro.posLayout === 'standard'");
code = code.replace(/rubro\.posLayout === 'grocery'/g, "rubro.posLayout === 'grocery' || !rubro.posLayout");
code = code.replace(/posLayout: 'standard'/g, "posLayout: 'grocery'");

fs.writeFileSync('App.tsx', code);
console.log('Done');
