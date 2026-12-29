import * as T from '/three.js';
import {strapGeometry} from './strap.mjs';

const pi=Math.PI;
const finish=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
function add(group,geometry,material,x=0,y=0,z=0){
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);
    group.add(part);
    return part;
}
async function loadParts(){
    const [meta,data]=await Promise.all([fetch('/cad.json').then(r=>r.json()),fetch('/cad.bin').then(r=>r.arrayBuffer())]);
    let offset=0;
    function take(type,n){
        const view=new type(data,offset,n);
        offset+=n*4;
        return new T.BufferAttribute(view,type===Float32Array?3:1);
    }
    return meta.map(({n,len})=>{
        const geometry=new T.BufferGeometry();
        geometry.setAttribute('position',take(Float32Array,n));
        geometry.setAttribute('normal',take(Float32Array,n));
        geometry.setIndex(take(Uint32Array,len));
        return geometry;
    });
}
function dial(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1536;
    const c=canvas.getContext('2d');
    c.translate(768,768);
    const glass=c.createLinearGradient(-500,-600,300,600);
    glass.addColorStop(0,'#26282b');glass.addColorStop(.4,'#101215');glass.addColorStop(1,'#08090b');
    c.fillStyle=glass;c.fillRect(-768,-768,1536,1536);
    c.textAlign='center';c.textBaseline='middle';
    function label(str,angle,size,color='#eeeeef'){
        c.save();c.rotate(angle*pi/180);c.font='500 '+size+'px Arial';
        const widths=Array.from(str,ch=>c.measureText(ch).width+2);
        c.rotate(-widths.reduce((a,b)=>a+b)/1320);
        Array.from(str).forEach((ch,i)=>{
            c.rotate(widths[i]/1320);c.fillStyle=color;c.fillText(ch,0,-660);c.rotate(widths[i]/1320);
        });
        c.restore();
    }
    label('UP',-60,57);label('DOWN',-120,53);label('BACK',120,54);
    label('START',41,39,'#9b9da3');label('SELECT',60,52);label('STOP',78,39,'#9b9da3');
    c.fillStyle='#eee';c.font='bold 72px Arial';c.fillText('41',0,655);
    for(const angle of [0,90,-90]){
        c.save();c.rotate(angle*pi/180);c.fillRect(-4,-710,8,42);c.restore();
    }
    for(const radius of [556,742]){
        c.strokeStyle='#36383c';c.lineWidth=3;c.beginPath();c.arc(0,0,radius,0,2*pi);c.stroke();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map});
}
function strap(root,dir,geo){
    add(root,geo,finish(0xb9c2c6,0,.78)).rotation.z=dir<0?pi:0;
    add(root,new T.CylinderGeometry(1.75,1.75,21.8,36),finish(0xb9c2c6),0,dir*22.2,-7.8).rotation.z=pi/2;
}
export async function createWatch(stage,canvas,press,release,keys){
    const parts=await loadParts();
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    stage.append(renderer.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,1,600);
    const root=new T.Group(),body=new T.Group();
    scene.add(root);root.add(body);body.position.z=7;
    const metal=finish(0x585e65,.6,.35),black=finish(0x1e2227,.12,.48),steel=finish(0xc3c6c8,.55,.3);
    const rubber=finish(0x32353a,0,.6),sensor=finish(0x13181b,.36,.25);
    for(let i=3;i<parts.length;i++){
        if(i===4||i===5)continue;
        const mat=i===3?metal:i===6?rubber:i===21?black:i>=22?sensor:steel;
        add(body,parts[i],mat).rotation.x=pi/2;
    }
    for(const y of [-20.5,20.5])for(const x of [-12.95,12.95]){
        add(body,new T.CylinderGeometry(1.17,1.17,1.4,32),black,x,y,-1.7).rotation.x=pi/2;
        add(body,new T.CircleGeometry(.65,6),finish(0x09090b),x,y,-.99);
    }
    const band=strapGeometry(T);
    strap(body,1,band);strap(body,-1,band);
    const display=new T.CanvasTexture(canvas);
    display.colorSpace=T.SRGBColorSpace;display.magFilter=T.NearestFilter;
    add(body,new T.CircleGeometry(20.8,180),dial(),0,0,-.17);
    add(body,new T.CircleGeometry(15.05,180),new T.MeshBasicMaterial({map:display}),0,0,-.13);
    const hits=[],caps=[];
    for(const angle of [150,210,30,-30]){
        const pivot=new T.Group();
        pivot.rotation.z=angle*pi/180;body.add(pivot);
        const button=new T.Group();pivot.add(button);
        button.position.set(24.2,0,-7.4);
        const top=add(button,parts[4],steel.clone());
        add(button,parts[5],steel);
        add(button,new T.BoxGeometry(1.9,7.3,3.8),black,-1.3);
        caps.push(top);
        const hit=add(pivot,new T.BoxGeometry(5.5,9,7),new T.MeshBasicMaterial({visible:false}),24.3,0,-7);
        hit.userData.i=hits.length;hits.push(hit);
    }
    scene.add(new T.HemisphereLight(0xfffaff,0x8996a9,1.65));
    function light(x,y,z,power,color){
        const lamp=new T.DirectionalLight(color,power);
        lamp.position.set(x,y,z);scene.add(lamp);
    }
    light(-4,6,5,2.5,0xfffcf5);light(4,1,1,1.65,0xd1e4ff);light(-3,-2,-4,3.3,0xe0edff);
    let yaw=-.16,pitch=.12,zoom=1,dirty=false,base;
    function draw(){
        if(dirty)return;
        dirty=true;
        requestAnimationFrame(()=>{
            dirty=false;
            camera.position.z=base/zoom;
            root.rotation.set(pitch,yaw,0,'YXZ');
            renderer.render(scene,camera);
        });
    }
    new ResizeObserver(()=>{
        const w=stage.clientWidth,h=stage.clientHeight;
        renderer.setSize(w,h);camera.aspect=w/h;
        base=Math.max(84,60/camera.aspect)/(.46);
        camera.setViewOffset(w,h,0,Math.round(h*.047),w,h);
        camera.updateProjectionMatrix();draw();
    }).observe(stage);
    const ray=new T.Raycaster();
    function pick(e){
        const rect=stage.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
        return ray.intersectObjects(hits,false)[0]?.object.userData.i;
    }
    let drag,over;
    function hover(i){
        if(over===i)return;
        over=i;
        stage.style.cursor=i==null?'grab':'pointer';
        caps.forEach((top,k)=>{
            keys[k].classList.toggle('over',i===k);
            top.material.color.set(i===k?0xb7f961:0xc3c6c8);
        });draw();
    }
    const controls=[...document.querySelectorAll('.tools button')];
    const mark=id=>controls.forEach(b=>b.classList.toggle('chosen',b.id===id));
    mark('home');
    controls.forEach(b=>b.onclick=()=>{
        zoom=1;
        pitch=b.id==='home' ? .12 : 0;
        yaw=b.id==='home' ? -.16 : b.id==='front' ? 0 : pi;
        mark(b.id);draw();
    });
    stage.onpointerdown=e=>{
        if(e.button||drag)return;
        stage.setPointerCapture(e.pointerId);
        const i=pick(e);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,i};
        if(i!=null)press(i);
    };
    stage.onpointermove=e=>{
        if(!drag){hover(pick(e));return}
        if(drag.i!=null||drag.id!==e.pointerId)return;
        yaw=drag.yaw+(e.clientX-drag.x)*.011;
        pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.011,-pi/2,pi/2);
        mark('');draw();
    };
    stage.onlostpointercapture=e=>{
        if(drag?.id===e.pointerId){release(drag.i);drag=null;hover(undefined)}
    };
    stage.onpointerleave=()=>hover(undefined);
    stage.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.65,2.45);draw()};
    keys.forEach((b,i)=>{b.onpointerenter=()=>hover(i);b.onpointerleave=()=>hover(undefined)});
    return {
        update(){display.needsUpdate=true;draw()},
        press(i,down){caps[i].parent.position.x=down?23.45:24.2;caps[i].material.emissive.set(down?0x75b331:0);draw()}
    };
}
