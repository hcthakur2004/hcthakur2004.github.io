(()=>{
 const $=id=>document.getElementById(id)
 const repos=[
  ['OpenLineage','OpenLineage/OpenLineage',[4696,4679,4656,4627,4624,4586,4561,4509,4503,4489]],
  ['Apicurio Registry','Apicurio/apicurio-registry',[9157,8993,8717]],
  ['KubeVela','kubevela/kubevela',[7269]],
  ['krkn-ai','krkn-chaos/krkn-ai',[395]],
  ['CNCF Mentoring','cncf/mentoring',[1835]],
  ['DevTrack','Priyanshu-byte-coder/devtrack',[4290]]
 ]
 const pass=(title,detail)=>[title,detail,true]
 const warn=(title,detail)=>[title,detail,false]
 function encoding(sample){
  const ascii=/^[\x00-\x7F]*$/.test(sample)
  return [ascii?pass('ASCII read succeeds',sample):warn('Decoding fails','ASCII cannot read these UTF-8 bytes.'),pass('UTF-8 read succeeds',sample)]
 }
 // Selectors use small, local examples of the behavior changed in each patch.
 const catalog={
  4679:['Preserve database ports','Removing login details also removed the port. Two databases on the same host could look identical.','I rebuilt the address with its port and added brackets around IPv6 hosts.','PostgreSQL address',['localhost:5432','localhost:5433','[::1]:5432','localhost'],host=>{
   const name=host.startsWith('[')?'::1':host.split(':')[0]
   return [[name===host?'Address preserved':'Address changed','postgresql://'+name+'/db',name===host],pass('Address preserved','postgresql://'+host+'/db')]
  }],
  4656:['Open local file URIs','The file transport passed URI text straight to the filesystem. A local file URI could fail even when the file existed.','I converted file URIs to local paths before opening them, while leaving ordinary paths alone.','Sample path on Linux',['file:///tmp/run.json','file://localhost/tmp/job%20log.json','/tmp/run.json'],path=>{
   const uri=path.startsWith('file:')
   return [[uri?'URI treated as a filename':'Plain path',path,!uri],pass('Local path',uri?decodeURIComponent(new URL(path).pathname):path)]
  }],
  4627:['Reuse a nested lookup path','The first lookup consumed the list of keys, leaving nothing for the next call.','I iterated over the keys without reversing or removing them.','Lookup path',['first.second.third','first.second','first'],path=>{
   const keys=path.split('.'),record={first:{second:{third:42}}}
   const value=JSON.stringify(keys.reduce((v,k)=>v[k],record))
   return [warn('Keys consumed','Value · '+value+'\nKeys left · []'),pass('Ready to reuse','Value · '+value+'\nKeys left · '+JSON.stringify(keys))]
  }],
  4624:['Handle a missing command option value','A trailing target flag made the parser read past the end of the argument list.','I checked for a following argument before reading it. This example uses prod as its fallback.','dbt command',['dbt run --target','dbt run --target dev','dbt run'],cmd=>{
   const args=cmd.split(' '),at=args.indexOf('--target')
   const result=pass(at<0||!args[at+1]?'Default target':'Selected target',at<0?'prod':args[at+1]||'prod')
   return [at===args.length-1?warn('IndexError','Missing value after --target'):result,result]
  }],
  4586:['Isolate Datadog configuration defaults','Two clients shared the same default dictionaries. Editing one could silently change the other.','I used factories to create independent retry and async settings for every client.','Change client A',['Retry total to 1','Retry total to 8','Disable dbt async'],(_,i)=>{
   const value=['1','8','false'][i]
   return [warn('Shared setting','A · '+value+'\nB · '+value),pass('Independent settings','A · '+value+'\nB · '+(i===2?'true':'5'))]
  }],
  4561:['Recognize pull request head refs','The GitHub Actions detector recognized merge refs but missed the head form.','I extended the ref pattern to match both endings without counting ordinary branches.','GitHub ref',['refs/pull/42/head','refs/pull/42/merge','refs/heads/main'],ref=>{
   const read=pattern=>ref.match(pattern)?.[1]
   const old=read(/^refs\/pull\/(\d+)\/merge/),next=read(/^refs\/pull\/(\d+)\/(?:merge|head)/)
   const result=id=>pass(id?'PR detected':'Branch','PR number · '+(id||'none'))
   return [!old&&next?warn('PR missed','PR number · none'):result(old),result(next)]
  }],
  4509:['Read Python configuration as UTF-8','Reading a UTF-8 YAML file depended on the host’s default encoding. Try an ASCII-only host.','I explicitly selected UTF-8 when opening the Python client configuration file.','YAML entry',['metadata: café','team: शिक्षा','team: data'],encoding],
  4503:['Read dbt files consistently','A machine with an ASCII default could fail on non-English characters in dbt files.','I specified UTF-8 for dbt file reads and log handling. Try a sample file on an ASCII-only host.','dbt file content',['Log · résumé complete','Project · données','Log · job complete'],value=>encoding(value.split(' · ')[1])],
  4489:['Handle missing dbt node IDs','A NodeFinished event can lack a unique ID. Calling a string method on that missing value raised an exception.','I added an early return for a missing ID and tested valid and unknown prefixes.','NodeFinished ID',['Missing ID','model.project.orders','seed.project.cities','source.project.raw'],(value,i)=>{
   const type=['None','MODEL','SEED','None'][i],result=pass(type==='None'?'No job type':'Job type',type)
   return [i?result:warn('AttributeError','None has no startswith method'),result]
  }],
  9157:['Validate required MCP tool fields','A tool definition could be detected just because two keys existed, even if the values had the wrong types.','I required a nonblank string for the name and a JSON object for the input schema.','Sample tool definition',['{"name":"","inputSchema":{}}','{"name":"list","inputSchema":null}','{"name":42,"inputSchema":{}}','{"name":"list","inputSchema":{}}'],value=>{
   const obj=JSON.parse(value)
   const name=typeof obj.name==='string'&&obj.name.trim()
   const valid=!!(name&&obj.inputSchema&&typeof obj.inputSchema==='object'&&!Array.isArray(obj.inputSchema))
   return [[valid?'Tool detected':'False positive','Both keys present',valid],pass(valid?'Tool detected':'Invalid tool rejected',valid?'Valid name and schema':name?'Expected schema object':'Expected nonblank name')]
  }],
  8717:['Bind version IDs as numbers','Version search sent numeric IDs to SQL as text. Strict databases can reject this type mismatch.','I bound globalId and contentId as numbers while keeping string filters unchanged.','Version filter',['globalId = 42','contentId = 702','version = 3','state = ENABLED'],filter=>{
   const [field,v]=filter.split(' = '),numeric=['globalId','contentId'].includes(field)
   const text='String · '+JSON.stringify(v)
   return [[numeric?'Type mismatch':'Correct type',text,!numeric],pass('Correct type',numeric?'Number · '+Number(v):text)]
  }],
  395:['Allow partial Elasticsearch settings','Parameter substitution assumed optional configuration keys existed whenever a server was supplied.','I processed only the fields that were present so missing options could inherit model defaults.','With ES_HOST set to example.com',['Server only','Server and enable','Server, enable and verify_certs'],(_,i)=>{
   const key=['enable','verify_certs','port'][i]
   return [warn('Missing key',key),pass('Configuration loaded','https://example.com\nEnabled · '+(i>0)+'\nVerify certificates · true\nPort · 9200')]
  }],
  1835:['Remove an empty project listing','The March–May 2026 LFX mentorship page had an empty Fluid heading. It looked like a proposed project with no description.','I removed the empty heading and extra blank lines from the project ideas document.','Document view',['Rendered outline','Markdown source'],(_,i)=>{
   const heading=(i?'## ':'')+'Proposed Project ideas'
   return [warn('Empty entry',heading+'\n\n'+(i?'### ':'')+'Fluid'),pass('Placeholder removed',heading)]
  }],
  4290:['Keep partial Project Tutor results','The overview and interview questions loaded together. A single failed request discarded the other result.','I used Promise.allSettled to keep successful responses and open the questions tab if the overview failed.','Simulated responses',['Questions rate limited','Overview unavailable','Both succeed','Both fail'],(_,i)=>{
   const both=pass('Both available','Overview · ready\nQuestions · ready')
   if(i===2)return [both,both]
   const none=warn('No results','Only the error is shown')
   return [none,i===3?warn('Both requests failed','No successful result to display'):pass('Partial results kept',i===0?'Overview visible\nQuestions · 429':'Questions tab open\nOverview · error')]
  }]
 }
 const root=$('contributions')
 const groups=[]
 function expand(group){
  root.dispatchEvent(new CustomEvent('repository',{detail:{
   index:groups.indexOf(group),name:group?.button.firstElementChild.textContent
  }}))
  for(const item of groups){
   item.body.hidden=item!==group
   item.button.setAttribute('aria-expanded',String(item===group))
  }
 }
 for(const [name,repo,ids] of repos){
  const button=document.createElement('button'),body=document.createElement('div')
  button.className='repo'
  body.id='group-'+ids[0]
  button.setAttribute('aria-controls',body.id)
  button.innerHTML='<span>'+name+'</span><span>'+ids.length+' merged '+(ids.length===1?'PR':'PRs')+'</span>'
  const group={button,body}
  groups.push(group)
  button.onclick=()=>{
   const opening=body.hidden
   expand(opening?group:null)
   if(opening&&button.getBoundingClientRect().top<(innerWidth<=900?245:90))
    button.scrollIntoView({block:'start',behavior:'instant'})
  }
  root.append(button,body)
  for(const id of ids){
   const existing=$('pr-'+id)
   if(existing){
    existing.querySelector('summary span').textContent='#'+id
    body.append(existing)
    continue
   }
   const [title,problem,fix,label,options,run]=catalog[id]
   const card=document.createElement('details')
   card.id='pr-'+id
   card.innerHTML='<summary><span>#'+id+'</span>'+title+'</summary><div class="lab"><small>'+name+' · #'+id+'</small><h3>'+title+'</h3><p>'+problem+'</p><label>'+label+'<select></select></label><div class="compare" aria-live="polite"></div><p><b>My change</b> '+fix+'</p><a class="btn" href="https://github.com/'+repo+'/pull/'+id+'" target="_blank" rel="noopener">View PR on GitHub</a></div>'
   body.append(card)
   const select=card.querySelector('select')
   for(const option of options)select.add(new Option(option,option))
   select.onchange=()=>compare(card.id,...run(select.value,select.selectedIndex))
   select.onchange()
  }
 }
 expand(null)
 const cards=[...$('contributions').querySelectorAll('details')]
 function open(panel){
  expand(groups.find(g=>g.body===panel.parentElement))
  for(const other of cards)other.open=other===panel
  requestAnimationFrame(()=>panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}))
 }
 for(const panel of cards){
  panel.querySelector('summary').addEventListener('click',e=>{
   if(!panel.open){e.preventDefault();open(panel)}
  })
 }
 function link(){
  const panel=cards.find(c=>location.hash==='#'+c.id)
  if(panel)open(panel)
 }
 addEventListener('hashchange',link)
 link()

 // Local models of the changed behavior. User input is rendered only as text.
 function compare(id,before,after){
  $(id).querySelector('.compare').replaceChildren(...[before,after].map(([heading,body,ok],i)=>{
   const col=document.createElement('div'),title=document.createElement('small')
   const status=document.createElement('strong'),text=document.createElement('code')
   title.textContent=i?'After':'Before'
   status.textContent=heading
   text.textContent=body
   col.className=ok?'pass':'issue'
   col.append(title,status,text)
   return col
  }))
 }
 function transport(){
  const initial=Number($('level').value),failure=$('event-case').value
  function run(fixed){
   let level=0
   try{
    if(failure!=='success')throw Error(failure)
    if(!fixed)level=initial
   }catch{
    // Keep the simulated failure visible in the trace.
   }finally{
    if(fixed)level=initial
   }
   const ok=level===initial
   const action={send:'Send failed',prepare:'Preparation failed',success:'Sent'}[failure]
   return [!ok?'Debugging left off':fixed||failure==='success'?'Level restored':'Already off',
    'Start '+initial+' → mute 0\n'+action+'\nNext request · '+level,ok]
  }
  compare('pr-4696',run(false),run(true))
 }
 function serialization(){
  const scenario=$('json-case').value,expected={targetField:'newField'}
  const json=JSON.stringify(scenario==='nested'?{additionalProperties:expected}:expected)
  $('payload').textContent=json
  const flat=json===JSON.stringify(expected)
  const read=scenario==='missing'?{}:JSON.parse(json)
  const returned=read.targetField===expected.targetField
  compare('pr-8993',['No dedicated check','This exact round trip was not asserted.',false],
   [!flat?'Wrapper detected':!returned?'Lost value detected':'Both checks pass',
    'JSON shape · '+(flat?'pass':'fail')+'\nRead back · '+(!flat?'stopped':returned?'newField':'missing'),flat&&returned])
 }
 function parse(){
  const arg='GoProxy='+$('proxy').value
  $('argument').textContent=arg
  const parts=arg.split('='),first=arg.indexOf('=')
  const intact=arg.slice(first+1)
  compare('pr-7269',parts.length===2?['Accepted',parts[1]||'Empty value',true]:
   ['Rejected',parts.length+' parts found\nExpected exactly 2',false],
   ['Value preserved',intact||'Empty value',true])
 }
 $('level').onchange=$('event-case').onchange=transport
 $('json-case').onchange=serialization
 $('proxy').oninput=parse
 document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{
  $('proxy').value='https://x.test'+['','?a=b','?a=b=c'][i]
  parse()
 })
 transport();serialization();parse()
})()
