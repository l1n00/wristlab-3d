// Split the *flat* mesh at the same stations on every edge before bending.
// Earcut may span the whole length of a perforated strap with one triangle.
// At 0.8 mm per section the chord error on the outer radius is < 0.004 mm.
export function bendStrap(T, flat) {
    const {position, normal} = flat.attributes;
    const points = [], normals = [];
    const step = 0.8;
    function vertex(i) {
        return [position.getX(i), position.getY(i), position.getZ(i),
                normal.getX(i), normal.getY(i), normal.getZ(i)];
    }
    function emit([x,y,z,nx,ny,nz]) {
        const a = y/24 + 0.16, r = 23 + z;
        const s = Math.sin(a), c = Math.cos(a);
        points.push(x, 18 + r*s, -32 + r*c);
        ny *= 24/r;
        const len = Math.hypot(nx,ny,nz);
        normals.push(nx/len, (ny*c+nz*s)/len, (nz*c-ny*s)/len);
    }
    function fan(poly) {
        for(let i=2;i<poly.length;i++) {
            emit(poly[0]); emit(poly[i-1]); emit(poly[i]);
        }
    }
    for(let i=0;i<position.count;i+=3) {
        let poly = [vertex(i),vertex(i+1),vertex(i+2)];
        const heights = poly.map(p=>p[1]);
        const end = Math.max(...heights);
        for(let k=Math.floor(Math.min(...heights)/step)+1;k*step<end;k++) {
            const cut = k*step, lower = [], upper = [];
            let a = poly.at(-1);
            for(const b of poly) {
                if((a[1]-cut)*(b[1]-cut)<0) {
                    const t = (cut-a[1])/(b[1]-a[1]);
                    const p = a.map((v,j)=>v+(b[j]-v)*t);
                    p[1] = cut;
                    lower.push(p); upper.push(p);
                }
                if(b[1]<=cut) lower.push(b);
                if(b[1]>=cut) upper.push(b);
                a = b;
            }
            fan(lower);
            poly = upper;
        }
        fan(poly);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    return geometry;
}

export function strapGeometry(T) {
    const outline=new T.Shape();
    outline.moveTo(-10,0);
    outline.lineTo(10,0);
    outline.lineTo(10,41);
    outline.quadraticCurveTo(10,45,6,45);
    outline.lineTo(-6,45);
    outline.quadraticCurveTo(-10,45,-10,41);
    outline.closePath();
    for(let i=0;i<8;i++){
        for(const [x,w] of [[-6.1,2.1],[0,5.6],[6.1,2.1]]){
            const slot=new T.Path();
            const y=5.275+i*5, r=1.05, d=w/2-r;
            if(d===0) slot.absarc(x,y,r,0,Math.PI*2,true);
            else {
                slot.absarc(x+d,y,r,Math.PI/2,-Math.PI/2,true);
                slot.absarc(x-d,y,r,-Math.PI/2,-3*Math.PI/2,true);
                slot.closePath();
            }
            outline.holes.push(slot);
        }
    }
    const flat=new T.ExtrudeGeometry(outline,{depth:2.7,bevelSegments:4,bevelThickness:.36,bevelSize:.32,curveSegments:8});
    return bendStrap(T,flat);
}
