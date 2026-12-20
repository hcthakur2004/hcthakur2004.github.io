(()=>{
 const $=id=>document.getElementById(id)
 const panels=[...document.querySelectorAll('.walkthrough')]
 const focusPanel=panel=>{
   panels.forEach(other=>{if(other!==panel)other.open=false})
   panel.open=true
   requestAnimationFrame(()=>panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}))
 }
 for(const panel of panels){
   panel.querySelector('summary').addEventListener('click',e=>{
     if(panel.open)return
     e.preventDefault()
     focusPanel(panel)
   })
 }
 function linkedPanel(){
   const panel=panels.find(p=>'#'+p.querySelector('.lab').id===location.hash)
   if(panel)focusPanel(panel)
 }
 addEventListener('hashchange',linkedPanel)
 linkedPanel()

 const profiles=[
  {brief:'Carriers retry delivery updates when connections drop. Some events arrive twice or out of order.',topic:'shipment events',key:'tracking number and event ID',metric:'on-time delivery rate'},
  {brief:'Schools send nightly attendance files. Student IDs repeat across districts and some schools resend corrected files.',topic:'attendance records',key:'district, student and date',metric:'daily attendance rate'}
 ]
 const company=$('company'),role=$('role')
 const drafts=new Map(),checked=new Map()
 let current
 function research(){
   if(current && !$('kit').hidden)drafts.set(current,$('question').value)
   current=company.value+' · '+role.value
   $('brief').textContent=profiles[company.selectedIndex].brief
   $('kit').hidden=true
   $('build').hidden=false
 }
 company.onchange=role.onchange=research
 research()
 $('build').onclick=()=>{
   const {topic,key,metric}=profiles[company.selectedIndex]
   const data=role.selectedIndex===1
   const question=data?'How would you reconcile repeated '+topic+' before reporting the '+metric+'?':'How would you design an API that accepts '+topic+' safely on retries?'
   const tasks=data?['Define the grain of each row using '+key+'.','Write a query to flag duplicate and conflicting rows.','Recalculate the '+metric+' from raw inputs and explain mismatches.']:
    ['Design a request schema for '+topic+'.','Use '+key+' to detect retries. Test conflicting payloads.','Walk through a failed write and explain how to recover it.']
   $('question').value=drafts.get(current)??question
   if(!checked.has(current))checked.set(current,new Set())
   const done=checked.get(current)
   const updateCount=()=>{$('completion').textContent=done.size+' of 3 days complete'}
   $('days').replaceChildren(...tasks.map((text,i)=>{
     const label=document.createElement('label'),box=document.createElement('input')
     box.type='checkbox'
     box.checked=done.has(i)
     box.onchange=()=>{if(box.checked)done.add(i);else done.delete(i);updateCount()}
     label.append(box,'Day '+(i+1)+' · '+text)
     return label
   }))
   updateCount()
   $('kit').hidden=false
   $('build').hidden=true
   $('question').focus({preventScroll:true})
 }
 const start=$('start'),end=$('end'),play=$('play')
 const bars=Array.from({length:29},(_,i)=>{
   const line=document.createElementNS('http://www.w3.org/2000/svg','rect')
   line.setAttribute('x',i*5+3);line.setAttribute('width',3);line.setAttribute('rx',1.5)
   $('signal').append(line)
   return line
 })
 let position=0,animation=null
 function render(t){
   position=t
   $('head').style.left=t/15*100+'%'
   $('timecode').textContent='00:'+Math.floor(t).toString().padStart(2,'0')
   bars.forEach((line,i)=>{
     const height=4+76*Math.sin(i*.46+t*2.3)**2*Math.sin((i+1)*Math.PI/30)**.7
     line.setAttribute('height',height)
     line.setAttribute('y',48-height/2)
   })
 }
 function pause(){
   if(animation!==null)cancelAnimationFrame(animation)
   animation=null
   play.textContent='Play cut'
 }
 function trim(e){
   pause()
   if(+start.value>=+end.value){
     if(e?.target===start)end.value=+start.value+1
     else start.value=+end.value-1
   }
   const duration=end.value-start.value
   $('startTime').textContent=start.value+'s'
   $('endTime').textContent=end.value+'s'
   $('duration').textContent=duration+'s · 9:16'
   $('selection').style.left=start.value/15*100+'%'
   $('selection').style.width=duration/15*100+'%'
   render(+start.value)
 }
 start.oninput=end.oninput=trim
 $('caption').oninput=()=>$('subtitle').textContent=$('caption').value
 $('caption').oninput()
 trim()
 play.onclick=()=>{
   if(animation!==null){pause();return}
   if(position>=+end.value)position=+start.value
   const origin=performance.now()-position*1000
   play.textContent='Pause'
   function tick(now){
     render(Math.min(+end.value,(now-origin)/1000))
     if(position>=+end.value){pause();play.textContent='Replay cut'}
     else animation=requestAnimationFrame(tick)
   }
   animation=requestAnimationFrame(tick)
 }
 panels[1].addEventListener('toggle',()=>{if(!panels[1].open)pause()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

 const notes=[
   {term:'momentum',text:'Linear momentum equals mass times velocity. For positive motion along one axis, p = mv.',calc:(m,v)=>'p = '+m+' × '+v+' = '+m*v+' kg·m/s'},
   {term:'force',text:'For a body of constant mass, the net force equals its mass times its acceleration. F = ma.',calc:(m,a)=>'F = '+m+' × '+a+' = '+m*a+' N'},
   {term:'kinetic energy',text:'Translational kinetic energy is one half of the mass times the square of the speed. K = ½mv².',calc:(m,v)=>'K = ½ × '+m+' × '+v+'² = '+(.5*m*v*v)+' J'}
 ]
 const problem=$('problem'),mass=$('mass'),quantity=$('quantity')
 function solve(){
   const note=notes.find(n=>problem.value.toLowerCase().includes(n.term))
   $('equation').textContent=note.calc(+mass.value,+quantity.value)
   $('citation').textContent='Sample mechanics note '+(notes.indexOf(note)+1)+' · '+note.term
   $('passage').textContent=note.text
   $('answer').hidden=false
   $('solve').hidden=true
 }
 function source(show){
   $('source').hidden=!show
   $('reveal').setAttribute('aria-expanded',String(show))
   $('reveal').textContent=show?'Hide source':'Show source'
 }
 function update(){
   $('massValue').textContent=mass.value+' kg'
   $('variable').textContent=['Acceleration','Speed','Velocity'][problem.selectedIndex]
   $('value').textContent=quantity.value+(problem.selectedIndex===0?' m/s²':' m/s')
   if(!$('answer').hidden)solve()
 }
 problem.onchange=()=>{source(false);update()}
 mass.oninput=quantity.oninput=update
 $('solve').onclick=solve
 $('reveal').onclick=()=>source($('source').hidden)
 update()
})()
