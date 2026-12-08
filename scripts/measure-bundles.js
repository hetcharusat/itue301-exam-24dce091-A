const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const front=path.join(root,'frontend');
const sourcePath=path.join(front,'src/App.jsx');
const original=fs.readFileSync(sourcePath,'utf8');
const evidence=path.join(root,'evidence');fs.mkdirSync(evidence,{recursive:true});
function build(label){
  const r=spawnSync(process.execPath,[path.join(front,'node_modules/vite/bin/vite.js'),'build'],{cwd:front,encoding:'utf8'});
  fs.writeFileSync(path.join(evidence,`build-${label}.txt`),(r.stdout||'')+(r.stderr||''));
  if(r.status!==0)throw new Error(`Build failed: ${label}`);
  const manifest=JSON.parse(fs.readFileSync(path.join(front,'dist/.vite/manifest.json'),'utf8'));
  const main=manifest['index.html'];
  const content=fs.readFileSync(path.join(front,'dist',main.file));
  return {label,mainFile:main.file,bytes:content.length,gzipBytes:zlib.gzipSync(content).length,dynamicImports:main.dynamicImports||[],manifest};
}
try{
  // Change only the loading strategy; all other source and dependencies stay identical.
  const eager=original.replace("const AgentPanel = lazy(() => import('./pages/AgentPanel'));","import AgentPanel from './pages/AgentPanel';");
  if(eager===original)throw new Error('Cannot locate the lazy route declaration.');
  fs.writeFileSync(sourcePath,eager);const before=build('eager');
  fs.writeFileSync(sourcePath,original);const after=build('lazy');
  fs.writeFileSync(path.join(evidence,'bundle-measurements.json'),JSON.stringify({measuredAt:new Date().toISOString(),before,after},null,2));
  console.log(JSON.stringify({before:before.bytes,after:after.bytes,savedBytes:before.bytes-after.bytes,agentChunk:after.dynamicImports},null,2));
}finally{fs.writeFileSync(sourcePath,original);}
