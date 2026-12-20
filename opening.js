// Prepare the first paint before the hero is parsed. A timeout keeps the
// original heading readable if a font, script or canvas fails to load.
;(()=>{
 const page=document.documentElement
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 if(preference.matches||!document.fonts||location.hash&&location.hash!=='#home')return
 page.classList.add('opening')
 let running=true,started=null,points,grain
 const timeout=setTimeout(finish,4600)
 function finish(){
  running=false
  clearTimeout(timeout)
  page.classList.remove('opening')
  for(const key of ['title','copy'])page.style.removeProperty('--'+key)
  points=null
  window.nameSequence=null
 }
 function skip(){if(scrollY>4)finish()}
 addEventListener('scroll',skip,{passive:true,once:true})
 addEventListener('pagehide',finish,{once:true})
 preference.addEventListener?.('change',finish,{once:true})
 // The DOM supplies each glyph's position, including kerning and mobile wraps.
 function sample(title,particles){
  const rect=title.getBoundingClientRect(),font=getComputedStyle(title)
  const scale=Math.min(2,2200/rect.width)
  const buffer=document.createElement('canvas')
  buffer.width=Math.ceil(rect.width*scale)
  buffer.height=Math.ceil(rect.height*scale)
  const ink=buffer.getContext('2d',{willReadFrequently:true})
  ink.scale(scale,scale)
  ink.font=font.fontSize+' Space'
  const metric=ink.measureText('Hg')
  const shift=(metric.fontBoundingBoxAscent-metric.fontBoundingBoxDescent)/2
  const baseline=Number.isFinite(shift)?shift:parseFloat(font.fontSize)*.36
  const range=document.createRange(),text=title.firstChild
  for(let i=0;i<text.length;i++){
   if(text.data[i]===' ')continue
   range.setStart(text,i);range.setEnd(text,i+1)
   const box=range.getBoundingClientRect()
   ink.fillText(text.data[i],box.left-rect.left,box.top+box.height/2-rect.top+baseline)
  }
  const pixels=ink.getImageData(0,0,buffer.width,buffer.height).data
  const targets=[]
  // Stratify along x to preserve the thin strokes and avoid crossing trails.
  for(let x=0;x<buffer.width;x++)for(let y=0;y<buffer.height;y++){
   if(pixels[4*(y*buffer.width+x)+3]>116)targets.push(y*buffer.width+x)
  }
  if(!targets.length)throw Error('Empty heading')
  const spacing=targets.length/particles.length
  grain=Math.max(1.25,Math.min(4.4,Math.sqrt(spacing)*.95/scale))
  // Sort by projected position at release so grains stay close to their ribbon.
  function projected(i){
   const [a,,c]=particles[i]
   return (a+(i<particles.length/2?-1:1)*2.65*(.008+.018*c)+1)%1
  }
  const order=particles.map((p,i)=>i).sort((a,b)=>projected(a)-projected(b))
  points=particles.map(()=>null)
  order.forEach((id,k)=>{
   const pixel=targets[Math.floor((k+Math.random())*spacing)]
   const x=rect.left+(pixel%buffer.width)/scale
   const y=rect.top+Math.floor(pixel/buffer.width)/scale
   const [a,b,c,j]=particles[id]
   points[id]={x,y,ox:innerWidth*(projected(id)+.29*j),oy:innerHeight*(.5+.56*Math.sin(b)),b,c,j}
  })
 }
 const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*x*(10+x*(-15+6*x)))
 window.nameSequence={
  init(particles){
   const title=document.querySelector('#home h1')
   document.fonts.load(getComputedStyle(title).fontSize+' Space').then(()=>{
    if(!running||scrollY>4)return finish()
    sample(title,particles)
    addEventListener('resize',finish,{once:true})
   }).catch(finish)
  },
  frame(t){
   if(scrollY>4){finish();return 1}
   if(!points)return 0
   if(started===null)started=t
   const sec=(t-started)/1000
   if(sec>=3.25){finish();return 1}
   page.style.setProperty('--title',ease((sec-1.8)/.68))
   page.style.setProperty('--copy',ease((sec-1.68)/.94))
   return .055+.945*ease((sec-1.78)/1.46)
  },
  draw(g,swarm,t){
   if(!points)return
   const sec=(t-started)/1000
   g.save()
   g.globalCompositeOperation='lighter'
   for(let i=0;i<points.length;i++){
    const {x,y,ox,oy,b,c,j}=points[i],p=i*4
    const gather=ease((sec-.3*c-.14*x/innerWidth)/1.12)
    const depart=ease((sec-1.87-.25*c-.09*x/innerWidth)/1.03)
    const curve=Math.sin(gather*Math.PI)
    const arc=Math.sin(depart*Math.PI)
    const delta=swarm[p]-x
    const nearest=delta-innerWidth*Math.round(delta/innerWidth)
    const X=ox+(x-ox)*gather+curve*j*180+nearest*depart+arc*Math.sin(b)*68
    const Y=oy+(y-oy)*gather+curve*Math.sin(b)*56+(swarm[p+1]-y)*depart+arc*j*75
    const sz=(.58+.48*gather)*grain*(.56+c*.66)*(1-.52*depart)
    const alpha=(.49+.44*gather)*(.66+.32*c)*(1-depart)
    g.globalAlpha=alpha
    g.fillStyle=i%5===0?'#fff5cd':'#ffcc85'
    g.fillRect(X-sz/2,Y-sz/2,sz,sz)
   }
   g.restore()
  }
 }
})()
