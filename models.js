import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const ivory=0xf5f6ff, ink=0x131335, purple=0x7744ef, metal=0xadb6d7, lime=0xbfff31
const materials=new Map()
function material(c){
 if(c.isMaterial)return c
 if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.33,metalness:c===metal?.52:.07}))
 return materials.get(c)
}
const light=color=>new T.MeshBasicMaterial({color})
function place(g,m,x,y,z){g.add(m);m.position.set(x,y,z);return m}
function group(g,...p){return place(g,new T.Group(),...p)}
function mesh(g,geo,c,...p){
 const m=new T.Mesh(geo,material(c))
 m.castShadow=m.receiveShadow=!m.material.isMeshBasicMaterial
 return place(g,m,...p)
}
function box(g,c,x,y,z,w,h,d,r=0){
 return mesh(g,r?new RoundedBoxGeometry(w,h,d,r>.18?5:2,r):new T.BoxGeometry(w,h,d),c,x,y,z)
}
function ball(g,c,x,y,z,r,ry=r,rz=r){
 const m=mesh(g,new T.SphereGeometry(1,32,20),c,x,y,z);m.scale.set(r,ry,rz);return m
}
function cyl(g,c,x,y,z,r,h,rt=r){
 return mesh(g,new T.CylinderGeometry(rt,r,h,36),c,x,y,z)
}
function path(g,c,r,...points){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 return mesh(g,new T.TubeGeometry(curve,36,r,10,false),c,0,0,0)
}
function print(g,s,x,y,z,w,h,fg='white',bg=''){
 const el=document.createElement('canvas');el.width=512;el.height=128
 const ctx=el.getContext('2d')
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)}
 ctx.fillStyle=fg;ctx.font='bold 108px sans-serif';ctx.textAlign='center';ctx.fillText(s,256,102,504)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z)
 m.rotation.x=-Math.PI/2
}
function bot(g){
 const head=group(g,0,.67,0)
 head.rotation.z=.115
 const cyan=light(0x54fffd)
 const shell=0xe6e7ff
 path(head,ink,.062,[.6,1,0],[.64,1.32,0],[.85,1.66,0])
 cyl(head,purple,.6,1.12,0,.16,.24)
 ball(head,lime,.87,1.72,0,.21)
 box(head,shell,0,0,0,3.16,2.26,2.07,.8)
 box(head,0x9094cd,0,-.025,.41,2.99,1.98,1.4,.68)
 box(head,ink,0,-.025,.51,2.94,1.92,1.35,.67)
 box(head,0x090e28,0,-.025,.71,2.77,1.75,1.06,.51)
 const eyes=group(head,0,.06,1.25)
 for(const s of [-1,1]){
  for(const [x,r,d,c] of [[1.53,.67,.36,ink],[1.73,.61,.33,purple],[1.92,.43,.1,0x9e80ff],[1.98,.31,.12,ivory]]){
   cyl(head,c,x*s,-.07,0,r,d).rotation.z=1.571
  }
  box(eyes,cyan,s*.56,0,0,.245,.54,.105,.11)
  for(let i=0;i<3;i++)box(head,light(0xe597ff),s*(.79+i*.091),-.28,1.238-i*.013,.044,.125,.035,.017).rotation.z=-.37
  box(head,purple,s*.92,.95,.58,.22,.1,.58,.05).rotation.x=-.37
 }
 path(head,cyan,.043,[-.205,-.16,1.255],[-.106,-.265,1.26],[0,-.29,1.265],[.106,-.265,1.26],[.205,-.16,1.255])
 cyl(g,ink,0,-.55,0,.55,.48)
 box(g,purple,0,-1.07,0,1.9,1.24,1.42,.52)
 box(g,shell,0,-1,0,1.82,1.18,1.59,.49)
 box(g,ink,0,-1,.785,.83,.55,.12,.06)
 for(let i=-1;i<2;i++)box(g,light(lime),i*.18,-1,.855,.107,.27,.04,.014).rotation.z=-.27
 cyl(g,ink,0,-1.65,0,.52,.29,.68)
 cyl(g,cyan,0,-1.82,0,.43,.09,.45)
 for(const s of [-1,1]){
  const a=group(g,1.01*s,-.89,0)
  ball(a,ink,0,0,0,.36)
  a.rotation.z=s===1?1.24:-.61
  cyl(a,purple,0,-.35,0,.34,.57)
  box(a,shell,0,-.59,0,.71,.72,.73,.29)
  ball(a,ink,0,-1,0,.27)
 }
 const hand=group(g,2.16,-1.22,0)
 hand.rotation.z=-.30
 cyl(hand,purple,0,.24,0,.4,.25)
 box(hand,ivory,0,.65,0,.92,.85,.6,.29)
 for(let i=-1;i<=1;i++) box(hand,ivory,i*.355,1.23-Math.abs(i)*.09,0,.339,.83,.425,.167).rotation.z=-i*.18
 box(hand,ivory,-.46,.72,.24,.34,.68,.42,.169).rotation.z=.7
 ball(g,ivory,-1.65,-1.93,.04,.44,.43,.45)
 ball(g,ivory,-1.42,-1.83,.37,.19,.23,.19)
 return {hand,eyes}
}
function uno(g){
 box(g,0x1363cd,0,0,0,4.8,.19,3.58,.09)
 box(g,0x177cef,0,.093,0,4.73,.035,3.51,.017)
 for(const x of [-2.16,2.16])for(const z of [-1.53,1.53]){
  cyl(g,metal,x,.12,z,.132,.03);cyl(g,ink,x,.14,z,.078,.015)
 }
 for(const z of [-1.52,1.52]){
  for(let k=0;k<2;k++){
   const x=k*1.81-.78
   box(g,ink,x,.33,z,1.685,.44,.26,.035)
   for(let i=-3.5;i<4;i++){
    box(g,0x766b8e,x+i*.2,.553,z,.126,.015,.137)
    box(g,0x030617,x+i*.2,.565,z,.088,.012,.1)
   }
  }
 }
 print(g,'DIGITAL  ~ PWM',.64,.121,-1.19,1.36,.16)
 print(g,'POWER',-.82,.121,1.2,1.1,.16)
 print(g,'ANALOG IN',1.06,.121,1.2,1.24,.16)
 print(g,'UNO',1.15,.122,-.49,1.14,.53,'#166adc','white')
 print(g,'∞',-.11,.122,-.56,2.22,1.19)
 box(g,metal,-2.21,.54,-.77,1.23,.88,.99,.095)
 box(g,ink,-2.836,.54,-.77,.03,.63,.74,.014)
 box(g,ivory,-2.855,.54,-.77,.035,.26,.43)
 box(g,ink,-2,.48,1.03,.83,.74,.69,.06)
 cyl(g,ink,-2.44,.46,1.03,.351,.49).rotation.z=1.571
 cyl(g,0x02031a,-2.694,.46,1.03,.228,.035).rotation.z=1.571
 cyl(g,metal,-2.72,.46,1.03,.065,.04).rotation.z=1.571
 box(g,0x161632,.76,.31,.59,2.36,.33,.61,.056)
 for(let i=0;i<14;i++)for(const s of [-1,1])box(g,metal,-.3+i*.161,.22,.59+s*.351,.068,.21,.138,.023)
 print(g,'ATMEGA328P',.78,.485,.602,1.24,.207,'#a7a9cd')
 for(const z of [.44,.99]){
  cyl(g,ink,-1,.36,z,.228,.51);cyl(g,metal,-1,.62,z,.22,.039)
 }
 box(g,ink,-1.23,.23,-.45,.51,.22,.46,.03).rotation.y=.72
 box(g,metal,-1.77,.17,.053,.56,.12,.22,.058)
 box(g,light(lime),1.97,.19,-.69,.19,.11,.115)
 for(let i=0;i<4;i++)box(g,i%2?metal:ink,2.12,.187,-.23+i*.24,.22,.15,.12)
}
function bread(g){
 box(g,ivory,0,0,0,3.6,.43,2.62,.14)
 box(g,0xabb2d7,0,.215,0,3.46,.012,.127)
 for(const s of [-1,1]){
  box(g,s<0?0xff4053:0x276aff,0,.22,1.134*s,3.26,.012,.039)
  for(let i=-8;i<=8;i++)for(let j=1;j<=5;j++)
   box(g,0x464669,i*.186,.22,j*s*.188,.093,.012,.096)
 }
 for(let i=0;i<3;i++){
  const x=.0+i*.56,c=[0xff334d,0xffb10f,0x12ed85][i]
  for(const s of [-1,1])cyl(g,metal,x+s*.093,.52,-.38,.028,.6)
  cyl(g,c,x,.77,-.38,.251,.086)
  cyl(g,c,x,.95,-.38,.219,.32)
  ball(g,c,x,1.1,-.38,.219)
  ball(g,light(0xfff5e8),x-.055,1.18,-.184,.038,.069,.025)
  const z=.54
  path(g,metal,.024,[x,.22,.18],[x,.37,.18],[x,.37,.91],[x,.22,.91])
  cyl(g,0xffcf82,x,.37,z,.093,.54).rotation.x=1.571
  for(let j=0;j<4;j++)cyl(g,[0xff6a19,0xff6a19,0x77360c,0xcd9322][j],x,.37,z-.172+j*.11,.096,.043).rotation.x=1.571
 }
}
function combine(root){
 const sets=new Map()
 root.traverse(m=>{
  if(!m.isMesh||m.material.map)return
  m.updateWorldMatrix(true,false)
  if(!sets.has(m.material))sets.set(m.material,[])
  sets.get(m.material).push(m)
 })
 root.updateWorldMatrix(true,false)
 const inv=root.matrixWorld.clone().invert()
 for(const [mat,list] of sets){
  if(list.length<2)continue
  const pieces=list.map(m=>{
   let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
   m.removeFromParent();m.geometry.dispose()
   return geo
  })
  mesh(root,mergeGeometries(pieces),mat,0,0,0)
 }
}
export let hero
export function showModel(host,still){
 if(!hero){
  try{hero=createHero()}catch(e){console.warn(e);host.classList.add('backup');return}
 }
 hero.play(host,still)
}
export function stopModel(){hero?.stop()}
function createHero(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5.6,5.6,4.85,-4.85,.1,60)
 cam.position.set(-3,10,21);cam.lookAt(0,0,0)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 scene.add(new T.HemisphereLight(0xfffaff,0x9065ff,1.68))
 function sun(color,power,x,y,z){
  const l=new T.DirectionalLight(color,power);place(scene,l,x,y,z);return l
 }
 const key=sun(0xfff5eb,2.35,-5,9,5);key.castShadow=true
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.024
 Object.assign(key.shadow.camera,{top:6,bottom:-6,left:-6,right:6})
 sun(0x977bff,4,2,4,-4);sun(0x75ccff,1.3,6,1,1)
 const all=group(scene,0,0,0)
 const robot=group(all,.25,1.28,-.89)
 robot.rotation.set(-.02,-.24,.05)
 const {hand,eyes}=bot(robot)
 const board=group(all,-1.98,-1.83,1.36)
 board.rotation.set(.25,.34,-.09)
 uno(board)
 const bb=group(all,2.39,-1.77,1.35)
 bb.rotation.set(.24,-.33,.08)
 bread(bb)
 for(let i=0;i<3;i++){
  const color=[0xf84283,0xffbb18,0x13e6df][i]
  const a=board.localToWorld(new T.Vector3(1.72-.4*i,.56,1.52))
  const b=bb.localToWorld(new T.Vector3(-.56-.372*i,.22,.37))
  for(const v of [a,b]) box(all,ink,v.x,v.y+.13,v.z,.153,.27,.15,.022)
  const h=1.15-.49*i
  path(all,color,.072,a.toArray(),[a.x+.06,h-.49,a.z],[a.x+.42,h,a.z-.15],[b.x-.3,h,b.z+.2],[b.x,h-.49,b.z],b.toArray())
 }
 combine(bb);combine(board)
 let id,prev=0,mx=0,my=0
 function move(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}
 function tick(t=0){
  id=requestAnimationFrame(tick)
  if(t-prev<32)return
  prev=t
  robot.position.y=1.28+Math.sin(t*.0025)*.098
  robot.rotation.y+=(-.24+mx*.44-robot.rotation.y)*.1
  all.rotation.x+=(my*.13-all.rotation.x)*.08
  hand.rotation.z=-.3+.21*Math.sin(t*.006)
  eyes.scale.y=Math.max(.12,Math.min(1,Math.abs((t%4400)-3670)/89))
  renderer.render(scene,cam)
 }
 return {capture(){renderer.render(scene,cam);return renderer.domElement.toDataURL("image/webp",.93)},play(host,still){
  host.prepend(renderer.domElement)
  const w=Math.min(1400,Math.ceil(host.clientWidth*Math.min(2,devicePixelRatio))||900)
  renderer.setSize(w,Math.round(w*9.7/11.2),false)
  renderer.render(scene,cam)
  if(!still){window.addEventListener('pointermove',move);tick()}
 },stop(){cancelAnimationFrame(id);window.removeEventListener('pointermove',move)}}
}

// Orthographic 3D model used for the fixed, touch-aligned workbench texture.
export function renderDesk(){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-360,360,300,-300,1,2000)
 cam.position.set(360,1200,300);cam.up.set(0,0,-1);cam.lookAt(360,0,300)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setSize(1440,1200)
 scene.add(new T.HemisphereLight(0xf9faff,0x9989ff,1.68))
 const key=place(scene,new T.DirectionalLight(0xfff3dd,1.9),-200,650,-230)
 key.target.position.set(360,0,300);scene.add(key.target)
 renderer.shadowMap.enabled=key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{near:1,far:2400,left:-520,right:520,top:520,bottom:-520})
 key.shadow.normalBias=.48
 const pcb=group(scene,360,0,114)
 box(pcb,0x063378,0,-10,10,610,17,208,8)
 box(pcb,0x0964b2,0,0,0,610,14,212,7)
 for(let i=0;i<13;i++){
  const x=45*(i-6)
  box(pcb,ink,x,11,74,46,12,42,4)
  box(pcb,metal,x,17,74,22,5,22,2)
  box(pcb,0x050620,x,20,74,15,2,15,1)
  box(pcb,0x2587c5,x,7,20,2,2,43)
 }
 for(const x of [-276,275])cyl(pcb,metal,x,8,-81,12,4)
 for(const x of [-276,275])cyl(pcb,ink,x,11,-81,7,3)
 box(pcb,metal,271,24,-23,102,40,71,8)
 box(pcb,0xbfd1f1,271,45,-23,91,4,56,2)
 box(pcb,ink,151,18,-30,68,23,67,5).rotation.y=.78
 box(pcb,metal,65,16,-26,40,15,19,7)
 for(let i=0;i<16;i++)for(const s of [-1,1])box(pcb,metal,-235+i*13,14,-39+s*33,6,14,18,2)
 box(pcb,ink,-137,24,-39,220,29,56,6)
 print(pcb,'ATMEGA328P',-137,39,-39,152,23,'#b6bad3')
 print(pcb,'UNO',-4,9,-38,69,29,'#1063a9','#e2eafc')
 for(const x of [205,248]){
  cyl(pcb,ink,x,20,-82,14,28);cyl(pcb,metal,x,35,-82,13,3)
 }
 for(let i=0;i<4;i++)box(pcb,i===0?light(lime):metal,58+i*21,13,-78,12,10,7)
 const bb=group(scene,360,0,424)
 box(bb,0x888cb3,0,-11,10,700,28,310,13)
 box(bb,0xdadff7,0,0,0,700,21,310,10)
 for(let i=0;i<16;i++){
  for(const z of [-99,-59,-19,21,61,131]){
   box(bb,0xa2abc9,i*40-300,11,z,22,4,22,2)
   box(bb,ink,i*40-300,14,z,14,3,14,1)
  }
 }
 box(bb,0x2065bd,0,11,103,649,2,4)
 combine(pcb);combine(bb)
 renderer.render(scene,cam)
 const url=renderer.domElement.toDataURL('image/webp',.96)
 renderer.dispose()
 return url
}
