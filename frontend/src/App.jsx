import React,{useEffect,useMemo,useState}from'react';import{exportExcel,exportPDF}from'./exportUtils';import{School,LayoutDashboard,GraduationCap,Users,BookOpen,ChartNoAxesCombined,Award,Shield,Wallet,LogOut,Plus,Printer,Menu,X,RefreshCw,CalendarDays}from'lucide-react';
const API=(import.meta.env.VITE_API_BASE_URL||'http://localhost:4000').replace(/\/$/,''),CLASSES=['Form 4','Grade 11','Grade 10'],STREAMS=['North','South'],ROLES=['super_admin','principal','deputy_principal','hod','accounts_officer','bursar','storekeeper','teacher'],LABEL={super_admin:'Super Admin',principal:'Principal',deputy_principal:'Deputy Principal',accounts_officer:'Accounts Officer',bursar:'Bursar',storekeeper:'Storekeeper',hod:'Head of Department',teacher:'Teacher'},SUB={'8-4-4':['Mathematics','English','Kiswahili','Biology','Chemistry','Physics','History','Geography','CRE','Business Studies','Agriculture','Computer Studies'],CBC:['Mathematics','English','Kiswahili','Integrated Science','Social Studies','Pre-Technical Studies','Agriculture','Creative Arts','Religious Education','Life Skills']},money=n=>new Intl.NumberFormat('en-KE',{style:'currency',currency:'KES',maximumFractionDigits:0}).format(Number(n||0));
function ExportButtons({title,filename,headers,rows}){
  return <div className="toolbar">
    <button type="button" onClick={()=>exportExcel(filename+'.xlsx',title,headers,rows)}>Export Excel</button>
    <button type="button" onClick={()=>exportPDF(title,filename+'.pdf',headers,rows)}>Export PDF</button>
  </div>;
}
function App(){
const [theme,setTheme]=useState(localStorage.getItem('nyakiambi_theme')||'light');
const [showLoginPassword,setShowLoginPassword]=useState(false);
const [showInvitePassword,setShowInvitePassword]=useState(false);
const [showConfirmPassword,setShowConfirmPassword]=useState(false);
useEffect(()=>{
  document.documentElement.dataset.theme=theme;
  localStorage.setItem('nyakiambi_theme',theme);
},[theme]);

const [assignments,setAssignments]=useState([]),[teachers,setTeachers]=useState([]),[assignment,setAssignment]=useState({teacherId:'',subject:'Mathematics',className:'Form 4',stream:'North'});
const [timetables,setTimetables]=useState([]);
const [calendar,setCalendar]=useState([]),[dutyRoster,setDutyRoster]=useState([]),[dutyDate,setDutyDate]=useState(new Date().toLocaleDateString('en-CA')),[inventory,setInventory]=useState([]),[movements,setMovements]=useState([]),[stockItem,setStockItem]=useState({itemName:'',category:'food',quantity:0,unit:'pcs',condition:'good',supplier:'',notes:''}),[stockMove,setStockMove]=useState({itemId:'',movementType:'purchase',quantity:1,supplier:'',reason:''});
const [calendarEntry,setCalendarEntry]=useState({title:'',entryType:'term',startDate:'',endDate:'',description:''});
const [lesson,setLesson]=useState({teacherId:'',subject:'Mathematics',className:'Form 4',stream:'North',day:'Monday',startTime:'08:00',endTime:'08:40'});

const[token,setToken]=useState(localStorage.getItem('nyakiambi_token')||''),[user,setUser]=useState(null),[page,setPage]=useState('overview'),[students,setStudents]=useState([]),[marks,setMarks]=useState([]),[team,setTeam]=useState([]),[certs,setCerts]=useState([]),[payments,setPayments]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(false),[q,setQ]=useState(''),[filter,setFilter]=useState('All'),[login,setLogin]=useState({email:'',password:''}),[student,setStudent]=useState({name:'',admission:'',className:'Form 4',stream:'North',feeBalance:0,yearEntered:new Date().getFullYear(),yearToFinish:new Date().getFullYear()+4,parentPhone:'',curriculum:'8-4-4'}),[mark,setMark]=useState({studentId:'',examName:'End Term Assessment',year:new Date().getFullYear(),term:'Term 1',curriculum:'8-4-4',subject:'Mathematics',score:0,teacherComment:''}),[invite,setInvite]=useState({email:'',role:'teacher'}),[inviteToken,setInviteToken]=useState(''),[cert,setCert]=useState({studentId:'',certificateType:'Leaving Certificate',certificateNumber:'',issueDate:new Date().toISOString().slice(0,10),academicYear:new Date().getFullYear(),remarks:''}),[payment,setPayment]=useState({studentId:'',amount:'',method:'Cash',reference:''}),
[feeStructures,setFeeStructures]=useState([]),[feeBalances,setFeeBalances]=useState({items:[],summary:{},groups:[]}),
[ledgerAccounts,setLedgerAccounts]=useState([]),[ledgerTransactions,setLedgerTransactions]=useState([]),
[trialBalance,setTrialBalance]=useState({items:[],totals:{}}),
[accountMonth,setAccountMonth]=useState(new Date().toISOString().slice(0,7)),
[feeStructure,setFeeStructure]=useState({academicYear:new Date().getFullYear(),term:'Term 1',className:'Form 4',stream:'North',feeName:'Tuition',amount:''}),
[incomeExpense,setIncomeExpense]=useState({type:'income',accountId:'',description:'',amount:'',reference:''}),
[statement,setStatement]=useState(null),[statementStudent,setStatementStudent]=useState(''),
[modal,setModal]=useState(''),[editingMark,setEditingMark]=useState(null),[reviewNote,setReviewNote]=useState('');
const [invitation,setInvitation]=useState({
  token:new URLSearchParams(window.location.search).get('invite')||'',
  fullName:'',
  password:'',
  confirmPassword:''
});
const [showInvite,setShowInvite]=useState(
  Boolean(new URLSearchParams(window.location.search).get('invite'))
);

async function api(path,opts={}){const r=await fetch(API+path,{...opts,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(opts.headers||{})}}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Request failed');return d}
const [aiOpen,setAiOpen]=useState(false),[aiMessages,setAiMessages]=useState([]),[aiInput,setAiInput]=useState(''),[aiBusy,setAiBusy]=useState(false);
async function sendAiMessage(e){
  e?.preventDefault();
  const message=aiInput.trim();
  if(!message||aiBusy)return;
  const history=aiMessages.slice(-8).map(m=>({role:m.role,text:m.text}));
  setAiMessages(old=>[...old,{role:'user',text:message}]);
  setAiInput('');
  setAiBusy(true);
  try{
    const result=await api('/api/ai/chat',{method:'POST',body:JSON.stringify({message,history})});
    setAiMessages(old=>[...old,{role:'assistant',text:result.reply}]);
  }catch(err){
    setAiMessages(old=>[...old,{role:'assistant',text:err.message}]);
  }finally{setAiBusy(false)}
}
async function load(){
if(!token||!user)return;
setLoading(true);setError('');
try{
const jobs=[
['students','/api/students'],
['marks','/api/marks'],
['timetables','/api/timetables'],
['calendar','/api/calendar'],
['dutyRoster','/api/duty-roster']
];
if(['super_admin','principal','deputy_principal'].includes(user.role))jobs.push(['certs','/api/certificates']);
if(['super_admin','accounts_officer','bursar'].includes(user.role)){
jobs.push(['payments','/api/payments'],['feeStructures','/api/fee-structures'],
['feeBalances','/api/fee-balances'],['ledgerAccounts','/api/ledger/accounts'],
['ledgerTransactions','/api/ledger/transactions'],
['trialBalance','/api/trial-balance?month='+accountMonth]);
}
if(['super_admin','principal','hod','teacher'].includes(user.role))jobs.push(['assignments','/api/teacher-assignments']);
if(['super_admin','principal','storekeeper'].includes(user.role)){
jobs.push(['inventory','/api/inventory'],['movements','/api/inventory/movements']);
}
if(['super_admin','principal','hod'].includes(user.role))jobs.push(['teachers','/api/teacher-assignments/teachers']);
if(user.role==='super_admin')jobs.push(['team','/api/team']);
const results=Object.fromEntries(await Promise.all(jobs.map(async([key,path])=>[key,await api(path)])));
setStudents(results.students.items);setMarks(results.marks.items);
if(results.certs)setCerts(results.certs.items);
if(results.payments)setPayments(results.payments.items);
if(results.feeStructures)setFeeStructures(results.feeStructures.items);
if(results.feeBalances)setFeeBalances(results.feeBalances);
if(results.ledgerAccounts)setLedgerAccounts(results.ledgerAccounts.items);
if(results.ledgerTransactions)setLedgerTransactions(results.ledgerTransactions.items);
if(results.trialBalance)setTrialBalance(results.trialBalance);
if(results.assignments)setAssignments(results.assignments.items);
if(results.timetables)setTimetables(results.timetables.items);
if(results.calendar)setCalendar(results.calendar.items);
if(results.dutyRoster)setDutyRoster(results.dutyRoster.items);
if(results.inventory)setInventory(results.inventory.items);
if(results.movements)setMovements(results.movements.items);
if(results.teachers)setTeachers(results.teachers.items);
if(results.team)setTeam(results.team.items);
}catch(e){setError(e.message)}finally{setLoading(false)}
}
useEffect(()=>{if(token)api('/api/me').then(setUser).catch(()=>{localStorage.removeItem('nyakiambi_token');setToken('')})},[]);
useEffect(()=>{if(user)load()},[user]);
async function act(fn){setError('');try{await fn();await load()}catch(e){setError(e.message)}}
async function signIn(e){e.preventDefault();try{const d=await fetch(API+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(login)}).then(async r=>{let j=await r.json();if(!r.ok)throw Error(j.error);return j});localStorage.setItem('nyakiambi_token',d.token);setToken(d.token);setUser(d.user)}catch(e){setError(e.message)}}
async function acceptInvitation(e){
  e.preventDefault();
  setError('');

  if(invitation.password!==invitation.confirmPassword){
    setError('Your passwords do not match.');
    return;
  }

  try{
    const response=await fetch(API+'/api/auth/accept-invitation',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        token:invitation.token.trim(),
        fullName:invitation.fullName.trim(),
        password:invitation.password
      })
    });

    const data=await response.json();
    if(!response.ok)throw Error(data.error||'Invitation acceptance failed.');

    localStorage.setItem('nyakiambi_token',data.token);
    window.history.replaceState({},'',window.location.pathname);
    setToken(data.token);
    setUser(data.user);
    setShowInvite(false);
    setError('');
  }catch(error){
    setError(error.message);
  }
}

function signOut(){localStorage.removeItem('nyakiambi_token');setToken('');setUser(null)}
function printDoc(title,html){let w=window.open('','_blank');if(!w)return;w.document.write(`<html><head><title>${title}</title><style>body{font-family:Arial;padding:40px;color:#173d30}h1,h2{text-align:center}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:9px;text-align:left}</style></head><body>${html}<script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close()}
const manage=['super_admin','principal','deputy_principal'].includes(user?.role),accounts=['super_admin','accounts_officer','bursar'].includes(user?.role),admin=user?.role==='super_admin',assignmentAccess=['super_admin','principal','hod'].includes(user?.role),nav=[['overview','Overview',LayoutDashboard],['students','Students',GraduationCap],['population','Population',Users],['exams','Examinations',BookOpen],['performance','Performance',ChartNoAxesCombined],...(manage?[['certificates','Certificates',Award]]:[]),...(admin?[['team','Staff & roles',Shield]]:[]),...(['super_admin','principal','hod','teacher'].includes(user?.role)?[['assignments','Teaching assignments',BookOpen]]:[]),...(['super_admin','principal','hod','teacher'].includes(user?.role)?[['timetables','Timetable',BookOpen]]:[]),...[['calendar','School calendar',CalendarDays],['duty','Teacher on duty',Users]],...(accounts?[['accounts','Accounts',Wallet]]:[]),...(['super_admin','principal','storekeeper'].includes(user?.role)?[['inventory','Inventory',Wallet]]:[])],visible=useMemo(()=>students.filter(s=>(filter==='All'||s.class_name===filter)&&`${s.full_name} ${s.admission_no} ${s.parent_phone}`.toLowerCase().includes(q.toLowerCase())),[students,filter,q]),groups=CLASSES.map(c=>({name:c,items:students.filter(s=>s.class_name===c)})),studentOpts=students.map(s=><option key={s.id} value={s.id}>{s.full_name} · {s.admission_no}</option>);
if(!token||!user)return <div className="login">
<section className="hero">
<div className="brand"><School/> NYAKIAMBI SECONDARY</div>
<small>THE SCHOOL OFFICE, REIMAGINED</small>
<h1>Run the school.<br/>Not the spreadsheets.</h1>
<p>One calm workspace for student records, class population, fees and academic performance.</p>
<footer>NYAKIAMBI SECONDARY SCHOOL · EST. FOR EXCELLENCE</footer>
</section>
<section className="loginform">
<div className="loginbox"><div className="theme-tools"><span>Appearance</span><select value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></div>
{showInvite ? <>
<small>STAFF ACCOUNT SETUP</small>
<h2>Accept your<br/>invitation.</h2>
<p>Complete your account registration using the secure token supplied by your school administrator.</p>
{error&&<div className="error">{error}</div>}
<form onSubmit={acceptInvitation}>
<input required placeholder="Invitation token" value={invitation.token}
onChange={e=>setInvitation({...invitation,token:e.target.value})}/>
<input required placeholder="Your full name" value={invitation.fullName}
onChange={e=>setInvitation({...invitation,fullName:e.target.value})}/>
<input required type={showInvitePassword?"text":"password"} minLength="12" placeholder="Create password (12+ characters)" value={invitation.password}
onChange={e=>setInvitation({...invitation,password:e.target.value})}/>
<input required type={showConfirmPassword?"text":"password"} minLength="12" placeholder="Confirm password" value={invitation.confirmPassword}
onChange={e=>setInvitation({...invitation,confirmPassword:e.target.value})}/>
<div className="password-options"><button type="button" className="password-toggle" onClick={()=>{setShowInvitePassword(v=>!v);setShowConfirmPassword(v=>!v)}}>{showInvitePassword&&showConfirmPassword?'Hide passwords':'Show passwords'}</button></div>
<button className="primary" type="submit">Complete account setup ↗</button>
</form>
<button type="button" onClick={()=>{setShowInvite(false);setError('')}}>Back to sign in</button>
</> : <>
<small>WELCOME BACK</small>
<h2>Your school,<br/>at a glance.</h2>
<p>Sign in with your authorised school account.</p>
{error&&<div className="error">{error}</div>}
<form onSubmit={signIn}>
<input type="email" required placeholder="School email" value={login.email}
onChange={e=>setLogin({...login,email:e.target.value})}/>
<input type={showLoginPassword?"text":"password"} required placeholder="Password" value={login.password}
onChange={e=>setLogin({...login,password:e.target.value})}/>
<div className="password-options"><button type="button" className="password-toggle" onClick={()=>setShowLoginPassword(v=>!v)}>{showLoginPassword?'Hide password':'Show password'}</button></div>
<button className="primary">Sign in to workspace ↗</button>
</form>
<button type="button" onClick={()=>{setShowInvite(true);setError('')}}>Have an invitation token? Accept invitation</button>
<small className="muted">Secure access for authorised school staff</small>
</>}
</div>
</section>
</div>;
const title=nav.find(x=>x[0]===page)?.[1]||'Overview';
const classStats=CLASSES.map(name=>({name,north:students.filter(s=>s.class_name===name&&s.stream==='North').length,south:students.filter(s=>s.class_name===name&&s.stream==='South').length,total:students.filter(s=>s.class_name===name).length}));
const maxClassCount=Math.max(1,...classStats.map(x=>x.total));
const streamTotals={north:students.filter(s=>s.stream==='North').length,south:students.filter(s=>s.stream==='South').length};
const publishedMarks=marks.filter(m=>m.workflow_status==='published');
const subjectStats=[...new Set(publishedMarks.map(m=>m.subject))].map(subject=>{const entries=publishedMarks.filter(m=>m.subject===subject),average=entries.reduce((sum,m)=>sum+Number(m.score||0),0)/entries.length;return{subject,average,entries:entries.length}}).sort((a,b)=>b.average-a.average).slice(0,6);
async function saveStockItem(e){
  e.preventDefault();
  await act(()=>api('/api/inventory',{method:'POST',body:JSON.stringify(stockItem)}));
  setStockItem({itemName:'',category:'food',quantity:0,unit:'pcs',condition:'good',supplier:'',notes:''});
}
async function saveStockMovement(e){
  e.preventDefault();
  await act(()=>api('/api/inventory/'+stockMove.itemId+'/movements',{method:'POST',body:JSON.stringify(stockMove)}));
}
async function saveDuty(e){
  e.preventDefault();
  await act(()=>api('/api/duty-roster',{method:'POST',body:JSON.stringify({dutyDate})}));
}

async function saveCalendarEntry(e){
  e.preventDefault();
  await act(async()=>{
    await api('/api/calendar',{method:'POST',body:JSON.stringify(calendarEntry)});
    setCalendarEntry({title:'',entryType:'term',startDate:'',endDate:'',description:''});
  });
}
async function saveLesson(e){
  e.preventDefault();
  await act(async()=>{
    await api('/api/timetables',{method:'POST',body:JSON.stringify(lesson)});
  });
}
async function saveAssignment(e){
e.preventDefault();
await act(async()=>{
await api('/api/teacher-assignments',{method:'POST',body:JSON.stringify(assignment)});
});
}
async function saveStudent(e){e.preventDefault();await act(async()=>{await api('/api/students',{method:'POST',body:JSON.stringify(student)});setModal('')})}
async function saveMark(e){
e.preventDefault();
await act(async()=>{
if(editingMark){
await api('/api/marks/'+editingMark.id+'/resubmit',{method:'PATCH',body:JSON.stringify(mark)});
}else{
await api('/api/marks',{method:'POST',body:JSON.stringify(mark)});
}
setModal('');
setEditingMark(null);
setReviewNote('');
});
}
function editReturnedMark(m){
setEditingMark(m);
setMark({
studentId:String(m.student_id),
examName:m.exam_name,
year:Number(m.academic_year),
term:m.term,
curriculum:m.curriculum,
subject:m.subject,
score:Number(m.score),
teacherComment:m.teacher_comment||''
});
setModal('mark');
}
async function reviewMark(m, action){
const labels={
'hod-review':'HOD review',
'deputy-verify':'Deputy Principal verification',
'publish':'Principal publication'
};
if(!labels[action])return;
if(!window.confirm('Proceed with '+labels[action]+' for '+m.student_name+' — '+m.subject+'?'))return;
await act(()=>api('/api/marks/'+m.id+'/'+action,{method:'PATCH'}));
}
async function returnMark(m){
const note=window.prompt('Explain what the teacher must correct (at least 5 characters):');
if(note===null)return;
if(note.trim().length<5){
setError('Please provide a correction note of at least 5 characters.');
return;
}
await act(()=>api('/api/marks/'+m.id+'/return',{
method:'PATCH',
body:JSON.stringify({reviewNote:note.trim()})
}));
}
async function createInvite(e){e.preventDefault();await act(async()=>{let d=await api('/api/team/invitations',{method:'POST',body:JSON.stringify(invite)});setInviteToken(d.invitationToken);setInvite({...invite,email:''})})}
async function saveCert(e){e.preventDefault();await act(async()=>api('/api/certificates',{method:'POST',body:JSON.stringify(cert)}))}
async function savePayment(e){e.preventDefault();await act(async()=>{await api('/api/payments',{method:'POST',body:JSON.stringify(payment)});setPayment({...payment,amount:'',reference:''})})}
async function saveFeeStructure(e){
e.preventDefault();
await act(async()=>{
await api('/api/fee-structures',{method:'POST',body:JSON.stringify(feeStructure)});
setFeeStructure({...feeStructure,feeName:'',amount:''});
});
}
async function editFeeStructure(f){
const name=window.prompt('Fee description:',f.fee_name);
if(name===null)return;
const amount=window.prompt('Fee amount (KES):',f.amount);
if(amount===null)return;
await act(()=>api('/api/fee-structures/'+f.id,{method:'PUT',body:JSON.stringify({feeName:name,amount:Number(amount)})}));
}
async function applyFeeStructure(f){
if(!window.confirm('Apply '+f.fee_name+' to all students in '+f.class_name+' / '+f.stream+'?'))return;
await act(()=>api('/api/fee-structures/'+f.id+'/apply',{method:'POST'}));
}
async function saveIncomeExpense(e){
e.preventDefault();
await act(async()=>{
await api('/api/ledger/transactions',{method:'POST',body:JSON.stringify(incomeExpense)});
setIncomeExpense({...incomeExpense,description:'',amount:'',reference:''});
});
}
async function loadStatement(id){
setStatementStudent(id);
if(!id){setStatement(null);return;}
try{setStatement(await api('/api/students/'+id+'/fee-statement'));}
catch(e){setError(e.message);}
}

return <div className="layout"><aside className="sidebar"><div className="brand"><School/> NYAKIAMBI</div><small className="muted">SCHOOL MANAGEMENT</small><nav>{nav.map(([id,label,Icon])=><button className={page===id?'active':''} onClick={()=>setPage(id)} key={id}><Icon size={17}/>{label}</button>)}</nav><div className="user"><b>{user.fullName}</b><small>{LABEL[user.role]}</small><button onClick={signOut}><LogOut size={15}/> Sign out</button></div></aside><main><header><button className="mobile" onClick={()=>document.querySelector('.sidebar').classList.toggle('open')}><Menu/></button><span>School / <b>{title}</b></span><span>{new Date().toLocaleDateString('en-KE')}</span><select className="theme-select" aria-label="Appearance" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></header><div className="content">{error&&<div className="error">{error}</div>}{loading&&<p className="muted">Loading records…</p>}
{page==='overview'&&<><div className="heading overview-heading"><div><small>NYAKIAMBI SECONDARY SCHOOL</small><h1>School overview</h1><p>Your school's enrolment, finances and academic activity at a glance.</p></div><button onClick={load}><RefreshCw size={15}/> Refresh data</button></div><div className="stats"><article className="stat-card stat-students"><span className="stat-icon"><GraduationCap size={19}/></span><small>Students enrolled</small><strong>{students.length}</strong><span className="stat-foot">Across 3 learning levels</span></article><article className="stat-card stat-fees"><span className="stat-icon"><Wallet size={19}/></span><small>Outstanding fees</small><strong>{money(students.reduce((a,s)=>a+Number(s.fee_balance),0))}</strong><span className="stat-foot">Total recorded balances</span></article><article className="stat-card stat-exams"><span className="stat-icon"><BookOpen size={19}/></span><small>Exam entries</small><strong>{marks.length}</strong><span className="stat-foot">Marks recorded</span></article><article className="stat-card stat-streams"><span className="stat-icon"><Users size={19}/></span><small>Active streams</small><strong>2</strong><span className="stat-foot">North and South</span></article></div><div className="overview-charts"><section className="panel chart-panel"><div className="chart-heading"><div><small className="eyebrow">STUDENT POPULATION</small><h3>Enrolment by class</h3><p>Compare student numbers across North and South streams.</p></div><span className="chart-total">{students.length} <small>students</small></span></div><div className="enrolment-chart">{classStats.map(g=><div className="enrolment-column" key={g.name}><div className="stack-track"><div className="stack-bar" style={{height:(g.total/maxClassCount*100)+'%'}}><span className="stack-north" style={{height:(g.total?g.north/g.total*100:0)+'%'}} title={'North: '+g.north}></span><span className="stack-south" style={{height:(g.total?g.south/g.total*100:0)+'%'}} title={'South: '+g.south}></span></div></div><b>{g.name}</b><small>{g.total} students</small></div>)}</div><div className="chart-legend"><span><i className="legend-north"></i>North ({streamTotals.north})</span><span><i className="legend-south"></i>South ({streamTotals.south})</span></div>{!students.length&&<p className="chart-empty">Student enrolment will appear here when records are added.</p>}</section><section className="panel chart-panel"><div className="chart-heading"><div><small className="eyebrow">ACADEMIC RESULTS</small><h3>Subject performance</h3><p>Average score from recorded examination marks.</p></div><span className="chart-total">{marks.length} <small>entries</small></span></div>{subjectStats.length?<div className="performance-bars">{subjectStats.map(item=><div className="performance-row" key={item.subject}><div className="performance-label"><b>{item.subject}</b><span>{item.average.toFixed(1)}%</span></div><div className="performance-track"><span style={{width:Math.max(0,Math.min(100,item.average))+'%'}}></span></div><small>{item.entries} {item.entries===1?'entry':'entries'}</small></div>)}</div>:<div className="chart-empty performance-empty"><ChartNoAxesCombined size={30}/><b>No examination data yet</b><span>Subject averages will appear after teachers enter marks.</span></div>}</section></div><section className="panel structure-panel"><div className="chart-heading"><div><small className="eyebrow">SCHOOL STRUCTURE</small><h3>Class distribution</h3><p>Student totals for each level and stream.</p></div></div><div className="classgrid">{classStats.map(g=><div key={g.name}><div className="class-card-top"><b>{g.name}</b><strong>{g.total}</strong></div><div className="class-mini-track"><span className="mini-north" style={{width:(g.total?g.north/g.total*100:0)+'%'}}></span><span className="mini-south" style={{width:(g.total?g.south/g.total*100:0)+'%'}}></span></div><small>North {g.north} <span>·</span> South {g.south}</small></div>)}</div></section></>}{page==='students'&&<><div className="heading"><div><small>STUDENT RECORDS</small><h1>Students</h1></div>{manage&&<button className="primary" onClick={()=>setModal('student')}><Plus size={15}/> Add student</button>}</div><div className="toolbar"><input placeholder="Search students…" value={q} onChange={e=>setQ(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{CLASSES.map(c=><option key={c}>{c}</option>)}</select></div><ExportButtons title="Students" filename="students-register" headers={['Student','Admission','Class','Stream','Curriculum','Fee balance','Parent phone']} rows={visible.map(x=>({'Student':x.full_name,'Admission':x.admission_no,'Class':x.class_name,'Stream':x.stream,'Curriculum':x.curriculum,'Fee balance':money(x.fee_balance),'Parent phone':x.parent_phone}))}/><Table heads={['Student','Admission','Class / Stream','Curriculum','Fee balance','Parent phone']} rows={visible.map(s=>[s.full_name,s.admission_no,s.class_name+' / '+s.stream,s.curriculum,money(s.fee_balance),s.parent_phone])}/></>}
{page==='population'&&<><div className="heading"><h1>Population by class</h1><ExportButtons title="Population register" filename="population-register" headers={['Class','Name','Admission','Stream','Parent phone']} rows={groups.flatMap(g=>g.items.map(x=>({'Class':g.name,'Name':x.full_name,'Admission':x.admission_no,'Stream':x.stream,'Parent phone':x.parent_phone})))}/><button onClick={()=>printDoc('Population','<h1>Nyakiambi Secondary School</h1>'+groups.map(g=>`<h2>${g.name}</h2><table><tr><th>Name</th><th>Admission</th><th>Stream</th><th>Parent phone</th></tr>${g.items.map(s=>`<tr><td>${s.full_name}</td><td>${s.admission_no}</td><td>${s.stream}</td><td>${s.parent_phone}</td></tr>`).join('')}</table>`).join(''))}><Printer size={15}/> Print register</button></div>{groups.map(g=><div className="panel" key={g.name}><h3>{g.name} · {g.items.length} students</h3><Table heads={['Name','Admission','Stream','Parent phone']} rows={g.items.map(s=>[s.full_name,s.admission_no,s.stream,s.parent_phone])}/></div>)}</>}
{page==='exams'&&<>
<div className="heading"><div><small>ACADEMIC ASSESSMENT</small><h1>Examinations</h1><p>Review, verify and publish examination results.</p></div>
{user.role==='teacher'&&<button className="primary" onClick={()=>{setEditingMark(null);setMark({studentId:'',examName:'End Term Assessment',year:new Date().getFullYear(),term:'Term 1',curriculum:'8-4-4',subject:'Mathematics',score:0,teacherComment:''});setModal('mark')}}><Plus/> Enter marks</button>}
</div>
<ExportButtons title="Examination marks" filename="examination-marks" headers={['Student','Class','Stream','Exam','Subject','Curriculum','Score','Term','Year','Status','Review note']} rows={marks.map(m=>({'Student':m.student_name,'Class':m.class_name,'Stream':m.stream,'Exam':m.exam_name,'Subject':m.subject,'Curriculum':m.curriculum,'Score':m.score+'%','Term':m.term,'Year':m.academic_year,'Status':m.workflow_status,'Review note':m.review_note||''}))}/><Table heads={['Student','Class / Stream','Exam','Subject','Curriculum','Score','Term','Status','Review note','Actions']} rows={marks.map(m=>{
const labels={submitted:'Awaiting HOD',hod_reviewed:'Awaiting Deputy Principal',deputy_verified:'Awaiting Principal',returned:'Returned for correction',published:'Published'};
let actions=[];
if(user.role==='hod'&&m.workflow_status==='submitted')actions=[<button onClick={()=>reviewMark(m,'hod-review')}>Review</button>,<button onClick={()=>returnMark(m)}>Return</button>];
if(user.role==='deputy_principal'&&m.workflow_status==='hod_reviewed')actions=[<button onClick={()=>reviewMark(m,'deputy-verify')}>Verify</button>,<button onClick={()=>returnMark(m)}>Return</button>];
if(user.role==='principal'&&m.workflow_status==='deputy_verified')actions=[<button onClick={()=>reviewMark(m,'publish')}>Publish</button>,<button onClick={()=>returnMark(m)}>Return</button>];
if(user.role==='teacher'&&m.workflow_status==='returned')actions=[<button className="primary" onClick={()=>editReturnedMark(m)}>Correct & resubmit</button>];
return [m.student_name,m.class_name+' / '+m.stream,m.exam_name,m.subject,m.curriculum,m.score+'%',m.term,labels[m.workflow_status]||m.workflow_status,m.review_note||'—',actions.length?<div>{actions}</div>:'—'];
})}/>
<div className="panel"><h3>Print individual result</h3><p className="muted">Only published results appear on official reports.</p><select id="studentPrint">{studentOpts}</select><button onClick={()=>{
let id=document.getElementById('studentPrint').value;
let st=students.find(x=>String(x.id)===id);
let ms=marks.filter(x=>String(x.student_id)===id&&x.workflow_status==='published');
if(!st)return;
if(!ms.length){setError('No published results are available for this student.');return;}
printDoc('Exam report',`<h1>NYAKIAMBI SECONDARY SCHOOL</h1><h2>Examination report</h2><p>${st.full_name} · ${st.admission_no} · ${st.class_name} ${st.stream}</p><table><tr><th>Exam</th><th>Subject</th><th>Score</th><th>Term</th><th>Year</th></tr>${ms.map(m=>`<tr><td>${m.exam_name}</td><td>${m.subject}</td><td>${m.score}%</td><td>${m.term}</td><td>${m.academic_year}</td></tr>`).join('')}</table>`);
}}><Printer/> Print report</button></div>
</>}\n{page==='performance'&&<><h1>Performance by stream</h1><ExportButtons title="Published performance" filename="published-performance" headers={['Class','Stream','Exam','Subject','Score','Term','Year']} rows={marks.filter(m=>m.workflow_status==='published').map(m=>({'Class':m.class_name,'Stream':m.stream,'Exam':m.exam_name,'Subject':m.subject,'Score':m.score+'%','Term':m.term,'Year':m.academic_year}))}/>{CLASSES.flatMap(c=>STREAMS.map(st=>{let ms=marks.filter(m=>m.workflow_status==='published'&&m.class_name===c&&m.stream===st),avg=ms.length?ms.reduce((a,m)=>a+Number(m.score),0)/ms.length:0;return <div className="panel" key={c+st}><h3>{c} · {st} — {avg.toFixed(1)}% average</h3><Table heads={['Subject','Average','Entries']} rows={[...new Set(ms.map(m=>m.subject))].map(sub=>{let a=ms.filter(m=>m.subject===sub);return[sub,(a.reduce((x,m)=>x+Number(m.score),0)/a.length).toFixed(1)+'%',a.length]})}/></div>}))}</>}
{page==='assignments'&&<><h1>Teaching assignments</h1>{assignmentAccess&&<form className="panel formgrid" onSubmit={saveAssignment}><label>Teacher<select required value={assignment.teacherId} onChange={e=>setAssignment({...assignment,teacherId:e.target.value})}><option value="">Select teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label><label>Subject<select value={assignment.subject} onChange={e=>setAssignment({...assignment,subject:e.target.value})}>{[...new Set([...SUB['8-4-4'],...SUB.CBC])].map(x=><option key={x}>{x}</option>)}</select></label><label>Class<select value={assignment.className} onChange={e=>setAssignment({...assignment,className:e.target.value})}>{CLASSES.map(x=><option key={x}>{x}</option>)}</select></label><label>Stream<select value={assignment.stream} onChange={e=>setAssignment({...assignment,stream:e.target.value})}>{STREAMS.map(x=><option key={x}>{x}</option>)}</select></label><button className="primary">Assign teacher</button></form>}<Table heads={['Teacher','Subject','Class','Stream','Action']} rows={assignments.map(a=>[a.teacher_name,a.subject,a.class_name,a.stream,assignmentAccess?<button onClick={()=>act(()=>api('/api/teacher-assignments/'+a.id,{method:'DELETE'}))}>Remove</button>:'—'])}/></>}
{page==='timetables'&&<><h1>School timetable</h1>{assignmentAccess&&<form className="panel formgrid" onSubmit={saveLesson}>
<label>Teacher<select required value={lesson.teacherId} onChange={e=>setLesson({...lesson,teacherId:e.target.value})}><option value="">Select teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.full_name}</option>)}</select></label>
<label>Subject<select value={lesson.subject} onChange={e=>setLesson({...lesson,subject:e.target.value})}>{[...new Set([...SUB['8-4-4'],...SUB.CBC])].map(x=><option key={x}>{x}</option>)}</select></label>
<label>Class<select value={lesson.className} onChange={e=>setLesson({...lesson,className:e.target.value})}>{CLASSES.map(x=><option key={x}>{x}</option>)}</select></label>
<label>Stream<select value={lesson.stream} onChange={e=>setLesson({...lesson,stream:e.target.value})}>{STREAMS.map(x=><option key={x}>{x}</option>)}</select></label>
<label>Day<select value={lesson.day} onChange={e=>setLesson({...lesson,day:e.target.value})}>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map(x=><option>{x}</option>)}</select></label>
<label>Start<input required type="time" value={lesson.startTime} onChange={e=>setLesson({...lesson,startTime:e.target.value})}/></label>
<label>End<input required type="time" value={lesson.endTime} onChange={e=>setLesson({...lesson,endTime:e.target.value})}/></label>
<button className="primary">Add lesson</button></form>}
<Table heads={['Day','Time','Class','Stream','Subject','Teacher','Action']} rows={timetables.map(t=>[t.day_of_week,String(t.start_time).slice(0,5)+'–'+String(t.end_time).slice(0,5),t.class_name,t.stream,t.subject,t.teacher_name,assignmentAccess?<button onClick={()=>act(()=>api('/api/timetables/'+t.id,{method:'DELETE'}))}>Remove</button>:'—'])}/></>}
{page==='inventory'&&<><h1>School inventory</h1><ExportButtons title="School inventory" filename="school-inventory" headers={['Item','Category','Quantity','Unit','Condition','Notes']} rows={inventory.map(x=>({'Item':x.item_name,'Category':x.category,'Quantity':x.quantity,'Unit':x.unit,'Condition':x.condition,'Notes':x.notes||''}))}/><ExportButtons title="Stock movement history" filename="stock-movements" headers={['Date','Item','Movement','Quantity','Supplier','Reason','Recorded by']} rows={movements.map(m=>({'Date':String(m.movement_date).slice(0,10),'Item':m.item_name,'Movement':m.movement_type,'Quantity':m.quantity,'Supplier':m.supplier||'','Reason':m.reason||'','Recorded by':m.recorded_by_name||''}))}/>
<p>Record purchases, issue items and monitor available stock.</p>
<form className="panel formrow" onSubmit={saveStockItem}>
<h3>Add new stock item</h3>
<input placeholder="Item name" required value={stockItem.itemName} onChange={e=>setStockItem({...stockItem,itemName:e.target.value})}/>
<select value={stockItem.category} onChange={e=>setStockItem({...stockItem,category:e.target.value})}><option value="food">Food</option><option value="stationery">Stationery</option><option value="furniture">Furniture</option><option value="equipment">Equipment</option><option value="other">Other</option></select>
<input type="number" min="0" required placeholder="Opening quantity" value={stockItem.quantity} onChange={e=>setStockItem({...stockItem,quantity:Number(e.target.value)})}/>
<input placeholder="Unit (pcs, bags, kg)" value={stockItem.unit} onChange={e=>setStockItem({...stockItem,unit:e.target.value})}/>
<input placeholder="Supplier" value={stockItem.supplier} onChange={e=>setStockItem({...stockItem,supplier:e.target.value})}/>
<select value={stockItem.condition} onChange={e=>setStockItem({...stockItem,condition:e.target.value})}><option value="good">Good</option><option value="needs_repair">Needs repair</option><option value="damaged">Damaged</option></select>
<input placeholder="Notes" value={stockItem.notes} onChange={e=>setStockItem({...stockItem,notes:e.target.value})}/>
<button className="primary">Add item</button>
</form>
<form className="panel formrow" onSubmit={saveStockMovement}>
<h3>Record stock movement</h3>
<select required value={stockMove.itemId} onChange={e=>setStockMove({...stockMove,itemId:e.target.value})}><option value="">Select item</option>{inventory.map(i=><option key={i.id} value={i.id}>{i.item_name} · Available: {i.quantity} {i.unit}</option>)}</select>
<select value={stockMove.movementType} onChange={e=>setStockMove({...stockMove,movementType:e.target.value})}><option value="purchase">New purchase (add stock)</option><option value="issue">Issue/remove (deduct stock)</option></select>
<input type="number" min="1" required value={stockMove.quantity} onChange={e=>setStockMove({...stockMove,quantity:Number(e.target.value)})}/>
<input placeholder="Supplier (for purchases)" value={stockMove.supplier} onChange={e=>setStockMove({...stockMove,supplier:e.target.value})}/>
<input placeholder="Reason / issued to" value={stockMove.reason} onChange={e=>setStockMove({...stockMove,reason:e.target.value})}/>
<button className="primary">Save movement</button>
</form>
<h2>Current stock</h2>
<Table heads={['Item','Category','Available','Condition','Notes']} rows={inventory.map(i=>[i.item_name,i.category,i.quantity+' '+i.unit,i.condition,i.notes||'—'])}/>
<h2>Stock movement history</h2>
<Table heads={['Date','Item','Movement','Quantity','Supplier','Reason','Recorded by']} rows={movements.map(m=>[String(m.movement_date).slice(0,10),m.item_name,m.movement_type,m.quantity,m.supplier||'—',m.reason||'—',m.recorded_by_name||'—'])}/>
</>}
{page==='duty'&&<><h1>Teacher on duty</h1>
<p>Teachers rotate automatically in staff order.</p>
{manage&&<form className="panel formrow" onSubmit={saveDuty}>
<label>Duty date<input type="date" required value={dutyDate} onChange={e=>setDutyDate(e.target.value)}/></label>
<button className="primary">Assign next teacher</button>
</form>}
<Table heads={['Duty date','Teacher','Action']} rows={dutyRoster.map(d=>[new Date(d.duty_date).toLocaleDateString(),d.teacher_name,manage?<button onClick={()=>act(()=>api('/api/duty-roster/'+d.id,{method:'DELETE'}))}>Remove</button>:'—'])}/>
</>}
{page==='calendar'&&<><h1>School calendar</h1>
{manage&&<form className="panel formgrid" onSubmit={saveCalendarEntry}>
<label>Title<input required value={calendarEntry.title} onChange={e=>setCalendarEntry({...calendarEntry,title:e.target.value})} placeholder="e.g. Term One"/></label>
<label>Type<select value={calendarEntry.entryType} onChange={e=>setCalendarEntry({...calendarEntry,entryType:e.target.value})}>{[['term','Term'],['opening','Opening day'],['closing','Closing day'],['holiday','Holiday'],['event','School event']].map(([v,l])=><option value={v}>{l}</option>)}</select></label>
<label>Start date<input required type="date" value={calendarEntry.startDate} onChange={e=>setCalendarEntry({...calendarEntry,startDate:e.target.value})}/></label>
<label>End date<input required type="date" value={calendarEntry.endDate} onChange={e=>setCalendarEntry({...calendarEntry,endDate:e.target.value})}/></label>
<label>Description<input value={calendarEntry.description} onChange={e=>setCalendarEntry({...calendarEntry,description:e.target.value})} placeholder="Optional details"/></label>
<button className="primary">Add calendar entry</button></form>}
<Table heads={['Title','Type','Start','End','Description','Action']} rows={calendar.map(c=>[c.title,c.entry_type,new Date(c.start_date).toLocaleDateString(),new Date(c.end_date).toLocaleDateString(),c.description||'—',manage?<button onClick={()=>act(()=>api('/api/calendar/'+c.id,{method:'DELETE'}))}>Remove</button>:'—'])}/>
</>}
{page==='team'&&admin&&<><h1>Staff & roles</h1><form className="panel formrow" onSubmit={createInvite}><input type="email" required placeholder="Staff email" value={invite.email} onChange={e=>setInvite({...invite,email:e.target.value})}/><select value={invite.role} onChange={e=>setInvite({...invite,role:e.target.value})}>{ROLES.map(r=><option value={r}>{LABEL[r]}</option>)}</select><button className="primary">Create invitation</button></form>{inviteToken&&<div className="panel"><b>One-time invitation token</b><p><code>{inviteToken}</code></p><p>Give this token securely to the invited staff member. They must complete account setup using the acceptance flow documented in the API.</p></div>}<Table heads={['Name','Email','Role','Active','Change role','Access']} rows={team.map(t=>[t.full_name,t.email,LABEL[t.role],t.is_active?'Yes':'No',<select value={t.role} onChange={e=>act(()=>api('/api/team/'+t.id+'/role',{method:'PATCH',body:JSON.stringify({role:e.target.value})}))}>{ROLES.map(r=><option value={r}>{LABEL[r]}</option>)}</select>,<button onClick={()=>act(()=>api('/api/team/'+t.id+'/status',{method:'PATCH',body:JSON.stringify({active:!t.is_active})}))}>{t.is_active?'Deactivate':'Activate'}</button>])}/></>}
{page==='certificates'&&manage&&<><h1>Certificates</h1><ExportButtons title="Certificates register" filename="certificates-register" headers={['Student','Certificate','Number','Year','Date']} rows={certs.map(c=>({'Student':c.student_name,'Certificate':c.certificate_type,'Number':c.certificate_number,'Year':c.academic_year,'Date':String(c.issue_date).slice(0,10)}))}/><form className="panel formgrid" onSubmit={saveCert}><label>Student<select required value={cert.studentId} onChange={e=>setCert({...cert,studentId:e.target.value})}><option value="">Choose student</option>{studentOpts}</select></label><label>Certificate type<select value={cert.certificateType} onChange={e=>setCert({...cert,certificateType:e.target.value})}>{['Leaving Certificate','Academic Excellence','Participation Certificate','Achievement Certificate','Good Conduct Certificate','Completion Certificate'].map(x=><option>{x}</option>)}</select></label><label>Certificate number<input required value={cert.certificateNumber} onChange={e=>setCert({...cert,certificateNumber:e.target.value})}/></label><label>Issue date<input type="date" value={cert.issueDate} onChange={e=>setCert({...cert,issueDate:e.target.value})}/></label><label>Academic year<input type="number" value={cert.academicYear} onChange={e=>setCert({...cert,academicYear:e.target.value})}/></label><label>Remarks<input value={cert.remarks} onChange={e=>setCert({...cert,remarks:e.target.value})}/></label><button className="primary">Save certificate</button></form><Table heads={['Student','Certificate','Number','Year','Date']} rows={certs.map(c=>[c.student_name,c.certificate_type,c.certificate_number,c.academic_year,String(c.issue_date).slice(0,10)])}/></>}
{page==='accounts'&&accounts&&<>
<div className="heading"><div><small>SCHOOL FINANCE</small><h1>Accounts & fees</h1><p>Fees, payments, income, expenditure and financial reporting.</p></div></div>
<div className="stats">
<article className="stat-card"><small>Students</small><strong>{feeBalances.summary.students||0}</strong></article>
<article className="stat-card"><small>Total fees charged</small><strong>{money(feeBalances.summary.totalCharged)}</strong></article>
<article className="stat-card"><small>Total payments</small><strong>{money(feeBalances.summary.totalPaid)}</strong></article>
<article className="stat-card"><small>Outstanding balances</small><strong>{money(feeBalances.summary.totalBalance)}</strong></article>
</div>
<section className="panel">
<h3>Set up term fees</h3>
<form className="formrow" onSubmit={saveFeeStructure}>
<input type="number" required value={feeStructure.academicYear} onChange={e=>setFeeStructure({...feeStructure,academicYear:Number(e.target.value)})} placeholder="Academic year"/>
<select value={feeStructure.term} onChange={e=>setFeeStructure({...feeStructure,term:e.target.value})}>{['Term 1','Term 2','Term 3'].map(x=><option key={x}>{x}</option>)}</select>
<select value={feeStructure.className} onChange={e=>setFeeStructure({...feeStructure,className:e.target.value})}>{CLASSES.map(x=><option key={x}>{x}</option>)}</select>
<select value={feeStructure.stream} onChange={e=>setFeeStructure({...feeStructure,stream:e.target.value})}>{['North','South'].map(x=><option key={x}>{x}</option>)}</select>
<input required placeholder="Fee description e.g. Tuition or Lunch" value={feeStructure.feeName} onChange={e=>setFeeStructure({...feeStructure,feeName:e.target.value})}/>
<input required type="number" min="1" placeholder="Amount KES" value={feeStructure.amount} onChange={e=>setFeeStructure({...feeStructure,amount:e.target.value})}/>
<button className="primary">Save fee</button>
</form>
<Table heads={['Year','Term','Class','Stream','Fee','Amount','Actions']} rows={feeStructures.map(f=>[f.academic_year,f.term,f.class_name,f.stream,f.fee_name,money(f.amount),<><button onClick={()=>editFeeStructure(f)}>Edit</button> <button onClick={()=>applyFeeStructure(f)}>Apply to students</button></>])}/>
</section>
<section className="panel">
<h3>Fee balances by student</h3>
<ExportButtons title="Student fee balances" filename="student-fee-balances" headers={['Student','Admission','Class','Stream','Opening balance','Charged','Paid','Balance']} rows={feeBalances.items.map(x=>({'Student':x.full_name,'Admission':x.admission_no,'Class':x.class_name,'Stream':x.stream,'Opening balance':money(x.opening_balance),'Charged':money(x.total_charged),'Paid':money(x.total_paid),'Balance':money(x.balance)}))}/>
<Table heads={['Student','Admission','Class','Stream','Opening','Charged','Paid','Balance']} rows={feeBalances.items.map(x=>[x.full_name,x.admission_no,x.class_name,x.stream,money(x.opening_balance),money(x.total_charged),money(x.total_paid),money(x.balance)])}/>
<h3>Balances by class and stream</h3>
<Table heads={['Class','Stream','Students','Outstanding']} rows={feeBalances.groups.map(x=>[x.class_name,x.stream,x.students,money(x.balance)])}/>
</section>
<section className="panel">
<h3>Individual student fee statement</h3>
<select value={statementStudent} onChange={e=>loadStatement(e.target.value)}><option value="">Select student</option>{studentOpts}</select>
{statement&&<>
<h3>{statement.student.full_name} · {statement.student.admission_no}</h3>
<p>Opening balance: {money(statement.openingBalance)} · Charges: {money(statement.totalCharged)} · Paid: {money(statement.totalPaid)} · Outstanding: <b>{money(statement.balance)}</b></p>
<h4>Fee charges</h4>
<Table heads={['Date','Year','Term','Description','Amount']} rows={statement.charges.map(x=>[new Date(x.date).toLocaleDateString('en-KE'),x.academic_year,x.term,x.description,money(x.amount)])}/>
<h4>Payment history</h4>
<Table heads={['Date','Description','Method','Reference','Amount']} rows={statement.payments.map(x=>[new Date(x.date).toLocaleDateString('en-KE'),x.description,x.method,x.reference||'',money(x.amount)])}/>
</>}
</section>
<section className="panel">
<h3>Record student payment</h3>
<form className="formrow" onSubmit={savePayment}>
<select required value={payment.studentId} onChange={e=>setPayment({...payment,studentId:e.target.value})}><option value="">Select student</option>{studentOpts}</select>
<input required type="number" min="1" placeholder="Amount KES" value={payment.amount} onChange={e=>setPayment({...payment,amount:e.target.value})}/>
<select value={payment.method} onChange={e=>setPayment({...payment,method:e.target.value})}>{['Cash','M-Pesa','Bank transfer','Cheque','Other'].map(x=><option key={x}>{x}</option>)}</select>
<input placeholder="Payment reference" value={payment.reference} onChange={e=>setPayment({...payment,reference:e.target.value})}/>
<button className="primary">Record payment</button>
</form>
<ExportButtons title="School payments" filename="school-payments" headers={['Date','Student','Amount','Method','Reference']} rows={payments.map(p=>({'Date':new Date(p.paid_at).toLocaleDateString('en-KE'),'Student':p.student_name,'Amount':money(p.amount),'Method':p.method,'Reference':p.reference||''}))}/>
<Table heads={['Date','Student','Amount','Method','Reference']} rows={payments.map(p=>[new Date(p.paid_at).toLocaleDateString('en-KE'),p.student_name,money(p.amount),p.method,p.reference||''])}/>
</section>
<section className="panel">
<h3>Other income and expenditure</h3>
<form className="formrow" onSubmit={saveIncomeExpense}>
<select value={incomeExpense.type} onChange={e=>setIncomeExpense({...incomeExpense,type:e.target.value,accountId:''})}><option value="income">Income</option><option value="expenditure">Expenditure</option></select>
<select required value={incomeExpense.accountId} onChange={e=>setIncomeExpense({...incomeExpense,accountId:e.target.value})}><option value="">Select account</option>{ledgerAccounts.filter(a=>a.account_type===(incomeExpense.type==='income'?'income':'expense')).map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select>
<input required placeholder="Description" value={incomeExpense.description} onChange={e=>setIncomeExpense({...incomeExpense,description:e.target.value})}/>
<input required type="number" min="1" placeholder="Amount KES" value={incomeExpense.amount} onChange={e=>setIncomeExpense({...incomeExpense,amount:e.target.value})}/>
<input placeholder="Reference" value={incomeExpense.reference} onChange={e=>setIncomeExpense({...incomeExpense,reference:e.target.value})}/>
<button className="primary">Record transaction</button>
</form>
<Table heads={['Date','Description','Type','Amount']} rows={ledgerTransactions.map(x=>[x.entry_date,x.description,x.source_type,money(x.amount)])}/>
</section>
<section className="panel">
<h3>Monthly trial balance</h3>
<label>Accounting month <input type="month" value={accountMonth} onChange={e=>setAccountMonth(e.target.value)}/></label>
<Table heads={['Code','Account','Monthly debit','Monthly credit','Closing debit','Closing credit']} rows={trialBalance.items.map(x=>[x.code,x.name,money(x.month_debit),money(x.month_credit),money(x.closing_debit),money(x.closing_credit)])}/>
<p><b>Monthly totals:</b> Debit {money(trialBalance.totals.monthDebit)} · Credit {money(trialBalance.totals.monthCredit)}</p>
<p><b>Closing totals:</b> Debit {money(trialBalance.totals.closingDebit)} · Credit {money(trialBalance.totals.closingCredit)}</p>
</section>
</>}

</div></main>
{user&&<><button className="ai-fab" onClick={()=>setAiOpen(!aiOpen)}>{aiOpen?'Close':'Ask AI'}</button>
{aiOpen&&<section className="ai-chat panel">
<header><div><b>Nyakiambi AI Assistant</b><small>School information assistant</small></div><button type="button" onClick={()=>setAiOpen(false)}><X size={18}/></button></header>
<div className="ai-chat-messages">{!aiMessages.length&&<p className="muted">Hello! Ask me about school information available to your staff role.</p>}
{aiMessages.map((m,i)=><div key={i} className={'ai-message '+m.role}><b>{m.role==='user'?'You':'AI Assistant'}</b><p>{m.text}</p></div>)}
{aiBusy&&<p className="muted">Thinking...</p>}</div>
<form onSubmit={sendAiMessage}><input value={aiInput} onChange={e=>setAiInput(e.target.value)} maxLength={2000} placeholder="Ask about school information..." disabled={aiBusy}/><button className="primary" disabled={aiBusy||!aiInput.trim()}>Send</button></form>
</section>}</>}
{modal==='student'&&<Modal title="Register student" close={()=>setModal('')}><form className="formgrid" onSubmit={saveStudent}>{[['Full name','name'],['Admission number','admission'],['Parent phone','parentPhone']].map(([l,k])=><label>{l}<input required value={student[k]} onChange={e=>setStudent({...student,[k]:e.target.value})}/></label>)}<label>Class<select value={student.className} onChange={e=>setStudent({...student,className:e.target.value})}>{CLASSES.map(c=><option>{c}</option>)}</select></label><label>Stream<select value={student.stream} onChange={e=>setStudent({...student,stream:e.target.value})}>{STREAMS.map(c=><option>{c}</option>)}</select></label><label>Curriculum<select value={student.curriculum} onChange={e=>setStudent({...student,curriculum:e.target.value})}><option>8-4-4</option><option>CBC</option></select></label>{[['Fee balance','feeBalance'],['Year entered','yearEntered'],['Year to finish','yearToFinish']].map(([l,k])=><label>{l}<input type="number" value={student[k]} onChange={e=>setStudent({...student,[k]:Number(e.target.value)})}/></label>)}<button className="primary">Save student</button></form></Modal>}
{modal==='mark'&&<Modal title={editingMark?"Correct returned marks":"Enter examination marks"} close={()=>{setModal("");setEditingMark(null)}}><form className="formgrid" onSubmit={saveMark}><label>Student<select required value={mark.studentId} onChange={e=>{let s=students.find(x=>String(x.id)===e.target.value);setMark({...mark,studentId:e.target.value,curriculum:s?.curriculum||mark.curriculum,subject:'Mathematics'})}}><option value="">Select student</option>{studentOpts}</select></label><label>Exam name<input value={mark.examName} onChange={e=>setMark({...mark,examName:e.target.value})}/></label><label>Curriculum<select value={mark.curriculum} onChange={e=>setMark({...mark,curriculum:e.target.value,subject:SUB[e.target.value][0]})}><option>8-4-4</option><option>CBC</option></select></label><label>Subject<select value={mark.subject} onChange={e=>setMark({...mark,subject:e.target.value})}>{SUB[mark.curriculum].map(s=><option>{s}</option>)}</select></label><label>Score<input type="number" min="0" max="100" value={mark.score} onChange={e=>setMark({...mark,score:e.target.value})}/></label><label>Year<input type="number" value={mark.year} onChange={e=>setMark({...mark,year:Number(e.target.value)})}/></label><label>Term<select value={mark.term} onChange={e=>setMark({...mark,term:e.target.value})}>{['Term 1','Term 2','Term 3'].map(x=><option>{x}</option>)}</select></label><label>Teacher comment<input value={mark.teacherComment} onChange={e=>setMark({...mark,teacherComment:e.target.value})}/></label><button className="primary">{editingMark?"Resubmit corrected marks":"Submit marks for review"}</button></form></Modal>}
</div>}
function Table({heads,rows}){return <div className="panel tablewrap"><table><thead><tr>{heads.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="muted empty">No records yet.</p>}</div>}
function Modal({title,close,children}){return <div className="shade"><section className="modal"><header><h2>{title}</h2><button onClick={close}><X/></button></header>{children}</section></div>}
export default App;
