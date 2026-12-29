import {test} from "node:test";
import assert from "node:assert/strict";
import {SHAPES,DEFAULT,geometry,normalize,createBench} from "../site/model.mjs";

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+" != "+b);
function independent(polygon, angle, spacing) {
  const rad = angle*Math.PI/180;
  const u = [Math.cos(rad),Math.sin(rad)], n = [-Math.sin(rad),Math.cos(rad)];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
  const result = [];
  for (let k=-40; k<=40; k++) {
    const offset=k*spacing, points=[];
    for (let i=0; i<polygon.length; i++) {
      const p=polygon[i], q=polygon[(i+1)%polygon.length];
      const A=dot(p,n)-offset, B=dot(q,n)-offset;
      if (Math.abs(A)<1e-8) points.push(p);
      if (Math.abs(B)<1e-8) points.push(q);
      if (A*B<0 && Math.abs(A)>1e-8 && Math.abs(B)>1e-8) {
        const t=A/(A-B);
        points.push(p.map((x,j)=>x+t*(q[j]-x)));
      }
    }
    if (points.length<2) continue;
    const ts=points.map(p=>dot(p,u)),lo=Math.min(...ts),hi=Math.max(...ts);
    if (hi-lo<=1e-8) continue;
    const at=t=>[160+n[0]*offset+t*u[0],140+n[1]*offset+t*u[1]];
    result.push({k,a:at(lo),b:at(hi),length:hi-lo});
  }
  return result;
}
test("independent edge-intersection oracle",()=>{
  let cases=0,segments=0;
  for (const [shape,p] of Object.entries(SHAPES)) {
    for (let angle=0;angle<=180;angle+=15) {
      for (let spacing=8;spacing<=32;spacing+=4) {
        const g=geometry({shape,angle,spacing}),o=independent(p,angle,spacing);
        assert.equal(g.lines.length,o.length);
        for (const [i,l] of g.lines.entries()) {
          assert.equal(l.k,o[i].k);
          near(l.length,o[i].length);
          l.a.forEach((v,j)=>near(v,o[i].a[j]));
          l.b.forEach((v,j)=>near(v,o[i].b[j]));
          near(Math.hypot(l.a[0]-l.b[0],l.a[1]-l.b[1]),l.length);
          segments++;
        }
        near(g.total,o.reduce((sum,l)=>sum+l.length,0));
        cases++;
      }
    }
  }
  assert.equal(cases,364);
  assert.equal(segments,4304);
});
test("known boundaries and transaction limits",()=>{
  const a=geometry(DEFAULT),b=geometry({shape:"rectangle",angle:90,spacing:32});
  assert.equal(a.lines.length,7);
  near(a.total,1400);
  near(a.area,24000);
  assert.equal(b.lines.length,7);
  near(b.total,840);
  const c=geometry({shape:"diamond",angle:90,spacing:32});
  near(c.total,666.7272727272727);
  near(c.area,20900);
  assert.deepEqual(normalize({shape:"invalid",angle:999,spacing:0}),
    {shape:"rectangle",angle:180,spacing:8});
  const bench=createBench();
  assert.equal(bench.apply(DEFAULT),false);
  for(let i=0;i<40;i++) bench.apply({...DEFAULT,spacing:i%2?8:12});
  assert.equal(bench.depth,32);
  assert.equal(bench.state.spacing,8);
  assert.ok(bench.undo());
  assert.equal(bench.state.spacing,12);
  bench.reset();
  assert.deepEqual(bench.state,DEFAULT);
  assert.equal(bench.depth,0);
});
