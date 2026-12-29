const $=q=>document.querySelector(q);
const screen=$('#screen'), ctx=screen.getContext('2d'), frame=ctx.createImageData(240,240);
const status=$('#status'), keys=[...document.querySelectorAll('#buttons button')].sort((a,b)=>a.innerText.localeCompare(b.innerText));
let scene, stamp='', app='', queue=Promise.resolve(), lastValues='', editing=false, editTimer;
function send(body){
    queue=queue.then(async()=>{
        const r=await fetch('/input',{method:'POST',headers:{'X-UNA':'41'},body});
        if(!r.ok) throw Error(r.status);
    }).catch(()=>showStatus(false));
    return queue;
}
function showStatus(live){
    status.textContent=live?'Simulatore attivo':'Offline · controlla Docker';
    status.classList.toggle('connected',live);
}
async function refresh(){
    try{
        const r=await fetch('/frame',{headers:{'X-Frame':stamp}});
        if(!r.ok) throw Error(r.status);
        const running=r.headers.get('X-App');
        const values=r.headers.get('X-Values');
        if(values && values!==lastValues && !editing){
            lastValues=values;
            values.split(' ').forEach((value,i)=>{
                inputs[i].value=value;
                inputs[i].nextElementSibling.textContent=Number(value).toLocaleString('it-IT')+fields[i][4];
            });
        }
        if(running!==app){
            app=running;
            $('#mode').textContent=app||'Interfaccia di sistema';
            $('#quit').hidden=!app;
        }
        if(r.status===200){
            const data=new Uint8Array(await r.arrayBuffer()), offset=data.indexOf(10)+1;
            if(data.length!==offset+57600) throw Error('Frame incompleto');
            stamp=new TextDecoder().decode(data.subarray(0,offset-1));
            const pixels=frame.data;
            for(let i=offset,j=0;i<data.length;i++){
                const v=data[i];
                pixels[j++]=(v&3)*85;pixels[j++]=((v>>2)&3)*85;pixels[j++]=((v>>4)&3)*85;pixels[j++]=255;
            }
            ctx.putImageData(frame,0,0);
            scene?.update();
        }
        showStatus(true);
    }catch{showStatus(false)}
    setTimeout(refresh,document.hidden?800:80);
}
refresh();
const held=new Map();
function press(i){
    if(held.has(i))return;
    keys[i].classList.add('on');
    scene?.press(i,true);
    held.set(i,setTimeout(()=>{held.set(i,0);send('5678'[i])},430));
}
function release(i){
    if(!held.has(i))return;
    const timer=held.get(i);
    clearTimeout(timer);
    held.delete(i);
    keys[i].classList.remove('on');
    scene?.press(i,false);
    send(timer?String(i+1):'%^&*'[i]);
}
keys.forEach((button,i)=>{
    button.onpointerdown=e=>{if(!e.button){button.setPointerCapture(e.pointerId);press(i)}};
    button.onlostpointercapture=()=>release(i);
    button.onclick=e=>{if(e.detail===0)send(String(i+1))};
});
const shortcuts={'1':0,'2':1,'3':2,'4':3,ArrowUp:0,ArrowDown:1,Enter:2,ArrowRight:2,Escape:3,ArrowLeft:3,Backspace:3};
window.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!Object.hasOwn(shortcuts,e.key))return;
    if(e.target.matches('input')&&e.key.startsWith('Arrow'))return;
    e.preventDefault();if(!e.repeat)press(shortcuts[e.key]);
};
window.onkeyup=e=>release(shortcuts[e.key]);
window.onblur=()=>held.forEach((_,i)=>release(i));
const fields=[['Batteria',0,100,80,' %'],['Passi',0,30000,8420,''],['Frequenza',0,240,68,' bpm'],['Temperatura',-50,70,18,' °C']];
const inputs=fields.map(([title,min,max,value,unit])=>{
    const row=document.createElement('label');
    row.innerHTML=title+'<input type="range"><output></output>';
    const input=row.querySelector('input');
    Object.assign(input,{min,max,value});
    input.oninput=()=>{
        row.lastChild.textContent=Number(input.value).toLocaleString('it-IT')+unit;
        editing=true;
        clearTimeout(editTimer);
        editTimer=setTimeout(sync,80);
    };
    row.lastChild.textContent=value.toLocaleString('it-IT')+unit;
    $('#fields').append(row);
    return input;
});
async function sync(){
    const snapshot=editTimer;
    await send('data '+inputs.map(el=>el.value).join(' '));
    if(snapshot===editTimer)editing=false;
}
$('#reset').onclick=async()=>{
    stamp='';editing=true;
    clearTimeout(editTimer);
    await send('reset');await sync();
};
$('#quit').onclick=()=>send('quit');
try{
    const {createWatch}=await import('./watch.js');
    scene=await createWatch($('#stage'),screen,press,release,keys);
    scene.update();
}catch(error){
    console.error(error);
    $('#stage').replaceChildren(screen);
    screen.hidden=false;
    screen.style.borderRadius='50%';
    $('.tools').hidden=true;
    $('.tools').style.display='none';
    $('#hint').textContent='Vista 2D · verifica WebGL e modello CAD';
}
