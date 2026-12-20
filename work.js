(()=>{
 const $=q=>document.querySelector(q)
 const menu=$('#menu')
 function setMenu(open){
   menu.setAttribute('aria-expanded',String(open))
   menu.textContent=open?'Close':'Menu'
 }
 menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true')
 document.addEventListener('click',e=>{if(e.target!==menu)setMenu(false)})
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}
 })
 $('#copy').onclick=async()=>{
   const mail=$('#contact a[href^="mailto:"]').textContent
   try{await navigator.clipboard.writeText(mail);$('#copied').textContent='Email copied'}
   catch{$('#copied').textContent='Select and copy '+mail}
 }
 const rows=[['North','041'],['South','041'],['North','052'],['North','052']]
 const buttons=[...document.querySelectorAll('#identity .switch button')]
 function match(scoped){
   const unique=new Map(),paths=[]
   const labels=rows.map(([district,id])=>district+' · '+id)
   $('#inputs').innerHTML=rows.map(([district,id],i)=>{
     const key=scoped?district+id:id
     const duplicate=unique.has(key)
     if(!duplicate)unique.set(key,i)
     const index=unique.get(key),collision=rows[index][0]!==district
     const from=22+i*44,to=22+index*44
     paths.push('<path class="'+(collision?'collision':duplicate?'duplicate':'keep')+'" d="M0 '+from+' C100 '+from+' 100 '+to+' 200 '+to+'"/>')
     return '<div class="'+(collision?'collision':duplicate?'duplicate':'keep')+'">'+labels[i]+'</div>'
   }).join('')
   $('#routes').innerHTML=paths.join('')
   const retained=new Set(unique.values())
   $('#outputs').innerHTML=labels.map((name,i)=>'<div class="'+(retained.has(i)?'keep':'empty')+'">'+(retained.has(i)?name:i===1?'Lost':'Duplicate')+'</div>').join('')
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(scoped))))
   $('#result').innerHTML='<strong>'+unique.size+' of 3 students retained</strong> '+(scoped?'Both 041 records stay separate. Only the repeated North 052 row is removed.':'South 041 merges into North 041. Try District + ID to keep both students.')
 }
 buttons.forEach((b,i)=>b.onclick=()=>match(i===1))
 match(false)
})()

;(()=>{
 const root=document.querySelector('#matching')
 // Each example is isolated from production and uses only the values below.
 const demos=[
  ['reconcile','Import verification','Can the totals hide an error?',
   'I recomputed enrollment and attendance from the source files independently. Compare two ways to check a load where two students’ counts were swapped.',
   ['Totals only','Check each row'],['Source days','Loaded days'],
   ['A · 18','B · 16','C · 20','D · 19'],
   mode=>{
    const raw=[18,16,20,19],db=[16,18,20,19]
    const mismatch=raw.map((x,i)=>x!==db[i])
    return [db.map((x,i)=>'ABCD'[i]+' · '+x),mode?mismatch:[],
      mode?mismatch.filter(Boolean).length+' records differ':'Both totals equal '+raw.reduce((a,b)=>a+b),
      mode?'A lost two days and B gained two. Row checks catch both errors.':'A total alone misses the swap. Check each row to find it.']
   }],
  ['insights','Insight Studio · Assessment history','Which assessment is the latest?',
   'I replaced ten ways of identifying the most recent assessment with one tested rule. Here an older result arrives late. Compare the two dates.',
   ['Upload date','Test date'],['Taken','Uploaded'],
   ['Mar 03 · 68%','Mar 11 · 75%','Mar 18 · 82%','Mar 25 · 89%'],
   mode=>[['Mar 04','Mar 29','Mar 19','Mar 26'],mode?[]:[false,true],
    mode?'Latest test · 89%':'Latest upload · 75%',
    mode?'The March 25 test is the most recent assessment, even though another score arrived later.':'The March 11 result arrived on March 29. Using upload time makes an older score look current.',mode?3:1]],
  ['analytics','Analytics V3 · Metric validation','Which students count toward attendance?',
   'I tested 80 dashboard scenarios against more than 40 PostgreSQL tables and seven database functions. This example shows how an incorrect denominator changes a report.',
   ['All records','Enrolled only'],['Roster','Attendance'],
   ['A · Active','B · Active','C · Active','D · Left'],
   mode=>[['Present','Present','Absent',mode?'Excluded':'Absent'],mode?[]:[false,false,false,true],
    mode?'2 of 3 · 66.7%':'2 of 4 · 50%',
    mode?'D left before the reporting date. Only the three enrolled students count.':'Including D as absent lowers the percentage for the entire class.']],
  ['rooboo','Rooboo AI · Session recovery','What survives a closed session?',
   'I built shared context, persistent attachments and versioned canvas state for Rooboo. Compare a chat-only reload with a restored teaching session.',
   ['Chat only','Restore session'],['Before closing','After reopening'],
   ['Conversation','Lesson plan','Worksheet','Canvas v3'],
   mode=>[['Restored',...Array(3).fill(mode?'Restored':'Missing')],mode?[]:[false,true,true,true],
    mode?'4 of 4 items restored':'Only the conversation returns',
    mode?'The teacher can continue editing the saved plan with the worksheet attached.':'The messages survive, but the working materials have to be recreated.']],
  ['routing','Rooboo AI · Tool routing','Where should a request go?',
   'I built routing logic and regression tests for Rooboo. These illustrative requests show how the same conversation can require different tools.',
   ['Ask about scores','Edit a plan'],['Request','Destination'],
   ['Find scores','Revise plan','Read file','Recall chat'],
   mode=>[['Analytics','Canvas','Attachment','Memory'],[],mode?'Edit the saved canvas':'Read the assessment data',
    mode?'A revision needs the current lesson plan and a new saved version.':'A score question needs data scoped to the educator’s school.',mode?1:0]],
  ['access','Database engineering · Access controls','Which records should a teacher see?',
   'I validated school access and private notes in development and staging. Change the signed-in teacher to see how school and author checks work together.',
   ['Teacher A','Teacher B'],['Record','Access'],
   ['A · Roster','A · Note by A','B · Roster','B · Note by B'],
   mode=>[Array.from({length:4},(_,i)=>Math.floor(i/2)===mode?'Visible':'Restricted'),[],
    'Only school '+(mode?'B':'A')+' is visible',
    'Each teacher is assigned to one school and can read only their own private note in this example.']],
  ['migration','Schema changes · Release checks','Should the change reach production?',
   'I manage PostgreSQL migrations across development, staging and production. In this example a new required field is missing from older rows.',
   ['Missing values','Backfill first'],['Release step','Result'],
   ['Development','Staging','Row check','Production'],
   mode=>[['Passed','Passed',mode?'Complete':'3 missing',mode?'Ready':'Blocked'],mode?[]:[false,false,true,true],
    mode?'Ready for review':'Production change paused',
    mode?'After populating the older rows, the check finds no missing values.':'The sample release stops before enforcing the new constraint.']],
  ['offboarding','District offboarding · Backup and restore','Can one district leave safely?',
   'I checked foreign keys, backups and protected records during district offboarding. All 44 production steps matched expected counts. Try a simplified preview.',
   ['Preview removal','Test restore'],['Record group','Expected state'],
   ['A · Students','A · Scores','B · Students','Shared staff'],
   mode=>[[mode?'120 restored':'120 archived',mode?'360 restored':'360 archived','95 retained','8 retained'],[],
    mode?'480 records recovered':'103 records protected',
    mode?'The backup restores A’s students and scores while the other groups remain unchanged.':'Only A’s records are selected. School B and shared staff stay in place.']],
  ['console','Staff console · Import approvals','What happens after a dry run?',
   'I built a staff console in development for import review, approval, promotion and rollback. Try approving the sample batch or returning it for corrections.',
   ['Return batch','Approve batch','Roll back'],['Workflow','State'],
   ['File review','Approval','New rows','Notification'],
   mode=>[['Complete',['Returned','Approved','Reversed'][mode],mode===1?'42 applied':'0 applied','Queued'],[],
    ['No changes applied','42 new rows in the preview','Original state restored'][mode],
    ['The reviewer requests a corrected file.','An authorized reviewer accepts the batch.','This simulates reversing the approved batch and restoring the previous state.'][mode]]],
  ['integrations','SFTP identities · Queued emails','How does a file reach staff?',
   'I built SFTP key management and queued email workflows in the staff console. This simplified example shows a paused transfer and a successful handoff.',
   ['Inactive key','Active key'],['Step','Status'],
   ['SFTP key','File transfer','Review queue','Staff email'],
   mode=>[mode?['Accepted','Received','Pending','Queued']:['Rejected','Paused','No file','Not queued'],mode?[]:[true],
   mode?'File ready for review':'Transfer paused',
   mode?'The sample file is waiting for a reviewer. The notification is queued separately.':'The inactive identity cannot submit a file. No review or notification is created.']]
 ]
 for(const [id,label,title,description,options,heads,rows,compute] of demos){
  const card=document.createElement('details')
  card.id=id
  card.innerHTML='<summary>'+label+'</summary><div class="example"><small>Interactive example · Fictional data</small><h3>'+title+'</h3><p>'+description+'</p><div class="switch" role="group" aria-label="'+title+'">'+options.map(x=>'<button>'+x+'</button>').join('')+'</div><div class="diagram"><div><small>'+heads[0]+'</small><div class="inputs"></div></div><svg preserveAspectRatio="none" viewBox="0 0 200 176" aria-hidden="true"></svg><div><small>'+heads[1]+'</small><div class="outputs"></div></div></div><div role="status" class="result"></div></div>'
  root.append(card)
  const buttons=[...card.querySelectorAll('button')]
  function show(mode){
   const [out,errors,headline,caption,focus]=compute(mode)
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))
   function tone(i){return errors[i]?'collision':focus!=null&&focus!==i?'duplicate':/Restricted|Excluded/.test(out[i])?'empty':'keep'}
   for(const [key,values] of [['inputs',rows],['outputs',out]]){
    card.querySelector('.'+key).innerHTML=values.map((v,i)=>'<div class="'+tone(i)+'">'+v+'</div>').join('')
   }
   card.querySelector('svg').innerHTML=rows.map((_,i)=>'<path class="'+tone(i)+'" d="M0 '+(22+i*44)+'h200"/>').join('')
   card.querySelector('.result').innerHTML='<strong>'+headline+'</strong>'+caption
  }
  buttons.forEach((b,i)=>b.onclick=()=>show(i))
  show(0)
 }
 const cards=[...root.querySelectorAll('details')]
 function openCard(card){
  cards.forEach(other=>{if(other!==card)other.open=false})
  card.open=true
  requestAnimationFrame(()=>card.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}))
 }
 cards.forEach(card=>card.querySelector('summary').addEventListener('click',event=>{
  if(card.open)return
  event.preventDefault()
  openCard(card)
 }))
 function deepLink(){
  const match=cards.find(card=>location.hash==='#'+card.id)
  if(match)openCard(match)
 }
 addEventListener('hashchange',deepLink)
 deepLink()
})()
