const fs=require('fs');
const dir='upstream/hardware/una-watch/mechanical/';
(async()=>{
 const oc=await require('occt-import-js')();
 const parts=[];
 for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.stp')).sort()){
 const step=oc.ReadStepFile(fs.readFileSync(dir+file),{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.023,angularDeflection:.29});
 if(!step.success)throw Error(file);
 for(const m of step.meshes){
 const pos=m.attributes.position.array,norm=m.attributes.normal?.array,idx=m.index.array;
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 pos.forEach((v,i)=>{let k=i%3;b[k]=Math.min(b[k],v);b[k+3]=Math.max(b[k+3],v)});
 console.log(file,m.name,idx.length/3,b.map(v=>v.toFixed(2)).join(' '));
 parts.push({file,b,pos,norm,idx});
 }
 }
 if(parts.length!==24 || !parts[3].file.startsWith('Bezel_') || !parts[6].file.startsWith('Housing_'))throw Error('Unexpected assembly');
 const chunks=[],meta=[];
 for(const p of parts){
 meta.push({file:p.file,b:p.b,n:p.pos.length,len:p.idx.length});
 chunks.push(Buffer.from(new Float32Array(p.pos).buffer),Buffer.from(new Float32Array(p.norm).buffer),Buffer.from(new Uint32Array(p.idx).buffer));
 }
 fs.writeFileSync('watch3d/public/cad.bin',Buffer.concat(chunks));
 fs.writeFileSync('watch3d/public/cad.json',JSON.stringify(meta));
})();
