const { spawn } = require('node:child_process');
const path = require('node:path');
const children = [ ['backend',['server.js']], ['frontend',['node_modules/vite/bin/vite.js','--host','127.0.0.1']] ].map(([folder,args]) => spawn(process.execPath,args,{cwd:path.join(__dirname,'..',folder),stdio:'inherit'}));
function stop() { children.forEach(child=>child.kill()); }
process.on('SIGINT', stop); process.on('SIGTERM',stop);
children.forEach(child=>child.on('exit',code=>{ if(code) {stop();process.exitCode=code;} }));
