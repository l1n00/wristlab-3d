import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, mkdirSync, renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const versions=JSON.parse(readFileSync('versions.json','utf8'));
const image='wristlab-base:1.9.0';
const name='wristlab-3d';
const label='wristlab.project='+process.cwd();
const cmd=process.argv[2]||'start';
const port=Number(process.env.WRISTLAB_PORT||8041);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid WRISTLAB_PORT');
const url='http://127.0.0.1:'+port+'/';
const platform=['--platform','linux/amd64'];
const run=(bin,...args)=>execFileSync(bin,args,{stdio:'inherit'});
const output=(bin,...args)=>execFileSync(bin,args,{encoding:'utf8'}).trim();
const docker=(...args)=>run('docker',...args);
const git=(dir,...args)=>run('git','-C',dir,...args);
const current=()=>output('docker','ps','-q','--filter','name=^/'+name+'$','--filter','label='+label);
function stop(){
    const id=current();
    if(id)docker('stop','-t','2',id);
}
function source(key,repo){
    const dir='upstream/'+key, rev=versions[key];
    if(!existsSync(dir))run('git','init','-q',dir);
    if(!existsSync(dir+'/.git'))throw Error('Expected Git checkout in '+dir);
    const head=output('git','-C',dir,'log','-1','--all','--format=%H');
    if(!head){
        git(dir,'fetch','--depth=1','https://github.com/UNAWatch/'+repo+'.git',rev);
        git(dir,'-c','core.longpaths=true','-c','core.autocrlf=false','checkout','--detach','FETCH_HEAD');
    }
    if(output('git','-C',dir,'rev-parse','HEAD')!==rev)throw Error('Unexpected revision in '+dir);
    if(key==='hardware' && output('git','-C',dir,'status','--porcelain','--','una-watch/mechanical')){
        throw Error('Local changes in '+dir+'/una-watch/mechanical');
    }
    if(key!=='hardware'){
        const tar=resolve('.cache/'+key+'.tar');
        git(dir,'-c','core.autocrlf=false','-c','core.eol=lf','archive','--format=tar','-o',tar+'.tmp',rev);
        renameSync(tar+'.tmp',tar);
    }
}
const lab=['-v',resolve('watch3d')+':/lab:ro'];
const out=resolve('artifacts/watch3d');
const apps=['Running','Timer','Stopwatch','Alarm','Cycling','Hiking','HRMonitor','Treadmill','Workout'];
function prepare(force){
    for(const dir of ['upstream','.cache',out])mkdirSync(dir,{recursive:true});
    if(force||!existsSync('watch3d/node_modules/three/build/three.module.js')||!existsSync('watch3d/node_modules/occt-import-js')){
        if(!process.env.npm_execpath)throw Error('Use npm start');
        run(process.execPath,process.env.npm_execpath,'ci','--prefix','watch3d','--ignore-scripts','--no-fund','--no-audit');
    }
    if(force||!existsSync('watch3d/public/cad.bin')||!existsSync('watch3d/public/cad.json')){
        source('hardware','una-hardware');
        run(process.execPath,'watch3d/cad.cjs');
    }
    if(force||!output('docker','image','ls','-q',image))docker('build',...platform,'-t',image,'tools');
    const needGUI=force||!existsSync(out+'/una')||!existsSync(out+'/stock')||!existsSync(out+'/icons/Running60.png');
    if(force||!existsSync(out+'/zephyr')){
        stop();
        docker('build',...platform,'--output','type=local,dest=artifacts/watch3d','watch3d/zephyr');
    }
    const needApps=force||apps.some(app=>!existsSync(out+'/apps/'+app));
    if(needGUI||needApps){
        stop();
        source('sdk','una-sdk');
        if(needGUI)source('kernel','una-kernel-public');
        const build=target=>docker('run','--rm',...platform,...lab,
            '-v',resolve('.cache')+':/src:ro','-v',resolve('custom')+':/custom:ro',
            '-v',out+':/out',image,'bash','/lab/build-'+target+'.sh');
        if(needGUI)build('kernel');
        if(needApps)build('apps');
    }
}
async function start(){
    prepare(false);
    if(!current()){
        docker('run','--rm','-d',...platform,'--name',name,'--label',label,
            '-p','127.0.0.1:'+port+':8041',...lab,'-v',out+':/out:ro',image,'python3','/lab/server.py');
    }else if(!output('docker','port',name,'8041/tcp').endsWith(':'+port)){
        throw Error('Run npm stop before changing WRISTLAB_PORT');
    }
    for(let i=0;i<60;i++){
        try{
            const r=await fetch(url+'frame',{signal:AbortSignal.timeout(1500)});
            if(r.status===200&&(await r.arrayBuffer()).byteLength>57600){
                console.log('WristLab 3D  '+url);
                return;
            }
        }catch{}
        await wait(400);
    }
    throw Error('Display unavailable. Check docker logs '+name);
}
switch(cmd){
    case 'start': await start(); break;
    case 'stop': stop(); break;
    case 'build': stop(); prepare(true); break;
    default: throw Error('Expected start, build or stop');
}
