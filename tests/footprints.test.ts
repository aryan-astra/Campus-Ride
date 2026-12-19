import {test} from 'node:test'
import assert from 'node:assert/strict'
import {campus,distanceSq,within,type Point} from '../src/data.ts'

for(const id of [-283,-273,-279,-3279])test('hostel lane footprint '+id+' clears its neighbours by 2 m',()=>{
  const {points:p}=campus.buildings.find(b=>b.id===id)!
  for(const b of campus.buildings){
    if(b.id===id)continue
    for(const [a,c] of [[b.points,p],[p,b.points]]){
      for(const [x,z] of a){
        assert.equal(within(x,z,c),false,b.name)
        for(let i=0;i<c.length;i++)assert.ok(distanceSq(x,z,c[i],c[(i+1)%c.length])>=4,b.name)
      }
    }
    // Endpoint tests alone miss two long, crossing edges.
    const side=([ax,az]:Point,[bx,bz]:Point,[x,z]:Point)=>(bx-ax)*(z-az)-(bz-az)*(x-ax)
    const q=b.points
    for(let i=0;i<q.length;i++)for(let j=0;j<p.length;j++){
      const a=q[i],c=q[(i+1)%q.length],d=p[j],e=p[(j+1)%p.length]
      assert.ok(side(a,c,d)*side(a,c,e)>=0||side(d,e,a)*side(d,e,c)>=0,b.name)
    }
  }
})
