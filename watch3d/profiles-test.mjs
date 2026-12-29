// Run against a disposable session. All three profiles are restarted.
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const url='http://127.0.0.1:'+Number(process.env.WRISTLAB_PORT||8041)+'/';
const profiles=['stock','custom','zephyr'];
async function send(profile,body,ms=550){
    const r=await fetch(url+'input',{method:'POST',headers:{'X-UNA':'41','X-Profile':profile},body});
    assert.equal(r.status,204,profile+' '+body);
    await wait(ms);
}
async function view(profile){
    const r=await fetch(url+'frame',{headers:{'X-Profile':profile}});
    assert.equal(r.status,200,profile);
    assert.equal(r.headers.get('X-Profile'),profile);
    const raw=Buffer.from(await r.arrayBuffer());
    const pixels=raw.subarray(raw.indexOf(10)+1);
    assert.equal(pixels.length,57600);
    assert.ok(new Set(pixels).size>1,profile+' has a blank display');
    return {pixels,app:r.headers.get('X-App'),values:r.headers.get('X-Values')};
}
async function reset(){
    await Promise.all(profiles.map(name=>send(name,'reset',1900)));
}
try{
    await reset();
    const [stock,custom,zephyr]=await Promise.all(profiles.map(view));
    assert.ok(!stock.pixels.equals(custom.pixels) && !stock.pixels.equals(zephyr.pixels)
              && !zephyr.pixels.equals(custom.pixels));
    assert.ok(custom.pixels.filter(x=>x===255).length>20000);
    console.log('Three distinct displays');
    await send('stock','3');
    await send('stock','3',1400);
    await send('custom','3');
    await send('custom','2');
    await send('custom','3',1400);
    await send('zephyr','data 31 9123 74 190');
    await send('zephyr','2');
    const record=await view('zephyr');
    assert.ok(!record.pixels.equals(zephyr.pixels));
    assert.equal(record.values,'31 9123 74 190');
    assert.equal((await view('custom')).values,custom.values);
    assert.equal((await view('stock')).values,stock.values);
    assert.equal((await view('custom')).app,'Cycling');
    assert.equal((await view('stock')).app,'Running');
    console.log('Stock Running / Custom Cycling / Zephyr Record');
    await send('zephyr','1');
    const face=await view('zephyr');
    assert.ok(!record.pixels.equals(face.pixels));
    await send('zephyr','7',1050);
    await send('zephyr','&');
    const choices=await view('zephyr');
    assert.ok(!face.pixels.equals(choices.pixels),'hold SELECT');
    await send('zephyr','4');
    assert.ok(!(await view('zephyr')).pixels.equals(choices.pixels),'BACK');
    await send('custom','4',1250);
    assert.equal((await view('custom')).app,'');
    assert.equal((await view('stock')).app,'Running');
    console.log('Zephyr keys and independent SDK app exit OK');
}finally{
    await reset();
}
