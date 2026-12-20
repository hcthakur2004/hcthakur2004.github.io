(()=>{
const el=s=>document.querySelector(s),canvas=el('#space'),g=canvas.getContext('2d'),trail=el('#trail'),pen=trail.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const {sin,cos,PI,random:r,min,max,pow}=Math,tau=PI*2,clamp=x=>max(0,min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x))
let w,h,d,mobile,last=0,mx=0,my=0,px=0,py=0,dust=[],prev
const stars=Array.from({length:1550},()=>[r(),r(),r()]),particles=Array.from({length:4500},()=>[r(),r()*tau,r(),r()-.5])
const sections=[...document.querySelectorAll('main section')]
const timeline=el('.timeline'),bar=el('#progress')
let scrollDepth=0,scrollTurn=0
let target=0,depth=0,travel=0,turn=0,energy=0,phaseTime=0
// The same grains move from the outer ribbons into each project illustration.
const projects=[...document.querySelectorAll('#projects article')]
const anchors=projects.map(article=>{
 const art=document.createElement('div')
 art.className='constellation'
 art.setAttribute('aria-hidden','true')
 article.prepend(art)
 return art
})
const layouts=[]
function measureProjects(){
 for(const [i,art] of anchors.entries()){
  const box=art.getBoundingClientRect(),row=projects[i].getBoundingClientRect()
  layouts[i]={x:box.left+box.width/2,y:box.top+box.height/2,
    size:min(box.width,box.height),height:row.height,
    center:row.top+row.height/2,width:row.width}
 }
}
const swarm=new Float32Array(particles.length*4)
// Sample two rounded outlines with a short speech tail. Stable indices prevent flicker.
function speech(t){
 const top=.74,r=.26
 const lines=[[-top,-.64],[top,-.64],[1,-.38],[1,.38],[top,.64],[.45,.64],[.62,1],[.08,.64],[-top,.64],[-1,.38],[-1,-.38],[-top,-.64]]
 const lens=[1.48,.41,.76,.41,.29,.40,.65,.82,.41,.76,.41]
 let dist=t*6.80
 for(let k=0;k<lens.length;k++){
  if(dist>lens[k]){dist-=lens[k];continue}
  const f=dist/lens[k]
  if(k===1||k===3||k===8||k===10){
   const a=([1,3,8,10].indexOf(k)-1+f)*PI/2
   return [(k<5?top:-top)+r*cos(a),(k===1||k===10?-.38:.38)+r*sin(a)]
  }
  return lines[k].map((v,m)=>v+(lines[k+1][m]-v)*f)
 }
 return lines[0]
}
const outlines=Array.from({length:1024},(_,i)=>speech(i/1024))
function projectPoint(index,n,time){
 const [a,b,c,j]=particles[n],box=layouts[index],unit=box.size
 const sign=n%2?1:-1
 let x,y
 if(index===0){
  const p=outlines[Math.floor(((a+time*.014+1)%1)*1024)]
  x=sign*(.121+p[0]*.317)
  y=sign*(.113+p[1]*.314)+.012*sin(time*.74+sign)
 }else if(index===1){
  const bar=Math.round(a*54),u=bar/54
  const envelope=sin(PI*u)**.75
  const level=.024+envelope*(.055+.18*sin(12*u-time*.55)**2+.115*sin(25*u+time*.71)**2)
  x=(u-.5)*.91
  y=sign*(.5+.5*sin(b+time*.21))*level+.023*sin(u*8+time*.54)
 }else{
  const angle=a*tau+time*.115,tilt=(n%3-1)*PI/3+.10*sin(time*.3)
  const major=.452*cos(angle),minor=.158*sin(angle)
  x=major*cos(tilt)-minor*sin(tilt)
  y=major*sin(tilt)+minor*cos(tilt)
  if(n%14===0){x=.068*cos(angle)*c;y=.068*sin(angle)*c}
 }
 const spread=(index===1?.004:.008)+.087*c**10
 return [box.x+unit*(x+spread*j*2)+px*3,box.y+unit*(y+spread*sin(b+time*.27))+py*3]
}
function projectFrame(){
 const focus=h*(w<=820?.34:.52)
 const start=layouts[0],end=layouts[2]
 const amount=ease((focus-start.y)/min(h*.52,start.height*.8)+1.18)*
   ease((end.y-focus)/min(h*.52,end.height*.8)+1.18)
 const i=layouts[1].y>focus?0:1
 const f=ease(((focus-layouts[i].y)/max(1,layouts[i+1].y-layouts[i].y)-.16)/.68)
 return {amount,i,f}
}
function drawProjects(state,time){
 const {amount,i,f}=state
 if(amount<.001)return
 const A=layouts[i],B=layouts[i+1],arc=sin(PI*f)
 const mix=(u,v)=>u+(v-u)*f
 g.save();g.globalCompositeOperation='lighter'
 for(let n=0;n<particles.length;n++){
  const [a,b,c,j]=particles[n],p=n*4
  const from=f===1?null:projectPoint(i,n,time),to=f===0?null:projectPoint(i+1,n,time)
  let x=f===1?to[0]:f===0?from[0]:mix(from[0],to[0])
  let y=f===1?to[1]:f===0?from[1]:mix(from[1],to[1])
  // A loose outer stream wraps the entire entry, linking the figure with its text.
  if(n%7===0){
   const angle=a*tau+time*.09
   x=w*.5+cos(angle)*(mix(A.width,B.width)*.55+j*22)
   y=mix(A.center,B.center)+sin(angle)*mix(A.height,B.height)*.52
  }
  const strand=sin(PI*f)**3
  const flow=a+.025*sin(time*.55+b)*sin(PI*a)
  const path=flow*PI*2+time*.45
  const bend=sin(path)*(.44+.52*cos(b))+.42*cos(path*1.55)
  const lineX=w*(.1+.8*flow)
  const lineY=mix(A.center,B.center)+bend*min(w<820?26:53,h*.065)+j*12
  if(n%7!==0){
   x+=(lineX-x)*strand
   y+=(lineY-y)*strand
  }
  const drift=arc*(1-strand)
  x+=sin(b+f*PI)*drift*min(w*.08,85)
  y+=cos(b+f*PI)*drift*min(h*.12,90)
  x=swarm[p]+(x-swarm[p])*amount
  y=swarm[p+1]+(y-swarm[p+1])*amount
  const size=swarm[p+2]*(1-.28*amount)+amount*((w<820?.63:.9)-.34*arc)
  g.globalAlpha=amount*(.55+.31*c+.11*sin(time+b))*(n%7===0?.37:1)*(1-.32*arc)
  g.fillStyle=n%4?'#ffc073':'#fff1c9'
  g.fillRect(x,y,size,size)
 }
 g.restore()
}
const floatingMarks=document.querySelectorAll('.career-art,.repo-figure,.skill-figure')
function progress(){
 measureProjects()
 const limit=max(1,document.documentElement.scrollHeight-innerHeight)
 target=clamp(scrollY/limit)
 bar.style.transform='scaleX('+target+')'
 for(const panel of floatingMarks){
  const top=panel.getBoundingClientRect().top
  panel.classList.toggle('pinned',top<=68&&top>0)
 }
 const line=timeline.getBoundingClientRect()
 timeline.style.setProperty('--filled',100*clamp((innerHeight*.58-line.top)/line.height)+'%')
 let active='home'
 for(const section of sections){
  const rect=section.getBoundingClientRect()
  if(rect.top<innerHeight*.5)active=section.id
  section.style.setProperty('--arrival',reduced?1:ease((innerHeight-rect.top)/(.35*innerHeight)))
 }
 const demo=el('#matching').getBoundingClientRect()
 if(demo.top<innerHeight*.5&&demo.bottom>innerHeight*.5)active='matching'
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+active))
 const start=el('#projects').getBoundingClientRect().top+scrollY-innerHeight*.55
 const finish=el('#contact').getBoundingClientRect().top+scrollY-innerHeight*.65
 const bend=ease(scrollY/(innerHeight*.95))
 const sweep=ease((scrollY-start)/max(1,finish-start))
 const close=ease((scrollY-finish)/max(1,limit-finish))
 travel=bend+1.3*sweep+.7*close
}
addEventListener('scroll',progress,{passive:true})
document.querySelectorAll('details').forEach(item=>item.addEventListener('toggle',refresh))
function refresh(){progress();if(reduced)paint(0)}
function resize(){
if(ship&&w&&h){
 const sx=innerWidth/w,sy=innerHeight/h
 ship.x*=sx;ship.y*=sy
 for(const point of wake){point.x*=sx;point.y*=sy}
 for(const light of glints){light.x*=sx;light.y*=sy;light.gradient=null}
 if((w>h)!==(innerWidth>innerHeight))releaseShip()
}
w=innerWidth;h=innerHeight;mobile=w<=850;d=min(devicePixelRatio,1.75);
for(let c of [canvas,trail]){c.width=w*d;c.height=(c===trail?innerHeight:h)*d;c.getContext('2d').setTransform(d,0,0,d,0,0)}
progress();paint(performance.now());if(reduced)centerLight()
}
const waves=[]
function ripple(e){
 if(reduced||e.pointerType==='touch'||e.target.closest('a,summary,button,input,select,label,textarea'))return
 waves[0]={x:e.clientX,y:e.clientY,t:performance.now()}
}
let influence=0
let cursor,ship,following=false,returning=false
const wake=[]
function steer(e){
 if(e.pointerType==="touch"||reduced||!ship||ship.opacity<.4)return
 const x=e.clientX,y=e.clientY
 const down=e.type==='pointerdown'
 const from=down||!cursor?{x,y}:cursor
 const dx=x-from.x,dy=y-from.y
 const f=clamp(((ship.x-from.x)*dx+(ship.y-from.y)*dy)/(dx*dx+dy*dy||1))
 const hit=Math.hypot(ship.x-from.x-f*dx,ship.y-from.y-f*dy)<(e.pointerType==='touch'?27:19)
 cursor={x,y}
 if(down&&!hit){
  returning=following||returning
  following=false
 }else if(hit&&!returning)following=true
}
function releaseShip(e){
 if(e?.pointerType==='touch')return
 gesture=null
 planetPointer=null
 if(reduced)paint(0)
 prev=cursor=null
 returning=following||returning
 following=false
}
// Follow the middle strand of each ribbon. Round the two gaps at their ends.
function flightPath(ribbons,morph){
 const route=[]
 // Start the home-page turns early enough to keep the craft on screen.
 // Keep the same number of samples as the arcs turn, even at fractional trims.
 const trim=.055*(1-morph)
 const strands=ribbons.map(line=>line.map((_,i)=>{
  const u=(line.length-1)*trim+i*(1-2*trim)
  const k=min(line.length-2,Math.floor(u)),f=u-k
  const a=line[k],b=line[k+1]
  return [0,1].map(j=>{
   const start=a[j]-.32*a[3]*a[j+4]
   return start+(b[j]-.32*b[3]*b[j+4]-start)*f
  })
 }))
 strands[1].reverse()
 for(let i=0;i<2;i++){
  const points=strands[i],next=strands[1-i]
  route.push(...points)
  const a=points.at(-1),b=next[0]
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const reach=min(length*.45,min(w,h)*(.046+.144*morph))
  const tangent=(p,q)=>{
   const x=p[0]-q[0],y=p[1]-q[1],s=reach/(Math.hypot(x,y)||1)
   return [p[0]+x*s,p[1]+y*s]
  }
  const c=tangent(a,points.at(-3)),d=tangent(b,next[2])
  for(let j=1;j<32;j++){
   const t=j/32,u=1-t
   route.push([0,1].map(k=>u*u*u*a[k]+3*u*u*t*c[k]+3*u*t*t*d[k]+t*t*t*b[k]))
  }
 }
 return route
}
function flyby(seconds,opacity,ribbons,morph=0){
 const scale=w<620?.64:.86
 const path=flightPath(ribbons,morph)
 if(!ship||reduced){
  const index=Math.floor(ribbons[0].length*.24)
  const [x,y]=path[index]
  ship={x,y,angle:0,bank:0,thrust:0,time:seconds,phase:index/path.length}
 }
 ship.opacity=opacity
 const dt=min(.05,max(0,seconds-ship.time))
 ship.time=seconds
 const x=ship.x,y=ship.y
 // Advance by distance so narrow bends and wide screens have the same pace.
 let index=ship.phase*path.length,left=dt*min(84,max(50,w*.064))
 let tx,ty
 for(let n=0;n<path.length;n++){
  const k=Math.floor(index),a=path[k],b=path[(k+1)%path.length]
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])||.001
  const remaining=(1-(index-k))*length
  if(left<remaining){
   const f=index-k+left/length
   tx=a[0]+(b[0]-a[0])*f
   ty=a[1]+(b[1]-a[1])*f
   ship.phase=(k+f)/path.length
   break
  }
  left-=remaining
  index=(k+1)%path.length
 }
 if(following){
  tx=cursor.x
  ty=cursor.y
 }
 const distance=Math.hypot(tx-x,ty-y)
 const gap=following?(cursor.touch?24:40):0
 const speed=following?6:returning?5:24
 const step=min((returning?950:following?850:2200)*dt,max(0,distance-gap)*(1-Math.exp(-speed*dt)))
 ship.x+=(tx-x)*step/(distance||1)
 ship.y+=(ty-y)*step/(distance||1)
 if(returning&&distance<22)returning=false
 const dx=ship.x-x,dy=ship.y-y
 const length=Math.hypot(dx,dy)
 let roll=0
 if(length>.035){
  const turn=Math.atan2(dy,dx)-ship.angle
  const yaw=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-10*dt))
  ship.angle+=yaw
  roll=.42*Math.tanh(yaw/max(dt,.001)*.95)
 }
 ship.bank+=(roll-ship.bank)*(1-Math.exp(-dt*(Math.abs(roll)>Math.abs(ship.bank)?5:3.4)))
 // Ease into thrust more quickly than the engines cool down.
 const demand=clamp(length/max(dt,.001)/360)
 ship.thrust+=(demand-ship.thrust)*(1-Math.exp(-dt*(demand>ship.thrust?6:2.8)))
 // Sample the exhaust along the path, even on slower displays.
 const count=length>.12?Math.ceil(length/4):0
 for(let i=0;i<count;i++){
  const f=i/count
  for(const side of [-1,1]){
   const offset=side*9*scale*cos(ship.bank)
   wake.push({x:x+dx*f-25*scale*cos(ship.angle)-offset*sin(ship.angle),
    y:y+dy*f-25*scale*sin(ship.angle)+offset*cos(ship.angle),
    t:seconds,life:.74+.21*ship.thrust,vx:r()*12-6,vy:r()*12-6,size:.6+r()*1.1})
  }
 }

 while(wake.length&&seconds-wake[0].t>=wake[0].life)wake.shift()
 g.save()
 for(const p of wake){
  const age=(seconds-p.t)/p.life
  if(age>=1)continue
  g.globalAlpha=opacity*(.71+.21*ship.thrust)*(1-age)**1.6
  g.fillStyle=p.size>1.46?'#fff0bd':'#ffbe65'
  g.beginPath()
  g.arc(p.x+p.vx*age,p.y+p.vy*age+4*age*age,p.size*.65*(1-age*.55),0,tau)
  g.fill()
 }
 g.translate(ship.x,ship.y)
 g.rotate(ship.angle)
 g.scale(scale,scale)
 g.globalAlpha=opacity
 drawShuttle(ship.bank,seconds,ship.thrust)
 g.restore()
}
// Project the wings and raised cabin at different heights as the shuttle rolls.
function drawShuttle(bank,seconds,thrust=0){
 const span=cos(bank),lift=sin(bank)
 function panel(color,...points){
  g.fillStyle=color
  g.beginPath()
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath()
  g.fill()
 }
 for(const side of [-1,1]){
  g.save()
  g.scale(1,side*span)
  const lit=side*lift
  panel(lit>.1?'#fff4d7':lit<-.1?'#bda889':'#e6d6b8',10,5,-8,20,-15,21,-12,13,-18,5)
  panel('#98704b',-15,21,-12,13,-5,7,-9,19)
  panel('#efac51',-15,21,-14,18,-6,18,-8,20)
  panel('#3a3835',-24,6,-7,6,-3,9,-8,12,-24,12)
  panel('#cea060',-20,6,-8,6,-4,9,-9,11,-20,11)
  panel('#fff0c6',-20,7,-8,7,-5,9,-20,9)
  g.fillStyle='#64605e';g.fillRect(-22,6,2,6)
  g.shadowColor='#ffad3d';g.shadowBlur=5+6*thrust
  const flame=35+4*thrust+sin(seconds*8+side)*1.2
  panel('#ffb453',-24,6.8,-flame,9,-24,11.2)
  panel('#fff6ce',-24,7,-30-3*thrust,9,-24,11)
  g.globalAlpha*=thrust*.52
  g.fillStyle='#fffbe7';g.fillRect(-26,7,3,4)
  g.restore()
 }
 g.save()
 g.translate(0,-3*lift)
 g.beginPath()
 g.moveTo(-18,-6)
 g.lineTo(9,-6.6)
 g.bezierCurveTo(18,-6.6,28,-4,28,0)
 g.bezierCurveTo(28,4,18,6.6,9,6.6)
 g.lineTo(-18,6)
 g.closePath()
 const hull=g.createLinearGradient(0,-7,0,7)
 hull.addColorStop(0,'#b48d60')
 hull.addColorStop(.31-.22*lift,'#fffbee')
 hull.addColorStop(.65-.22*lift,'#eee2ca')
 hull.addColorStop(1,'#927350')
 g.fillStyle=hull;g.fill()
 g.translate(0,-3*lift)
 panel('#18232b',8,-4.5,14,-4.5,19,-2,19,2,14,4.5,8,4.5,10,0)
 if(shown===2){
  g.save()
  g.translate(14,0);g.scale(.66,.66)
  g.fillStyle='#ff797f'
  g.shadowColor='#ff535c';g.shadowBlur=1
  g.beginPath()
  g.moveTo(0,3.3)
  g.bezierCurveTo(-1,2.4,-4,.4,-4,-1.5)
  g.bezierCurveTo(-4,-3.9,-1.2,-4.1,0,-2.1)
  g.bezierCurveTo(1.2,-4.1,4,-3.9,4,-1.5)
  g.bezierCurveTo(4,.4,1,2.4,0,3.3)
  g.fill()
  g.restore()
 }else{
  panel('#82a6b0',10,-3.5,14,-3.5,18,-1,11,-1)
  panel('#edd2a1',14,-4.5,15,-4,15,4,14,4.5)
 }
 panel('#846341',-20,-2,-3,-2,3,0,-3,2,-20,2)
 panel('#f3b85c',-22,-1-7*lift,-14,-1-7*lift,-3,0,-18,1)
 g.restore()
}
// Offsets belong to individual grains so their original orbits keep moving underneath.
const displacement=new Float32Array((particles.length+2800)*2)
let noseX=1,noseY=0,attack=0,release=0,radius=1,strength=0
function partGrain(index,x,y){
 const k=index*2
 let ox=0,oy=0
 if(strength){
  const dx=x-ship.x,dy=y-ship.y
  if(Math.abs(dx)<radius&&Math.abs(dy)<radius){
   const across=dy*noseX-dx*noseY
   const ahead=dx*noseX+dy*noseY
   const falloff=1-(ahead*ahead+1.55*across*across)/(radius*radius)
   if(falloff>0){
    const push=strength*falloff*falloff*Math.tanh(across*.35)
    ox=-noseY*push
    oy=noseX*push
   }
  }
 }
 const gain=ox*ox+oy*oy>displacement[k]**2+displacement[k+1]**2?attack:release
 displacement[k]+=(ox-displacement[k])*gain
 displacement[k+1]+=(oy-displacement[k+1])*gain
}
// Keep the bend on each strand, separate from the coordinates used for steering.
let bends=new Float32Array(0),bendIn=0,bendOut=0
function bendLine(k,x,y,f){
 let tx=0,ty=0
 if(strength){
  const dx=x-ship.x,dy=y-ship.y
  const along=dx*noseX+dy*noseY
  const across=dy*noseX-dx*noseY
  const weight=1-(.62*along*along+1.6*across*across)/(radius*radius)
  if(weight>0){
   // Separate even closely overlapping strands without a sharp split at the keel.
   const push=strength*.32*weight*weight*Math.tanh(across/13+f*.9)
   tx=-noseY*push
   ty=noseX*push
  }
 }
 if(!tx&&!ty&&Math.abs(bends[k])+Math.abs(bends[k+1])<.001){
  bends[k]=bends[k+1]=0
  return
 }
 const gain=tx*tx+ty*ty>bends[k]**2+bends[k+1]**2?bendIn:bendOut
 bends[k]+=(tx-bends[k])*gain
 bends[k+1]+=(ty-bends[k+1])*gain
}
// Sample the curved flight path in time. Only the existing ink catches the light.
const glints=[]
const litLine=new Float32Array(2*211)
function updateGlints(t){
 if(!strength){glints.length=0;return}
 while(glints.length&&t-glints[0].time>=1200)glints.shift()
 if(!glints.length||t-glints.at(-1).time>=135)
  glints.push({x:ship.x,y:ship.y,time:t})
 for(const spot of glints){
  const age=(t-spot.time)/1200
  spot.weight=ease(age*8)*(1-age)**2
  if(spot.gradient)continue
  spot.gradient=g.createRadialGradient(spot.x,spot.y,0,spot.x,spot.y,radius*1.35)
  spot.gradient.addColorStop(0,'#ffdc98')
  spot.gradient.addColorStop(.45,'#ffce8066')
  spot.gradient.addColorStop(1,'#ffc57600')
 }
}
function glowAt(x,y){
 let light=0
 for(const spot of glints){
  const dx=x-spot.x,dy=y-spot.y
  const falloff=1-(dx*dx+dy*dy)/(radius*radius*1.82)
  if(falloff>0)light+=falloff*falloff*spot.weight
 }
 return 1+min(.22,light*.09)
}
// Radius, period in seconds, starting angle, apparent size and illuminated surface.
const planets=[
 [.24,22,2.1,3,'#dfc6a3'],[.33,31,4.5,5,'#ffc178'],
 [.43,42,.45,6,'#8ebfd1'],[.53,53,3.7,4,'#e18b62'],
 [.65,69,2.55,12,'#f4c799'],[.77,86,5.77,10,'#ffda94'],
 [.89,108,1.17,7,'#9ed6d1'],[1,131,4,7,'#7895ce']
]
const planetLight=new Float32Array(planets.length)
let planetPointer
// Signed, illustrative spin periods independent of the orbital clock.
const spinSeconds=[92,-108,54,57,32,36,-44,48]
function globe(i,r,color,lightAngle,hover,time){
 g.scale(r,r)
 const opacity=g.globalAlpha
 if(hover>.001){
  const halo=g.createRadialGradient(0,0,.75,0,0,2.55)
  halo.addColorStop(0,'#ffdfa4');halo.addColorStop(.34,'#ffd18c66');halo.addColorStop(1,'#ffcf8500')
  g.fillStyle=halo;g.globalAlpha=opacity*hover*.58;g.fillRect(-3,-3,6,6)
  g.globalAlpha=opacity
 }
 function rings(a){
  for(const [width,tint] of [[1.52,'#c8a271'],[1.69,'#ffe5b6'],[1.88,'#b39977']]){
   g.strokeStyle=tint;g.lineWidth=width>1.8?.075:.136
   g.beginPath();g.ellipse(0,0,width,width*.28,-.23,a,a+PI);g.stroke()
  }
 }
 if(i===5)rings(PI)
 g.save()
 g.beginPath();g.arc(0,0,1,0,tau);g.clip()
 g.fillStyle=color;g.fillRect(-1,-1,2,2)
 g.save();g.rotate(i===6?1.24:-.23)
 function patch(x,y,a,b,tint){
  g.fillStyle=tint;g.beginPath();g.ellipse(x,y,a,b,.14,0,tau);g.fill()
 }
 // Project longitude onto the visible hemisphere. Features narrow at the limb.
 const spin=tau*time/spinSeconds[i]
 function feature(x,y,a,b,tint){
  const latitudeRadius=Math.sqrt(1-y*y)
  const longitude=Math.asin(max(-1,min(1,x/latitudeRadius)))+spin
  const facing=cos(longitude)
  if(facing>0)patch(latitudeRadius*sin(longitude),y,a*facing,b,tint)
 }
 if(i===2){
  g.fillStyle='#367eb0';g.fillRect(-1,-1,2,2)
  feature(-.55,-.44,.48,.29,'#849d67');feature(-.32,.14,.24,.51,'#739f74')
  feature(.61,-.28,.45,.27,'#c6ba83');feature(.53,.07,.29,.39,'#93ac71')
  feature(.22,.58,.76,.08,'#ffffffa0');feature(-.35,-.61,.7,.09,'#ffffffbb')
 }else if(i===0||i===3){
  for(let k=0;k<12;k++)feature(.74*sin(k*17),.79*cos(k*9),.14,.09,'#50271640')
  if(i===3)patch(0,-.95,.49,.09,'#ffebcf')
 }else{
  for(let k=-5;k<=5;k++){
   const strong=i===4
   patch(0,k*.18,1.45,.04+.036*cos(k*4),k%2?(strong?'#a4522aa0':'#392f421f'):(strong?'#fff1cbbe':'#fff4da3d'))
  }
  if(i===4)feature(.34,.32,.23,.115,'#b25330')
 }
 // Give the far hemisphere markings too, including faint storms on the gas giants.
 for(let k=0;k<7;k++){
  const longitude=spin+PI+(k-3)*.42
  const y=.56*sin(k*5+i)
  const facing=cos(longitude)
  if(facing>0)patch(Math.sqrt(1-y*y)*sin(longitude),y,
   (i===2?.31:.18)*facing,i===2?.19:.065,i===2?'#96ab79':k%2?'#ffffff44':'#381e2140')
 }
 if(i!==2)feature(-.48,-.23,.23,.075,'#fff5dc55')
 g.restore()
 g.rotate(lightAngle)
 const shade=g.createRadialGradient(.58,0,.05,.39,0,1.37)
 shade.addColorStop(0,'#fff6cf55');shade.addColorStop(.35,'#ffdfaa08')
 shade.addColorStop(.74,'#09081499');shade.addColorStop(1,'#03040aee')
 g.fillStyle=shade;g.fillRect(-1,-1,2,2)
 g.restore()
 if(i===5)rings(0)
}
// Only reserve a drag that starts on the shuttle. Other touches can scroll normally.
let gesture=null,litPlanet=-1,lightTimer
const planetTargets=planets.map(()=>({}))
const stories=[
 ['A game against the clock','My version of rock, paper, scissors can talk back. It also has a race against the clock.'],
 ['One step at a time','I built Homework Help so a student could see how to reach an answer, one step at a time.'],
 ['Between lines','At night, just a little ink can turn a passing thought into a poem.'],
 ['Window or aisle?','In my flight booking app, you can watch the seat map change as other travellers book.'],
 ['The price of a choice','What does an upgrade cost each month? I made a shopping tool that works it out as you compare options.'],
 ['A story for someday','I’d love to write a novel about a new hero whose powers have roots in Hindu mythology.'],
 ['A journal called Sweety','Sweety is my name for a little app I made to track blood sugar, one reading at a time.'],
 ['A little further out','One day, I’d like to take an idea of my own from a first sketch to a company.']
]
const note=el('#orbit-note')
let shown=-1,hideTimer,hoverTimer
function hideNote(){
 clearTimeout(hideTimer)
 clearTimeout(hoverTimer)
 const redraw=reduced&&shown===2
 shown=-1
 note.hidden=true
 if(redraw)paint(0)
}
function revealNote(i){
 hideNote()
 shown=i
 if(reduced&&shown===2)paint(0)
 const {cx,cy,r}=planetTargets[i]
 const [title,body]=stories[i]
 note.firstElementChild.textContent=title
 note.lastElementChild.textContent=body
 note.hidden=false
 const left=max(12,min(w-note.offsetWidth-12,cx-note.offsetWidth/2))
 const above=cy-r-note.offsetHeight-17
 const top=above>80?above:min(h-note.offsetHeight-10,cy+r+17)
 note.style.left=left+'px'
 note.style.top=max(12,top)+'px'
 hideTimer=setTimeout(hideNote,6500)
}
function hoverNote(e){
 if(e.pointerType==='touch')return
 if(following||e.target.closest('a,button,summary,select,input,textarea,label')){hideNote();return}
 let best=-1,nearest=Infinity
 planetTargets.forEach(({cx,cy,r},i)=>{
  const distance=Math.hypot(e.clientX-cx,e.clientY-cy)
  if(distance<r+5&&distance<nearest){nearest=distance;best=i}
 })
 if(best===shown&&best>=0){clearTimeout(hoverTimer);return}
 clearTimeout(hoverTimer)
 if(best>=0)revealNote(best)
 else if(shown>=0)hoverTimer=setTimeout(hideNote,320)
}
addEventListener('pointermove',hoverNote,{passive:true})
addEventListener('scroll',hideNote,{passive:true})
addEventListener('resize',hideNote)
addEventListener('blur',hideNote)
addEventListener('keydown',e=>{if(e.key==='Escape')hideNote()})
function startTouch(e){
 hideNote()
 if(e.touches.length!==1){
  gesture=null
  releaseShip()
  return
 }
 const {clientX:x,clientY:y,identifier}=e.touches[0]
 const control=e.target.closest('a,button,input,label,select,summary,textarea,[role="button"]')
 const drag=!control&&!reduced&&ship?.opacity>.4&&Math.hypot(x-ship.x,y-ship.y)<=29
 let planet=-1,nearest=Infinity
 if(!drag&&!control){
  planetTargets.forEach(({cx,cy,r},i)=>{
   const distance=Math.hypot(cx-x,cy-y)
   if(distance<max(22,r+8)&&distance<nearest){nearest=distance;planet=i}
  })
 }
 gesture={identifier,x,y,drag,planet}
 if(drag){
  if(e.cancelable)e.preventDefault()
  cursor={x,y,touch:true}
  following=true
  returning=false
 }
}
function dragTouch(e){
 const finger=e.touches[0]
 if(!gesture||finger?.identifier!==gesture.identifier)return
 const x=finger.clientX,y=finger.clientY
 if(gesture.drag)cursor={x,y,touch:true}
 else if(Math.hypot(x-gesture.x,y-gesture.y)>10)gesture=null
}
function endTouch(e){
 const action=gesture
 gesture=null
 if(!action)return
 if(e.type==='touchcancel'){if(action.drag)releaseShip();return}
 // Hold the last finger position until a separate tap releases the ship.
 if(action.drag)return
 if(following)releaseShip()
 if(action.planet<0){
  ripple({target:e.target,clientX:action.x,clientY:action.y})
  return
 }
 revealNote(action.planet)
 litPlanet=action.planet
 clearTimeout(lightTimer)
 if(reduced)paint(0)
 lightTimer=setTimeout(()=>{
  litPlanet=-1
  if(reduced)paint(0)
 },1100)
}
addEventListener('touchstart',startTouch,{passive:false,capture:true})
addEventListener('touchmove',dragTouch,{passive:true,capture:true})
addEventListener('touchend',endTouch,true)
addEventListener('touchcancel',endTouch,true)
// Keep orbital time independent of scroll velocity and section changes.
let orbitTime=0,skyFade=0,meteorStart=-10,nextMeteor=29
function skyDetails(time,opacity,dt){
 if(reduced||opacity<.01)return
 if(time>=nextMeteor){
  meteorStart=time
  nextMeteor=time+41
 }
 const progress=(time-meteorStart)/1.55
 if(progress<0||progress>=1)return
 const distance=min(w*.57,620)
 g.save()
 g.translate(.78*w-distance*progress,max(88,h*.135)+distance*.27*progress)
 g.rotate(-.264)
 const tail=min(110,distance*.27)
 const fade=g.createLinearGradient(0,0,tail,0)
 fade.addColorStop(0,'#fff6d6');fade.addColorStop(.22,'#ffd48ab0');fade.addColorStop(1,'#ffc47300')
 g.globalAlpha=opacity*.84*sin(progress*PI)**2
 g.fillStyle=fade
 g.beginPath();g.moveTo(0,-1);g.lineTo(tail,0);g.lineTo(0,1);g.fill()
 g.fillStyle='#fff6dc';g.shadowBlur=7;g.shadowColor='#ffcf83'
 g.beginPath();g.arc(0,0,1.7,0,tau);g.fill()
 g.restore()
}
function solarSystem(time,opacity,dt){
 const fadeTarget=ease(scrollY/(h*.72))
 skyFade+=(fadeTarget-skyFade)*(reduced?1:1-Math.exp(-dt*6))
 const alpha=opacity*(1-.36*skyFade)
 if(alpha<.002){planetLight.fill(0);litPlanet=-1;for(const target of planetTargets)target.cx=NaN;return}
 const rx=min(w*.465,h*.86),ry=min(h*.315,rx*1.28)
 const scale=min(1,w/660+.16,h/610)
 g.save()
 g.translate(w*.5,h*.49)
 const tilt=w<600?-.24:-.16
 g.rotate(tilt)
 const sun=g.createRadialGradient(0,0,0,0,0,rx*.38)
 sun.addColorStop(0,'#ffd896');sun.addColorStop(.13,'#dc853d60');sun.addColorStop(1,'#cd702000')
 g.globalAlpha=alpha*.32;g.fillStyle=sun
 g.fillRect(-rx,-rx,rx*2,rx*2)
 g.fillStyle='#ffd89a';g.globalAlpha=alpha*.48
 g.beginPath();g.arc(0,0,9*scale,0,tau);g.fill()
 for(const [i,[orbit,period,start,size,color]] of planets.entries()){
  const angle=start+tau*time/period,x=rx*orbit*cos(angle),y=ry*orbit*sin(angle)
  g.lineWidth=.75;g.strokeStyle='#f4c78b';g.globalAlpha=alpha*(.075+.095*orbit)
  g.beginPath();g.ellipse(0,0,rx*orbit,ry*orbit,0,0,tau);g.stroke()
  const radius=(size*1.27+1)*scale*(1+.1*sin(angle))
  const screenX=w*.5+x*cos(tilt)-y*sin(tilt)
  const screenY=h*.49+x*sin(tilt)+y*cos(tilt)
  const target=planetTargets[i]
  target.cx=screenX;target.cy=screenY;target.r=radius
  const over=i===litPlanet||planetPointer&&Math.hypot(planetPointer.x-screenX,planetPointer.y-screenY)<radius+5
  const gain=reduced?1:1-Math.exp(-dt*(over?10:5))
  planetLight[i]+=((over?1:0)-planetLight[i])*gain
  g.save();g.translate(x,y)
  g.globalAlpha=alpha*min(1,.42+.47*ease((orbit-.35)/.45)+.24*planetLight[i])
  globe(i,radius,color,Math.atan2(-y,-x),planetLight[i],time)
  g.restore()
 }
 g.restore()
}
function paint(t){
 const dt=min(.05,max(0,(t-last)/1000))
 const follow=1-Math.exp(-dt*7)
 if(!reduced){
  // Ease both the onset and the end of a scroll, including long anchor jumps.
  scrollDepth+=(target-scrollDepth)*follow
  scrollTurn+=(travel-scrollTurn)*follow
  depth+=(scrollDepth-depth)*follow
  turn+=max(-dt*1.25,min(dt*1.25,(scrollTurn-turn)*follow))
  energy+=(min(1,Math.abs(target-depth)*26)-energy)*follow
  orbitTime+=dt
  phaseTime+=dt*(1+depth*.56+energy*.22)
 }
 const time=phaseTime
 const waveOpacity=window.nameSequence?.frame(t)??1
 if(ship&&!reduced){
  noseX=cos(ship.angle);noseY=sin(ship.angle)
  radius=w<620?45:67
  strength=radius*.43*waveOpacity
  attack=1-Math.exp(-dt*19)
  release=1-Math.exp(-dt*4.4)
 }
 updateGlints(t)
 const state=reduced?{amount:0}:projectFrame()
 const morph=ease(turn),finish=ease((turn-2.3)/.7)
 const rotation=PI*.5*(turn-1)
 const power=depth*.55+energy*.17
 px+=(mx-px)*.045;py+=(my-py)*.045
 influence+=((prev?1:0)-influence)*.045
g.clearRect(0,0,w,h)
const cycle=time*.21+depth*4.2,amplitude=min(w*.12,h*.15),pointerX=(px+.5)*w,pointerY=(py+.5)*h
while(waves.length&&t-waves[0].t>1320)waves.shift()
g.fillStyle='#fff0d4'
for(let [a,b,c] of stars){
 const x=a*w+sin(time*.19+b*40)*9+px*c*6,y=b*h+cos(time*.23+a*28)*7+py*c*5
 const distance=Math.hypot(x-pointerX,y-pointerY)
 const light=prev?max(0,1-distance/155):0
 const size=.4+c*c*1.25+light*1.5
 g.globalAlpha=min(1,c*c*(.4+.25*sin(time+b*90))+light)
 g.fillRect(x,y,size,size)
}
g.save();g.globalCompositeOperation='lighter'
const ribbons=[]
const count=w<600?115:210
const bendSize=2*56*(count+1)*2
if(bends.length!==bendSize)bends=new Float32Array(bendSize)
bendIn=1-Math.exp(-dt*12)
bendOut=1-Math.exp(-dt*3.2)
let vertex=0
for(const side of [-1,1]){
 const coords=[]
 for(let j=0;j<=count;j++){
  const u=j/count,x=u*w,phase=side*cycle+u*6.5+side*.72
  let y=h*.5+side*(h*.31+amplitude*(.47*sin(phase)+.23*cos(u*10-cycle)) +py*5*cos(u*4))+px*3
  // Map the flat ribbons onto opposite arcs, keeping the center clear for text.
  const angle=(side<0?PI:0)+(u-.5)*side*(2.52+.62*finish)+rotation
  const swell=(.036*sin(phase*1.5)+.026*cos(cycle+u*12))*(1.15-finish*.67)
  const rx=(.453-.052*finish+swell)*w,ry=(.54-.16*finish+swell)*h
  const dx=cos(angle),dy=sin(angle)
  const sx=x+(w*.5+rx*dx-x)*morph
  y+=(h*.5+ry*dy-y)*morph
  const nx=dx*morph,ny=(1-morph)+dy*morph
  const range=amplitude*(.1+.56*sin(phase*.75+cycle*.24)**2)
  let offset=0
  for(const wave of waves){
   const age=(t-wave.t)/1320,dist=Math.hypot(sx-wave.x,y-wave.y),z=(dist-age*310)/68
   if(Math.abs(z)<3)offset+=sin(z*2)*Math.exp(-z*z*.55)*sin(age*PI)*5
  }
  offset+=influence*(pointerY-y)*.055*Math.exp(-((sx-pointerX)**2+(y-pointerY)**2)/43000)
  const taper=1-morph*(1-ease(min(u,1-u)*9))
  const breadth=range*(1+power*.44-.46*finish)*taper
  coords.push([sx,y+max(-7,min(7,offset)),breadth*sin(phase*1.3+cycle*.26),breadth*cos(phase*1.21-cycle*.32),nx,ny])
 }
 ribbons.push(coords)
 function spread(a,f){return f*a[2]+(f*f-.32)*a[3]}
 for(let n=0;n<56;n++){
  const f=n/27.5-1
  const highlight=n%4===1&&glints.length
  let points=0
  g.beginPath()
  for(const a of coords){
   const v=spread(a,f),x=a[0]+a[4]*v,y=a[1]+a[5]*v
   bendLine(vertex,x,y,f)
   const X=x+bends[vertex],Y=y+bends[vertex+1]
   if(highlight){litLine[points++]=X;litLine[points++]=Y}
   g.lineTo(X,Y)
   vertex+=2
  }
  g.globalAlpha=waveOpacity*(1-.76*state.amount)*(.065+.21*(1-Math.abs(f))**3)*(1+power*.78+finish*.35)
  const edge=coords[0],end=coords[count]
  if(n===0){
   const fade=g.createLinearGradient(edge[0],edge[1],end[0],end[1])
   fade.addColorStop(0,'rgba(244,183,124,'+(1-morph)+')')
   fade.addColorStop(.12,'#f4b77c');fade.addColorStop(.88,'#f4b77c')
   fade.addColorStop(1,'rgba(244,183,124,'+(1-morph)+')')
   g.strokeStyle=morph<.01?'#ffd095':fade
  }
  // Preserve the same feathered ends across the entire bundle.
  g.lineWidth=n%7?.62:1.1;g.stroke()
  if(highlight){
   const base=g.globalAlpha,ink=g.strokeStyle
   for(const spot of glints){
    if(spot.weight<.006)continue
    // Only redraw the strand segments inside the local glow.
    const reach=radius*1.35+2
    let first=-1,end=0
    for(let k=0;k<points;k+=2){
     if(Math.abs(litLine[k]-spot.x)>reach||Math.abs(litLine[k+1]-spot.y)>reach)continue
     if(first<0)first=max(0,k-2)
     end=min(points,k+4)
    }
    if(first<0)continue
    g.beginPath()
    for(let k=first;k<end;k+=2)g.lineTo(litLine[k],litLine[k+1])
    g.globalAlpha=base*.27*spot.weight
    g.strokeStyle=spot.gradient
    g.stroke()
   }
   g.strokeStyle=ink
  }

 }
 for(let n=0;n<particles.length/2;n++){
  const [a,b,c,j]=particles[n+(side>0?2250:0)]
  const u=(a+side*(time*(.008+.018*c)+depth*.68)+100)%1,k=Math.floor(u*count),f=sin(b+time*.26)
  const A=coords[k],B=coords[k+1],q=u*count-k
  const v=spread(A,f)*(1-q)+spread(B,f)*q+j*amplitude*(.12+1.35*c*c)*(1+power)
  let x=A[0]+(B[0]-A[0])*q+A[4]*v,y=A[1]+(B[1]-A[1])*q+A[5]*v
  const size=(.45+c*1.3)*(1+.3*power)
  g.globalAlpha=(.3+.29*sin(time*1.55+b*8))*(1-.42*c)*(1+power*.9+finish*.26)
  const p=4*(n+(side>0?2250:0))
  partGrain(p/4,x,y)
  x+=displacement[p/2];y+=displacement[p/2+1]
  swarm[p]=x;swarm[p+1]=y;swarm[p+2]=size
  g.globalAlpha=min(1,g.globalAlpha*waveOpacity*(1-state.amount)*glowAt(x,y))
  g.fillStyle=n%3?'#ffc481':'#fff3d9';g.fillRect(x,y,size,size)
 }
}
for(const wave of waves){
 const age=clamp((t-wave.t)/1320)
 g.strokeStyle='#ffdcaa'
 for(let k=0;k<3;k++){
  g.globalAlpha=(1-age)**2*.18/(1+k)
  g.beginPath();g.arc(wave.x,wave.y,age*(310-k*36),0,tau);g.stroke()
 }
}
g.restore();g.globalAlpha=1
const mask=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.54)
mask.addColorStop(0,'#050505ef');mask.addColorStop(.6,'#050505ac');mask.addColorStop(1,'#05050500')
g.save();g.translate(0,h/2);g.scale(1,h/w*(.59+.28*morph));g.translate(0,-h/2)
g.globalAlpha=1;g.fillStyle=mask;g.fillRect(0,-w*2,w,h+w*4);g.restore()
solarSystem(orbitTime,waveOpacity,dt)
skyDetails(orbitTime,waveOpacity,dt)
if(reduced){
  // Keep figures attached to the actual project boxes without morphing on scroll.
  layouts.forEach((box,index)=>{
   if(box.y+box.size/2<0||box.y-box.size/2>h)return
   drawProjects({amount:1,i:min(index,1),f:index===2?1:0},0)
  })
 }else drawProjects(state,time)
 flyby(reduced?0:t/1000,waveOpacity,ribbons,morph)
 window.nameSequence?.draw(g,swarm,t)
}
function move(e){
if(e.pointerType==="touch")return
planetPointer={x:e.clientX,y:e.clientY}
if(reduced){paint(0);return}
steer(e)
let x=e.clientX,y=e.clientY;mx=x/w-.5;my=y/h-.5
let n=prev?min(7,Math.floor(Math.hypot(x-prev.x,y-prev.y)/7)):1
if(!n)return
for(let i=0;i<n;i++){let a=i/n;dust.push({x:x+(prev?prev.x-x:0)*a,y:y+(prev?prev.y-y:0)*a,t:performance.now(),vx:(r()-.5)*60,vy:(r()-.5)*60,s:.6+r()*1.05})}
prev={x,y};dust=dust.slice(-240)
}
// The middle of the background is shaded for text contrast. A second, faint
// layer shares the transparent trail canvas so it also crosses sticky panels.
const motes=Array.from({length:2800},()=>[r(),r(),r(),r()*tau])
function centerLight(){
 const time=phaseTime, count=min(motes.length,Math.ceil(w*h/735))
 const speed=depth*1.6+time*.055
 pen.save()
 for(let i=0;i<count;i++){
  const [a,b,c,phase]=motes[i]
  const drift=sin(phase+speed*1.7)
  let x=a*w+drift*min(24,w*.032)+px*c*6
  let y=b*h+sin(speed*2+a*6+phase*.32)*16+py*c*4
  const id=particles.length+i
  partGrain(id,x,y)
  x+=displacement[2*id];y+=displacement[2*id+1]
  const center=1-ease((Math.abs(x/w-.5)-.22)/.29)
  const fade=ease((y-64)/55)*ease((h-y)/40)
  if(!fade||!center)continue
  const brightness=.7+.3*sin(phase+time*.77)
  const size=(.85+1.55*c*c)*(mobile?.88:1)
  pen.globalAlpha=fade*center*brightness*(.18+.48*c*c)*glowAt(x,y)
  pen.fillStyle=i%5?'#ffc16d':'#ffebbe'
  pen.fillRect(x,y,size,size)
  if(c>.91){
   pen.globalAlpha*=.13
   pen.fillRect(x-size*.65,y-size*.65,size*2.3,size*2.3)
  }
 }
 pen.restore()
}
function frame(t){
requestAnimationFrame(frame)
if(t-last<15)return
paint(t)
last=t
pen.clearRect(0,0,w,innerHeight)
centerLight()
dust=dust.filter(o=>t-o.t<720)
for(let o of dust){let f=clamp((t-o.t)/720);pen.globalAlpha=1-f;pen.fillStyle=o.s>1.6?'#fff6e2':'#ffc582';pen.beginPath();pen.arc(o.x+o.vx*f+sin(f*7)*5,o.y+o.vy*f+28*f*f,o.s*(1-f),0,tau);pen.fill()}
}
window.nameSequence?.init(particles)
resize();if(reduced)addEventListener("scroll",()=>paint(0),{passive:true});document.fonts?.ready.then(refresh);addEventListener('resize',resize);addEventListener('pointermove',move);document.addEventListener('pointerleave',releaseShip);addEventListener('pointerdown',steer,true);addEventListener('blur',releaseShip);document.addEventListener('pointerdown',ripple)
if(!reduced)requestAnimationFrame(frame)
})()
