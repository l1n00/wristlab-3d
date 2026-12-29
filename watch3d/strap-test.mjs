import assert from 'node:assert/strict';
import * as T from 'three';
import {strapGeometry} from './public/strap.mjs';

const shape=strapGeometry(T);
const {position,normal}=shape.attributes;
const vertices=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
let maxArc=0;
for(let i=0;i<position.count;i+=3){
    const angles=vertices.map((p,j)=>{
        p.fromBufferAttribute(position,i+j);
        const n=new T.Vector3().fromBufferAttribute(normal,i+j);
        assert.ok(Math.abs(n.length()-1)<1e-5,'invalid normal');
        return Math.atan2(p.y-18,p.z+32);
    });
    maxArc=Math.max(maxArc,24*(Math.max(...angles)-Math.min(...angles)));
}
assert.ok(maxArc<=.8001,'long triangle spanning the bend');
const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({side:T.DoubleSide}));
const ray=new T.Raycaster();
function intersections(x,station){
    const a=station/24+.16;
    ray.set(new T.Vector3(x,18,-32),new T.Vector3(0,Math.sin(a),Math.cos(a)));
    return ray.intersectObject(mesh,false).map(hit=>hit.distance);
}
for(const x of [-6.1,0,6.1]){
    for(let i=0;i<8;i++)assert.equal(intersections(x,5.275+5*i).length,0,'blocked hole');
}
for(const x of [-9,9]){
    for(let i=1;i<=425;i++){
        const hits=intersections(x,i/10);
        assert.ok(hits.length>=2,'gap in strap');
        assert.ok(Math.abs(hits[0]-22.64)<.005 && Math.abs(hits.at(-1)-26.06)<.005,'wrong surface radius');
    }
}
console.log('OK: 24 slots, 850 thickness samples, maximum triangle span',maxArc.toFixed(3),'mm');
