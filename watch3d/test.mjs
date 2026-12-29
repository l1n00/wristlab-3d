// Integration test for a disposable 3D session. Resets its GUI between runs.
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
const url='http://127.0.0.1:'+Number(process.env.WRISTLAB_PORT||8041)+'/';
async function send(body,delay=600){
    const r=await fetch(url+'input',{method:'POST',headers:{'X-UNA':'41'},body});
    assert.equal(r.status,204,body);
    await sleep(delay);
}
async function display(){
    const r=await fetch(url+'frame');
    assert.equal(r.status,200);
    const buf=Buffer.from(await r.arrayBuffer());
    const pixels=buf.subarray(buf.indexOf(10)+1);
    assert.equal(pixels.length,57600);
    assert.ok(new Set(pixels).size>=2,'display vuoto');
    return {pixels,app:r.headers.get('X-App')};
}
const paths={
    Running:'33',Cycling:'323',Hiking:'3223',HRMonitor:'32223',
    Treadmill:'322223',Workout:'313',Alarm:'11113',Stopwatch:'1223',Timer:'12223'
};
try{
    await send('reset',1700);
    const home=await display();
    assert.equal(home.app,'');
    await send('data 31 9101 81 23');
    assert.ok(!home.pixels.equals((await display()).pixels),'nessuna variazione');
    for(const [name,path] of Object.entries(paths)){
        await send('reset',1700);
        for(const key of path)await send(key);
        await sleep(900);
        const view=await display();
        console.log(path,view.app||'GUI');
        assert.equal(view.app,name);
        if(name==='Running'){
            await send('4',1200);
            assert.equal((await display()).app,'');
            await send('4',800);
            const back=await display();
            assert.ok(back.pixels.filter(x=>x===255).length>20000,'ritorno al quadrante');
        }
    }
}finally{
    await send('reset',1700);
}
