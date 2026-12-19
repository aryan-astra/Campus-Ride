import { Batch, Face } from './geometry'
import { Finish as F } from './material'

const chalk=0xfaf8f0, cream=0xfff6dd, gold=0xe0af58

export function museum(fs:Face[],near:Batch){
  for(const f of fs)f.panel(f.width/2,0,0,f.width,9,chalk,F.stone,f.width/2,3)
}

export function vendhar(fs:Face[],near:Batch){
  for(const f of fs){
    const m=f.width*.5,d=f.in(near),w=f.width,n=Math.max(2,Math.round(w/5))
    f.panel(m,0,0,w,9,cream,F.office,n,2)
    f.box(m,.56,.17,w+.67,1.12,.57,0xe4d6bd)
    for(const y of [1.13,4.53,8.1,8.81,9.46]){
      f.box(m,y,.35,w+1.52,.22,.88,chalk)
      d.box(m,y-.16,.3,w+1.38,.11,.74,0xdfd3b8)
    }
    for(let i=0;i<=n;i++){
      const x=w*i/n
      f.drum(x,.6,.42,.38,7.45,.28,chalk,8)
      for(const y of [1.23,7.57,7.81])d.drum(x,y,.42,.45,.21,.43,cream,8)
      f.box(x,9.17,.37,.47,.76,.48,chalk)
      for(let j=1;j<9&&i<n;j++)d.box(x+j*w/(9*n),9.13,.4,.095,.64,.12,chalk)
    }
  }
  const f=fs[1],m=f.width*.5,d=f.in(near)
  f.box(m,3.27,.61,f.width,6.54,1.34,cream)
  f.sign('VENDHAR SQUARE',m,4.09,1.31,f.width*.87,1.06,'#fff6dd','#ad7927')
  f.sign('A Place of Joyousness',m,3.02,1.31,7.08,.68,'#fff6dd','#328476')
  for(const s of [-1,1]){
    d.box(m+s*(m-.37),3.19,1.34,.4,6.43,.44,chalk)
    const x=m+s*(m-1.04)
    for(let j=0;j<4;j++)f.box(x,9.77+j*.54,-.64,2.82-j*.56,.56,2.82-j*.56,chalk)
    f.drum(x,11.7,-.64,.33,.97,.04,gold)
  }
  f.box(m,9.98,-1,3.56,2.04,2.83,0x554638)
  f.box(m,11,-1,3.79,.28,3.08,cream)
  f.drum(m,11.1,-1,.81,1.78,.61,gold)
  f.drum(m,12.88,-1,.61,1.48,.78,gold)
  f.drum(m,14.36,-1,.76,.48,.28,gold)
  f.drum(m,14.84,-1,.3,.58,.36,gold)
  f.drum(m,15.42,-1,.36,.19,.1,gold)
}
