// Local silhouettes sampled from OpenLineage, Apicurio Registry, KubeVela,
// CNCF artwork (Krkn and CNCF) and the DevTrack triangle wordmark.
;(()=>{
 function display(id,data,skills=false){
 const canvas=document.getElementById(id),ctx=canvas.getContext('2d')
 const caption=id==='career-mark'?document.getElementById('career-label'):id==='contact-mark'?null:document.getElementById(skills?'skill-label':'mark-label')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const shapes=data.map(encoded=>{
  const data=new DataView(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer)
  if(skills)return Float32Array.from(new Uint8Array(data.buffer),v=>v-128)
  return Float32Array.from({length:data.byteLength/2},(_,i)=>data.getInt16(2*i,true)/100)
 })
 const count=shapes[0].length/2
 const rest=new Float32Array(count*2),seed=new Float32Array(count)
 for(let i=0;i<count;i++){
  const a=(i/count-.5)*2*Math.PI,r=95+14*Math.sin(a*3)+7*Math.sin(a*5)
  seed[i]=Math.random()
  const offset=(seed[i]-.5)*(9+22*Math.sin(a*2)**2)
  rest[2*i]=1.36*(r+offset)*Math.cos(a)
  rest[2*i+1]=.75*(r+offset)*Math.sin(a)
 }
 const from=rest.slice(),current=rest.slice()
 let selected=-1,to=rest,start=-2000,visible=true,raf=0
 const colors=['#ffbe76','#ffda99','#ffe7b7','#fff5d9']
 function paint(t){
  raf=0
  const elapsed=reduce.matches?2:Math.max(0,(t-start)/1000)
  ctx.setTransform(2,0,0,2,400,230)
  ctx.clearRect(-200,-115,400,230)
  for(let k=0;k<4;k++){
   ctx.fillStyle=colors[k]
   for(let i=k;i<count;i+=4){
    const j=2*i,s=seed[i],p=Math.min(1,Math.max(0,(skills||id==='mark')?(elapsed-s*.075)/.62:(elapsed-s*.13)/.92))
    const u=p*p*p*(10+p*(-15+6*p)),flow=4*u*(1-u)
    const dx=to[j]-from[j],dy=to[j+1]-from[j+1]
    const bend=flow*(s-.5)*(skills?.31:.48)
    const x=current[j]=from[j]+u*dx-bend*dy
    const y=current[j+1]=from[j+1]+u*dy+bend*dx
    const grain=id==="career-mark"?1.05+s*.78:(skills?1.25:1.05)+s*.99
    ctx.globalAlpha=.58+.39*s
    ctx.fillRect(current[j]-grain/2,current[j+1]-grain/2,grain,grain)
   }
  }
  if(elapsed<1.06&&visible)raf=requestAnimationFrame(paint)
 }
 function draw(){
  cancelAnimationFrame(raf)
  paint(performance.now())
 }
 function select(detail){
  if(selected===detail.index)return
  selected=detail.index
  from.set(current)
  to=shapes[selected]||rest
  start=performance.now()
  if(caption)caption.textContent=detail.name||'17 merged pull requests'
  draw()
 }
 reduce.addEventListener?.('change',draw)
 if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
   visible=entries[0].isIntersecting
   if(visible)draw()
  }).observe(canvas)
 }
 draw()
 return select
 }
 if(typeof timelineMarks!=='undefined'){
  const career=display('career-mark',timelineMarks,true)
  const college=document.querySelector('.timeline article:last-child')
  const rows=[...document.querySelectorAll('.timeline article')]
  const names=['Dumroo.ai','Bangalore Institute of Technology']
  let current=-1
  function followCareer(){
   const guide=innerHeight*.58
   const top=college.getBoundingClientRect().top
   // A small dead zone avoids flutter at the boundary on slow trackpad scrolls.
   const index=top<=guide+(current===1?14:0)?1:0
   if(index!==current){
    current=index
    career({index,name:names[index]})
   }
   const active=index?2:rows[1].getBoundingClientRect().top<=guide?1:0
   rows.forEach((row,i)=>row.classList.toggle('current',i===active))
  }
  addEventListener('scroll',followCareer,{passive:true})
  addEventListener('resize',followCareer)
  document.fonts?.ready.then(followCareer)
  followCareer()
 }
 const repo=display('mark',markData)
 const root=document.getElementById('contributions')
 const preference=matchMedia('(prefers-reduced-motion: reduce)')
 let repositories=[],selectedRepo=-1,opened=-1,over=null,keyboard=null,repoTimer
 let visibleRepo=!('IntersectionObserver' in window)
 function showRepo(index){
  if(index<0||index===selectedRepo)return
  selectedRepo=index
  repositories.forEach((button,i)=>button.classList.toggle('previewing',i===index))
  repo({index,name:repositories[index].firstElementChild.textContent})
 }
 function syncRepo(){
  clearTimeout(repoTimer)
  if(!repositories.length)return
  if(opened>=0)return showRepo(opened)
  if(over||keyboard)return showRepo(repositories.indexOf(over||keyboard))
  if(selectedRepo<0)showRepo(0)
  if(!visibleRepo||document.hidden||preference.matches)return
  repoTimer=setTimeout(()=>{
   showRepo((selectedRepo+1)%repositories.length)
   syncRepo()
  },1000)
 }
 root.addEventListener('repository',({detail})=>{
  if(!repositories.length){
   repositories=[...root.querySelectorAll('.repo')]
   for(const button of repositories){
    button.addEventListener('pointerenter',e=>{
     if(e.pointerType==='touch')return
     over=button
     syncRepo()
    })
    const leave=()=>{if(over===button){over=null;syncRepo()}}
    button.addEventListener('pointerleave',leave)
    button.addEventListener('pointercancel',leave)
    button.addEventListener('focus',()=>{
     if(button.matches(':focus-visible')){keyboard=button;syncRepo()}
    })
    button.addEventListener('blur',()=>{keyboard=null;syncRepo()})
    button.addEventListener('pointerdown',()=>{keyboard=null;syncRepo()})
   }
  }
  opened=detail.index
  syncRepo()
 })
 document.addEventListener('visibilitychange',syncRepo)
 preference.addEventListener?.('change',syncRepo)
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   visibleRepo=entry.isIntersecting&&entry.intersectionRatio>=.35
   syncRepo()
  },{threshold:[0,.35]}).observe(document.getElementById('mark'))
 }
 if(typeof skillMarks==='undefined')return
 const skill=display('skill-mark',skillMarks,true)
 const buttons=[...document.querySelectorAll('#skill-list button')]
 let active=null
 function activate(button,index){
  if(active===button)return
  active?.setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  active=button
  skill({index,name:button.textContent})
 }
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
 function rotate(items,canvasId,delay,select,extra=null){
 let timer,hovered=null,focused=null,inView=false,position=0
 function show(index){
  position=index
  select(items[index],index)
 }
 function schedule(){
  clearTimeout(timer)
  if(!inView||document.hidden||motionPreference.matches||hovered||focused)return
  timer=setTimeout(()=>{
   show((position+1)%items.length)
   schedule()
  },delay)
 }
 function bind(button,index){
  const choose=()=>{show(index);schedule()}
  button.addEventListener('pointerenter',e=>{
   if(e.pointerType==='touch')return
   hovered=button
   choose()
  })
  const leave=()=>{
   if(hovered!==button)return
   hovered=null
   if(focused)show(focused===extra?0:items.indexOf(focused))
   schedule()
  }
  button.addEventListener('pointerleave',leave)
  button.addEventListener('pointercancel',leave)
  button.addEventListener('focus',()=>{
   if(button.matches(':focus-visible'))focused=button
   choose()
  })
  button.addEventListener('blur',()=>{focused=null;schedule()})
  button.addEventListener('pointerdown',()=>{focused=null;choose()})
  button.addEventListener('click',choose)
 }
 items.forEach(bind)
 if(extra)bind(extra,0)
 show(0)
 document.addEventListener('visibilitychange',schedule)
 motionPreference.addEventListener?.('change',schedule)
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   inView=entry.isIntersecting&&entry.intersectionRatio>=.35
   schedule()
  },{threshold:[0,.35]}).observe(document.getElementById(canvasId))
 }else{
  inView=true
  schedule()
 }

 }
 rotate(buttons,'skill-mark',1000,activate)
 if(typeof contactMarks==='undefined')return
 const contact=display('contact-mark',contactMarks,true)
 const links=[...document.querySelectorAll('#contact .actions a')]
 function highlight(index){
  links.forEach((link,i)=>link.classList.toggle('lit',i===index))
  contact({index})
 }
 rotate([links[0],links[2],links[1]],'contact-mark',1000,
  link=>highlight(links.indexOf(link)),document.getElementById('copy'))
})()
