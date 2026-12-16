{
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const won=n=>(Math.round(n/1000)/10).toLocaleString('ko-KR')+'만원';
const WD=['일','월','화','수','목','금','토'];
const ROLE={main:'주담당',feedback:'피드백',qna:'질문·개념',assist:'보조'};
let D=null,M=null,st={who:'all',q:'',f:'전체',day:null,tsel:null};
try{Object.assign(st,JSON.parse(localStorage.getItem('tw-live')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('tw-live',JSON.stringify({who:st.who,tsel:st.tsel}))}catch(e){}};
const dstr=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const md=s=>s.slice(5).replace('-','/');
function build(d){
 const T={};(d.teachers||[]).forEach(t=>T[t.id]={...t,label:t.n+(t.t&&t.t!=='강사'?' '+t.t:'')});
 const C={};(d.courses||[]).forEach(c=>C[c.id]=c.n);
 const S={};(d.students||[]).forEach(s=>S[s.id]={...s,slots:[],logs:[],att:[],hw:[],inv:[],plan:null,flags:[]});
 const slots=(d.slots||[]).filter(x=>S[x.sid]);
 slots.forEach(x=>{x.staff=x.staff||[];x.course=C[x.c]||x.raw||'과정 미정';const mn=x.staff.find(a=>a.r==='main');x.main=mn?mn.t:null;x.mainOk=!!(mn&&mn.ok);S[x.sid].slots.push(x)});
 (d.logs||[]).forEach(l=>S[l.sid]&&S[l.sid].logs.push(l));
 (d.att||[]).forEach(a=>S[a.sid]&&S[a.sid].att.push(a));
 (d.hw||[]).forEach(h=>S[h.sid]&&S[h.sid].hw.push(h));
 (d.inv||[]).filter(v=>v.st!=='void').forEach(v=>S[v.sid]&&S[v.sid].inv.push(v));
 (d.plans||[]).forEach(p=>S[p.sid]&&(S[p.sid].plan=p));
 const today=pd(d.today), first=d.first_log?pd(d.first_log):null;
 // branch = teacher with most main minutes
 Object.values(S).forEach(s=>{const m={};s.slots.forEach(x=>{if(x.main)m[x.main]=(m[x.main]||0)+x.m});const b=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];s.br=b?b[0]:'none';s.wmin=s.slots.reduce((a,x)=>a+x.m,0);
  s.slots.sort((a,b)=>a.w-b.w||a.s.localeCompare(b.s));
  // missing records: since first log, last 14 days, before today
  s.miss=[];
  if(first)for(let i=1;i<=14;i++){const dt=new Date(today);dt.setDate(dt.getDate()-i);if(dt<first)break;const ds=dstr(dt);
   s.slots.filter(x=>x.w===dt.getDay()).forEach(x=>{const ab=s.att.some(a=>a.d===ds&&(a.st==='absent'||a.st==='excused'));if(!ab&&!s.logs.some(l=>l.d===ds&&(!l.sch||l.sch===x.id)))s.miss.push({d:ds,x})})}
  const abs=s.att.filter(a=>a.st==='absent').length;if(abs>=2)s.flags.push(`결석 ${abs}회`);
  const hm=s.hw.filter(h=>h.st==='missed').length;if(hm>=2)s.flags.push(`숙제 안 함 ${hm}회`);
  const us=s.logs.filter(l=>l.u).map(l=>l.u);if(us.length>=2&&us.slice(0,3).reduce((a,b)=>a+b,0)/Math.min(3,us.length)<=2)s.flags.push('이해도 낮음');
  const sc=s.hw.filter(h=>h.sc!=null).map(h=>+h.sc);if(sc.length>=4){const a=sc.slice(0,2),b=sc.slice(2,6);const av=x=>x.reduce((p,q)=>p+q,0)/x.length;if(av(a)<=av(b)-15)s.flags.push('정답률 하락')}
  const cur=s.inv.filter(v=>['sent','partial'].includes(v.st)&&v.due&&pd(v.due)<today);if(cur.length)s.flags.push('미납');s.unpaid=cur.reduce((a,v)=>a+v.amt,0);
 });
 return {T,C,S,slots,today,first,appr:d.appr||0,now:d.now};
}
const scopeS=()=>Object.values(M.S).filter(s=>st.who==='all'||s.br===st.who);
const tl=id=>M.T[id]?M.T[id].label:'담당 미정';
const tn=id=>M.T[id]?M.T[id].n:'미정';
const staffTxt=x=>x.staff.length?x.staff.map(a=>`${esc(tn(a.t))}${a.r!=='main'?'('+ROLE[a.r]+')':''}${a.ok?'':'?'}`).join(' + '):'<span class="pill r">담당 미정</span>';
const flagP=s=>s.flags.map(f=>`<span class="pill r">${esc(f)}</span>`).join('')+(s.rv?'<span class="pill">명단 확인 필요</span>':'');
const empty=t=>`<p class="note" style="padding:10px 0">${t}</p>`;
const curM=()=>months()[1];
const yday=()=>{const d=new Date(M.today);d.setDate(d.getDate()-1);return dstr(d)};
const hw7=s=>s.hw.some(h=>h.st==='missed'&&(M.today-pd(h.d))/864e5<=7);
function feeMis(){const d=F[curM()];const o={};if(d&&d.cmp)d.cmp.forEach(c=>{if(c.actual_tuition!=null&&c.result!=='일치'&&c.student_code)o[c.student_code]=c});return o}
function attn(s,fm){let sc=0;const why=[];
 if(s.miss.length){sc+=Math.min(6,s.miss.length*2);why.push(`기록 ${s.miss.length}건 빔`)}
 const ab=s.att.filter(a=>a.st==='absent').length;if(ab>=2){sc+=ab*2;why.push(`결석 ${ab}회`)}
 const f=fm[s.c];if(f){sc+=3;why.push(`수강료 ${f.diff>0?'+':''}${won(f.diff||0)}`)}
 s.flags.filter(x=>!x.startsWith('결석')).forEach(x=>{sc+=3;why.push(x)});
 const u=s.slots.filter(x=>!x.mainOk).length;if(u){sc+=1;why.push(`담당 미확정 ${u}칸`)}
 if(s.rv){sc+=1;why.push('명단 확인')}
 return {sc,why}}
function attnList(L){const fm=feeMis();return L.map(s=>({s,...attn(s,fm)})).filter(o=>o.sc>=3).sort((a,b)=>b.sc-a.sc||a.s.c.localeCompare(b.s.c))}
function vToday(){
 const L=scopeS(),tw=M.today.getDay(),MS=L.flatMap(s=>s.miss.map(m=>({s,...m})));
 const TD=L.flatMap(s=>s.slots.filter(x=>x.w===tw).map(x=>({s,x}))).sort((a,b)=>a.x.s.localeCompare(b.x.s));
 const unc=L.flatMap(s=>s.slots).filter(x=>!x.mainOk),A=attnList(L),fm=Object.values(feeMis()).filter(c=>L.some(s=>s.c===c.student_code));
 const hw=H?H.filter(h=>h.level==='warn').reduce((a,h)=>a+h.count,0):0;
 const logs7=L.flatMap(s=>s.logs).filter(l=>(M.today-pd(l.d))/864e5<=7).length;
 const yd=yday(),yMiss=MS.filter(m=>m.d===yd).length,hwMiss=L.filter(hw7).length,yAbs=L.filter(s=>s.att.some(a=>a.d===yd&&(a.st==='absent'||a.st==='late'))).length,unp=L.filter(s=>s.unpaid>0).length;
 const apn=AP?AP.appr.length+AP.fb.filter(f=>['held','drafted','in_review'].includes(f.status)).length:(M.appr||0);
 const who=st.who==='all'?'원장님':tn(st.who)+' 선생님';const isHQ=!LOCK&&FEE;
 const todo=[
  A.length&&{h:'#students',f:'주의',n:A.length,t:`주의 학생 ${A.length}명 살펴보기`,s:`가장 급한 학생: ${A.slice(0,2).map(o=>o.s.n).join(', ')}`},
  MS.length&&{h:'#students',f:'기록 누락',n:MS.length,t:`빈 수업기록 ${MS.length}건 채우기`,s:'사라가 담당 선생님께 요청해요'},
  fm.length&&{h:'#fees',n:fm.length,t:`수강료 다른 곳 ${fm.length}건 확인`,s:'결제선생 청구와 초안이 달라요'},
  unc.length&&{h:'#students',f:'담당 미정',n:unc.length,t:`담당 미확정 ${unc.length}칸 정하기`,s:'선생님별로 맞는지 확인만 하면 돼요'},
  M.appr&&{h:'#approve',n:M.appr,t:`승인할 것 ${M.appr}건`,s:'승인함이나 텔레그램에서 승인해 주세요'},
  hw&&{h:'#health',n:hw,t:`데이터 점검 ${hw}건`,s:'자동 점검에서 찾은 곳'},
 ].filter(Boolean).slice(0,3);
 if(!todo.length)todo.push({h:'#timetable',n:TD.length,t:`오늘 수업 ${TD.length}건`,s:'급한 일은 없어요'});
 const brs=[...Object.keys(M.T),'none'].map(b=>{const l=Object.values(M.S).filter(s=>s.br===b);return {b,n:l.length,cls:l.reduce((a,s)=>a+s.slots.length,0),min:l.reduce((a,s)=>a+s.wmin,0),miss:l.reduce((a,s)=>a+s.miss.length,0),at:attnList(l).length,unc:l.reduce((a,s)=>a+s.slots.filter(x=>!x.mainOk).length,0),...(()=>{const at=l.flatMap(s=>s.att),ok=at.filter(a=>['present','late','makeup'].includes(a.st)).length;const dr=(F[curM()]&&F[curM()].draft)||[];const ids=new Set(l.map(s=>s.id));return {ar:at.length?Math.round(ok/at.length*100)+'%':'-',fee:dr.filter(x=>ids.has(x.student_id)).reduce((a,x)=>a+(x.draft_amount||0),0)}})()}}).filter(x=>x.n);
 return `<section class="todo"><div class="from"><span class="av">사</span>${M.today.getMonth()+1}월 ${M.today.getDate()}일(${WD[tw]}) · ${who}</div><h1>오늘 할 일 ${todo.length}가지</h1>
 ${todo.map(t=>`<a class="td" href="${t.h}"${t.f?` data-f="${t.f}"`:''}><b>${t.n}</b><span><strong>${esc(t.t)}</strong><small>${esc(t.s)}</small></span></a>`).join('')}
 <details><summary>사라 브리핑 자세히</summary><ul>
 <li>오늘 수업 ${TD.length}건${TD.length?`, 첫 수업 ${TD[0].x.s}`:''}.</li>
 <li>${M.first?`최근 7일 수업기록 ${logs7}건 받음, 빈 기록 ${MS.length}건 (${md(dstr(M.first))}부터 셈).`:'아직 사라로 받은 수업기록이 없어요.'}</li>
 <li>시간표 ${L.reduce((a,s)=>a+s.slots.length,0)}칸 중 담당 미확정 ${unc.length}칸.</li>
 <li>${M.appr?`사라 승인 대기 ${M.appr}건.`:'승인 대기 없음.'}</li></ul><p class="note" id="fresh"></p></details></section>
 <section class="sec" style="margin-top:22px"><h3>어제(${WD[(tw+6)%7]}) 요약 · 재원생 ${L.length}명 · 오늘 수업 ${TD.length}건</h3><div class="kpis k5">
 <a class="kpi ${yMiss?'bad':''}" href="#students" data-f="어제 기록 누락"><b>${yMiss}</b><span>어제 기록 누락</span></a>
 <a class="kpi ${hwMiss?'bad':''}" href="#students" data-f="숙제 안 함"><b>${hwMiss}</b><span>숙제 안 함 (7일)</span></a>
 <a class="kpi ${yAbs?'bad':''}" href="#students" data-f="어제 결석·지각"><b>${yAbs}</b><span>어제 결석·지각</span></a>
 ${FEE?`<a class="kpi ${unp?'bad':''}" href="#students" data-f="미납"><b>${unp}</b><span>미납</span></a>`:''}
 <a class="kpi ${apn?'bad':''}" href="#approve"><b>${apn}</b><span>승인 대기</span></a>
 <a class="kpi ${A.length?'bad':''}" href="#students" data-f="주의"><b>${A.length}</b><span>주의 학생</span></a></div></section>
 <div class="cols">
 <section class="panel" style="grid-column:span 2" id="attn"><h3>주의 학생 · 점수 높은 순</h3>${A.slice(0,10).map(o=>`<a class="row" href="#s-${o.s.id}"><b class="big" style="width:1.7em;color:var(--red)">${o.sc}</b><div class="main"><b>${esc(o.s.n)}</b> <span class="sub">${esc(o.s.g||'')} · ${esc(o.s.br==='none'?'담당 미정':tn(o.s.br))}</span><div>${o.why.map(w=>`<span class="pill">${esc(w)}</span>`).join('')}</div></div></a>`).join('')||empty('지금은 주의 학생이 없어요.')}${A.length>10?`<p><a href="#students" data-f="주의">전체 ${A.length}명 보기</a></p>`:''}<p class="note">점수: 빈 기록 2점씩(최대 6) · 결석 2점씩(2회부터) · ${FEE?'수강료 불일치 3 · 숙제·이해도·정답률·미납 3':'숙제·이해도·정답률 3'} · 담당 미확정 1 · 명단 확인 1. 3점 이상만 보여요.</p></section>
 <section class="panel"><h3>오늘 수업 ${TD.length}건</h3>${TD.slice(0,10).map(o=>`<a class="row" href="#s-${o.s.id}"><b style="width:3.2em">${o.x.s}</b><div class="main"><b>${esc(o.s.n)}</b><div class="sub">${esc(o.x.course)} · ${o.x.m}분 · ${staffTxt(o.x)}</div></div></a>`).join('')||empty('오늘은 수업이 없어요.')}${TD.length>10?`<p><a href="#timetable">전체 보기</a></p>`:''}</section></div>
 ${isHQ&&st.who==='all'?`<section class="sec"><h2>담당 선생님별 비교</h2><p class="note">학생은 시간이 가장 많은 주담당 선생님에게 묶었어요.</p>
 <div class="scroll"><table class="cmp stack"><thead><tr><th>담당 선생님</th><th>학생</th><th>주간 수업</th><th>주간 시간</th><th>출결률</th><th>수강료</th><th>주의</th><th>기록 누락</th><th>담당 미확정</th><th></th></tr></thead><tbody>
 ${brs.map(x=>`<tr><td><b>${esc(x.b==='none'?'담당 미정':tl(x.b))}</b></td><td class="num">${x.n}명</td><td class="num">${x.cls}칸</td><td class="num">${Math.round(x.min/60)}시간</td><td class="num">${x.ar}</td><td class="num">${x.fee?won(x.fee):'-'}</td><td class="num">${x.at?`<span class="pill r">${x.at}</span>`:0}</td><td class="num">${x.miss}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar ${x.unc?'low':''}" style="flex:1"><i style="width:${x.cls?Math.round(x.unc/x.cls*100):0}%"></i></div>${x.unc}</div></td><td>${x.b!=='none'?`<button class="btn sm" data-who="${x.b}">선생님별 보기</button>`:''}</td></tr>`).join('')}
 </tbody></table></div></section>`:''}`;
}
function vStudents(){
 let L=scopeS();const q=st.q.trim();if(q)L=L.filter(s=>s.n.includes(q)||s.c.includes(q));
 const fmz=feeMis(),AS={};attnList(L).forEach(o=>AS[o.s.id]=o.sc);const FL={'주의':s=>AS[s.id],'어제 기록 누락':s=>s.miss.some(m=>m.d===yday()),'숙제 안 함':hw7,'어제 결석·지각':s=>s.att.some(a=>a.d===yday()&&(a.st==='absent'||a.st==='late')),'미납':s=>s.unpaid>0,'위험':s=>s.flags.length,'기록 누락':s=>s.miss.length,'담당 미정':s=>s.slots.some(x=>!x.mainOk),'확인 필요':s=>s.rv||s.slots.some(x=>x.rv==='needs_review')};
 if(FL[st.f])L=L.filter(FL[st.f]);if(st.f==='주의')L.sort((a,b)=>AS[b.id]-AS[a.id]);
 return `<div class="shead"><h1>학생 ${scopeS().length}명</h1><input type="search" id="q" placeholder="이름이나 TW 번호" value="${esc(st.q)}" aria-label="학생 검색"></div>
 <div class="filters">${['전체',...Object.keys(FL).filter(k=>FEE||k!=='미납')].map(c=>`<button class="chip ${st.f===c?'on':''}" data-f2="${c}">${c}</button>`).join('')}</div><p class="note">${L.length}명 표시</p>
 <div class="scroll"><table class="cmp stack"><thead><tr><th>이름</th><th>번호</th><th>학년</th><th>과정</th><th>주간</th><th>주담당</th><th>확인할 점</th></tr></thead><tbody>
 ${L.map(s=>`<tr><td><a href="#s-${s.id}"><b>${esc(s.n)}</b></a> <span class="sub">${esc(s.nn||'')}</span></td><td>${esc(s.c)}</td><td>${esc(s.g||'')}</td><td>${[...new Set(s.slots.map(x=>x.course))].map(c=>`<span class="pill">${esc(c)}</span>`).join('')}</td><td class="num">${s.slots.length}회 ${s.wmin}분</td><td>${esc(s.br==='none'?'미정':tl(s.br))}</td><td>${AS[s.id]?`<span class="pill r">주의 ${AS[s.id]}점</span>`:''}${flagP(s)}${s.miss.length?`<span class="pill r">기록 ${s.miss.length}건 빔</span>`:''}${s.slots.some(x=>!x.mainOk)?'<span class="pill">담당 미확정</span>':''}</td></tr>`).join('')}</tbody></table></div>`;
}
function vStudent(id){
 const s=M.S[id];if(!s)return '<p>학생을 찾을 수 없어요.</p>';
 const p=s.plan,units=p&&Array.isArray(p.units)?p.units:[];
 const sc=s.hw.filter(h=>h.sc!=null).slice(0,8).reverse();
 const att=['present','late','absent'].map(k=>s.att.filter(a=>a.st===k).length);
 return `<p><a href="#students">← 학생 목록</a></p><div class="shead"><div><h1>${esc(s.n)}</h1><div class="sub" style="margin-top:6px">${esc(s.c)} · ${esc(s.g||'')} ${esc(s.nn||'')} · 담당 ${esc(s.br==='none'?'미정':tl(s.br))}</div>${(()=>{const o=attn(s,feeMis());return o.sc>=3?`<p style="margin:8px 0 0"><span class="pill r">주의 ${o.sc}점</span> ${esc(o.why.join(', '))}</p>`:''})()}<div style="margin-top:6px">${flagP(s)}</div>${s.rn?`<p class="note">${esc(s.rn)}</p>`:''}</div></div>
 <div class="grid2">
 <section class="card"><h3>시간표 · 주 ${s.wmin}분</h3>${s.slots.map(x=>`<div class="row" style="min-height:0"><b style="width:2em">${WD[x.w]}</b><div class="main">${x.s}–${x.e} <span class="sub">${x.m}분 · ${esc(x.r||'')}</span><div class="sub">${esc(x.course)} · ${staffTxt(x)}${!x.mainOk&&x.main?` <button class="btn sm" data-sc="${x.id}|${x.main}|main">${esc(tn(x.main))} 담당 맞아요</button>`:''}</div>${x.rv==='needs_review'?`<div class="sub" style="color:var(--red)">확인: ${esc(x.note||'시간표 확인 필요')}</div>`:''}</div></div>`).join('')||empty('시간표가 없어요.')}<p class="note">이름 뒤 ?는 담당이 아직 확정되지 않았다는 뜻이에요.</p></section>
 <section class="card"><h3>학습계획${p?` · ${esc(p.tb)}`:''}</h3>${p?`<p>지금 <b>${esc(p.cu||'-')}</b>${p.tl?` · 목표 ${esc(p.tl)} ${esc(p.td||'')}`:''}</p>${units.map(u=>`<div class="urow"><span>${esc(u.name)}</span><div class="bar"><i style="width:${u.done_on?100:0}%"></i></div><span>${u.done_on?'완료':esc(u.planned_by?md(u.planned_by):'')}</span></div>`).join('')}`:empty('아직 학습계획이 없어요. 선생님이 단원 목록을 주시면 사라가 여기에 채워요.')}</section>
 <section class="card"><h3>숙제·학습지 점수</h3>${sc.length?`<div class="acc">${sc.map(h=>`<div><span>${Math.round(h.sc)}</span><i style="height:${Math.max(6,h.sc)}%"></i><span>${md(h.d)}</span></div>`).join('')}</div>`:empty('매쓰플랫 결과가 연결되면 날짜별 정답률이 여기 보여요.')}</section>
 <section class="card"><h3>출결 (6주)</h3>${s.att.length?`<p>출석 ${att[0]} · 지각 ${att[1]} · 결석 ${att[2]}</p>`:empty('출결 기록이 아직 없어요 (아이키즈 연결 전).')}</section>
 <section class="card"><h3>최근 수업기록</h3>${s.miss.slice(0,4).map(m=>`<div class="rec miss"><b>${md(m.d)}(${WD[m.x.w]}) ${esc(m.x.course)}</b> · 기록 없음<div class="sub">담당 ${esc(tl(m.x.main))}</div></div>`).join('')}${s.logs.slice(0,6).map(l=>`<div class="rec"><b>${md(l.d)}</b> <span class="sub">${esc(tn(l.t))}${l.u?` · 이해도 ${l.u}/5`:''}</span><div>${esc([l.p,l.ct].filter(Boolean).join(' — '))}</div>${l.cm?`<div class="sub">${esc(l.cm)}</div>`:''}${l.hw?`<div class="sub">숙제: ${esc(l.hw)}</div>`:''}</div>`).join('')||(!s.miss.length?empty('아직 기록이 없어요.'):'')}</section>
 <section class="card" ${FEE?'':'hidden'}><h3>결제</h3>${s.inv.length?s.inv.map(v=>`<div class="row" style="min-height:0"><div class="main">${esc(v.m.slice(0,7))}</div><b>${won(v.amt)}</b> <span class="pill ${s.unpaid&&v.st!=='paid'?'r':''}">${esc(v.st)}</span></div>`).join(''):empty('청구서 자료가 아직 없어요. 수강료 대조가 끝나면 여기 보여요.')}</section>
 <section class="card" style="grid-column:1/-1"><h3>면담 메모</h3>${cnList(s.id)}
 <form class="cnf" data-cn="${s.id}"><div class="cnrow"><select name="ch" class="btn sm" aria-label="방법">${Object.entries(CH).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><input name="fu" placeholder="다음에 할 일 (없으면 비움)" aria-label="다음에 할 일"><input name="due" type="date" aria-label="언제까지"></div>
 <textarea name="sm" rows="3" placeholder="어떤 이야기를 했는지 한두 줄" aria-label="면담 내용"></textarea><button class="btn p" type="submit">메모 남기기</button></form></section></div>`;
}
function vTeachers(){
 const ids=Object.keys(M.T);if(!st.tsel||!M.T[st.tsel])st.tsel=ids[0];
 const t=st.tsel,my=M.slots.filter(x=>x.staff.some(a=>a.t===t));const myS=[...new Set(my.map(x=>x.sid))].map(i=>M.S[i]);
 const tw=M.today.getDay(),tod=my.filter(x=>x.w===tw).sort((a,b)=>a.s.localeCompare(b.s));
 const miss=Object.values(M.S).flatMap(s=>s.miss.filter(m=>m.x.main===t).map(m=>({s,...m})));
 const logs=Object.values(M.S).flatMap(s=>s.logs.filter(l=>l.t===t).map(l=>({s,l}))).sort((a,b)=>b.l.d.localeCompare(a.l.d));
 const unc=my.filter(x=>x.staff.some(a=>a.t===t&&!a.ok));
 const roles={};my.forEach(x=>x.staff.filter(a=>a.t===t).forEach(a=>roles[a.r]=(roles[a.r]||0)+1));
 const wk=[1,2,3,4,5,6].map(w=>({w,n:my.filter(x=>x.w===w).length,m:my.filter(x=>x.w===w).reduce((a,x)=>a+x.m,0)}));const mx=Math.max(1,...wk.map(x=>x.m));
 return `<div class="shead"><h1>선생님별 보기</h1></div><div class="filters">${ids.map(i=>`<button class="chip ${i===t?'on':''}" data-t="${i}">${esc(M.T[i].label)}</button>`).join('')}</div>
 <div class="kpis" style="margin-top:12px"><div class="kpi"><b>${myS.length}</b><span>맡은 학생</span></div><div class="kpi"><b>${my.length}</b><span>주간 수업 칸</span></div><div class="kpi"><b>${tod.length}</b><span>오늘 수업</span></div><div class="kpi ${miss.length?'bad':''}"><b>${miss.length}</b><span>기록 누락</span></div><div class="kpi"><b>${logs.length}</b><span>받은 기록 (6주)</span></div><div class="kpi ${unc.length?'bad':''}"><b>${unc.length}</b><span>담당 미확정 칸</span></div></div>
 <p class="note">역할: ${Object.entries(roles).map(([r,n])=>`${ROLE[r]} ${n}칸`).join(' · ')||'없음'}</p>
 <section class="sec"><h3>요일별 수업 시간</h3>${wk.map(x=>`<div class="urow"><span>${WD[x.w]}요일 ${x.n}칸</span><div class="bar" style="height:14px"><i style="width:${x.m/mx*100}%"></i></div><span>${Math.round(x.m/6)/10}시간</span></div>`).join('')}</section>
 <div class="cols"><section class="panel"><h3>오늘 수업</h3>${tod.map(x=>`<a class="row" href="#s-${x.sid}"><b style="width:3.2em">${x.s}</b><div class="main"><b>${esc(M.S[x.sid].n)}</b><div class="sub">${esc(x.course)} · ${x.m}분</div></div></a>`).join('')||empty('오늘은 수업이 없어요.')}</section>
 <section class="panel"><h3>기록 누락 ${miss.length}건</h3>${miss.slice(0,10).map(m=>`<a class="row" href="#s-${m.s.id}"><div class="main"><b>${esc(m.s.n)}</b> <span class="sub">${md(m.d)}(${WD[m.x.w]}) ${esc(m.x.course)}</span></div></a>`).join('')||empty(M.first?'빈 기록이 없어요.':'기록이 들어오기 시작하면 여기서 세요.')}</section>
 <section class="panel"><h3>담당 확정 필요 ${unc.length}칸</h3>${unc.length?`<p>아래 목록에서 바로 확정할 수 있어요.</p><p><a href="#confirm-list" data-go="confirm-list">확정하러 가기</a></p>`:empty('모두 확정됐어요.')}</section></div>
 ${unc.length?`<section class="sec" id="confirm-list"><div class="shead"><h2>${esc(M.T[t].label)} 담당 확정 ${unc.length}칸</h2><button class="btn p" data-scall="${t}">모두 맞아요 (${unc.length}칸)</button></div>
 <p class="note">시간표 엑셀에서 추정한 담당이에요. 맞으면 '맞아요', 다르면 옆에서 선생님을 고르세요.</p>
 ${unc.sort((a,b)=>a.w-b.w||a.s.localeCompare(b.s)).map(x=>{const rs=x.staff.filter(a=>a.t===t&&!a.ok).map(a=>a.r);return `<div class="row"><div class="main"><a href="#s-${x.sid}"><b>${esc(M.S[x.sid].n)}</b></a> <span class="sub">${WD[x.w]} ${x.s} · ${esc(x.course)} · ${rs.map(r=>ROLE[r]).join('·')}</span></div><button class="btn sm" data-sc="${x.id}|${t}|*">맞아요</button>${rs.includes('main')?`<select class="btn sm" data-mv="${x.id}" aria-label="다른 선생님"><option value="">다른 선생님</option>${Object.keys(M.T).filter(i=>i!==t).map(i=>`<option value="${i}">${esc(M.T[i].n)}</option>`).join('')}</select>`:''}</div>`}).join('')}</section>`:''}`;
}
function vTime(){
 if(st.day==null)st.day=M.today.getDay()||1;
 const all=scopeS().flatMap(s=>s.slots.filter(x=>x.w===st.day));const by={};all.forEach(x=>(by[x.s]=by[x.s]||[]).push(x));
 const cnt=w=>scopeS().reduce((a,s)=>a+s.slots.filter(x=>x.w===w).length,0);
 return `<div class="shead"><h1>시간표</h1></div><div class="days">${[1,2,3,4,5,6,0].filter(w=>w&&1||cnt(0)).map(w=>`<button class="chip ${st.day===w?'on':''}" data-day="${w}">${WD[w]}${w===M.today.getDay()?'(오늘)':''} ${cnt(w)}</button>`).join('')}</div>
 <div class="tt" style="margin-top:12px">${Object.keys(by).sort().map(t=>`<div class="slot"><span class="time">${t}</span><div>${by[t].map(x=>`<a class="ch" href="#s-${x.sid}" style="border-color:${x.mainOk?'var(--sl)':'var(--red)'}"><b>${esc(M.S[x.sid].n)}</b><small>${esc(x.course)} · ${x.m}분 · ${esc(x.r||'')}</small><small>${staffTxt(x)}</small></a>`).join('')}</div></div>`).join('')||empty('이 날은 수업이 없어요.')}</div><p class="note">빨간 줄은 담당이 아직 확정되지 않은 수업이에요.</p>`;
}
const NAV=[['today','오늘'],['approve','승인함'],['branches','담당별'],['attend','출결'],['students','학생'],['teachers','선생님'],['timetable','시간표'],['fees','수강료'],['health','점검'],['settings','설정']];
let AP=null,APerr='',apSel={},fbDraft={},LOCK=null,FEE=false;// FEE: 수강료 금액은 원장님(본사)만
const navOK=k=>!(LOCK&&k==='health')&&(FEE||!['fees','branches','settings'].includes(k));// LOCK: 분점장(선생님) 로그인이면 그 선생님 id
let H=null,Herr='',F={},Ferr={},fw={},MF=null,KT=null;// MF: 매쓰플랫 연결 안 된 학생, KT: 오늘 태블릿 출결
const months=()=>{const t=M?M.today:new Date();return [-1,0,1].map(k=>{const d=new Date(t.getFullYear(),t.getMonth()+k,1);return dstr(d)})};
const byCode=c=>Object.values(M.S).find(s=>s.c===c);
const sampleTxt=x=>{const m=String(x).match(/^(TW-\d+)(.*)$/);const t=esc(String(x).replace(/ (\d)요일/,(a,b)=>' '+WD[+b]+'요일'));if(!m)return `<span class="pill">${t}</span>`;const s=byCode(m[1]);return s?`<a class="pill" href="#s-${s.id}">${esc(s.n)}${esc(m[2].replace(/ (\d)요일/,(a,b)=>' '+WD[+b]+'요일'))}</a>`:`<span class="pill">${t}</span>`};
function vHealth(){
 if(!H)return `<h1>데이터 점검</h1>${empty(Herr||'점검 결과를 읽는 중이에요…')}`;
 const w=H.filter(h=>h.level==='warn'&&h.count),i=H.filter(h=>h.level!=='warn'&&h.count);
 const sec=(t,l)=>`<section class="sec"><h2>${t}</h2>${l.map(h=>`<div class="row" style="align-items:flex-start"><b class="big" style="width:2.6em;color:${h.level==='warn'?'var(--red)':'inherit'}">${h.count}</b><div class="main"><b>${esc(h.label)}</b><div style="margin-top:4px">${(h.samples||[]).map(sampleTxt).join('')}${h.count>(h.samples||[]).length?`<span class="note"> 외 ${h.count-(h.samples||[]).length}건</span>`:''}</div></div></div>`).join('')||empty('없어요.')}</section>`;
 const MFL={ambiguous:'같은 이름이 여러 명',not_found:'학생 DB에 없음',pending:'아직 연결 전'};
 const mf=MF&&MF.length?`<section class="sec"><h2>매쓰플랫과 연결 안 된 학생 ${MF.length}명</h2><p class="note">같은 이름(동명이인)이거나 학생 DB에 없는 학생이에요. 학년으로 구분해 사라에게 "OOO 매쓰플랫 연결"이라고 말하면 맞춰요.</p>${['ambiguous','not_found','pending'].map(k=>{const l=MF.filter(x=>x.link_status===k);return l.length?`<details class="fold"><summary>${MFL[k]} ${l.length}명</summary><p>${l.map(x=>esc(x.name)+(x.grade?` <span class="sub">${esc(x.grade)}</span>`:'')+(x.link_note?` <span class="sub">(${esc(x.link_note)})</span>`:'')).join(' · ')}</p></details>`:''}).join('')}</section>`:'';
 return `<h1>${w.length?`손볼 곳 ${w.reduce((a,h)=>a+h.count,0)}건이 있어요`:'급한 문제는 없어요'}</h1><p class="note" style="margin-top:8px">매일 자동으로 점검해요. 숫자가 0이 되면 목록에서 사라져요.</p>${sec('먼저 고칠 것',w)}${mf}${sec('천천히 확인할 것',i)}`;
}
function vFees(){
 const mm=months();if(!st.fm||!mm.includes(st.fm))st.fm=mm[1];
 const d=F[st.fm],lab=m=>`${+m.slice(5,7)}월`;
 const tabs=`<div class="filters">${mm.map(m=>`<button class="chip ${st.fm===m?'on':''}" data-fm="${m}">${lab(m)}</button>`).join('')}</div>`;
 if(!d)return `<h1>수강료</h1>${tabs}${empty(Ferr[st.fm]||'수강료 초안을 계산하는 중이에요…')}`;
 const dr=(d.draft||[]),cmp=(d.cmp||[]),tot=dr.reduce((a,x)=>a+(x.draft_amount||0),0),nc=dr.filter(x=>x.draft_amount==null);
 const RN={'수강 구성 변경':'수업이 바뀐 달(시간표 확인)','이번 달 차감·일할':'결석·중간 시작으로 줄어든 달'},rn=x=>RN[x]||x;
 const unl=cmp.filter(c=>/^학생 DB에 없음/.test(c.result||'')),nobill=cmp.filter(c=>c.result==='결제선생 청구 없음');
 const withAct=cmp.filter(c=>c.actual_tuition!=null&&!/^학생 DB에 없음/.test(c.result||''));
 const g={};withAct.forEach(c=>{const k=rn(c.result);g[k]=(g[k]||0)+1});const ok=g['일치']||0;
 const mis=withAct.filter(c=>c.result!=='일치').sort((a,b)=>Math.abs(b.diff||0)-Math.abs(a.diff||0));
 const sOf=c=>c&&byCode(c);
 const inv=(D.inv||[]).filter(v=>String(v.m).slice(0,10)===st.fm&&v.st!=='void'),invTot=inv.reduce((a,v)=>a+(v.amt||0),0),invIds=new Set(inv.map(v=>v.sid));
 const noInv=inv.length?dr.filter(x=>x.draft_amount!=null&&!invIds.has(x.student_id)):[];
 const useInv=inv.length&&!withAct.length;
 const head=useInv?`${lab(st.fm)} 청구 초안 ${invTot.toLocaleString('ko-KR')}원 · ${inv.length}명`:withAct.length?`${lab(st.fm)} 수강료, ${withAct.length}명 중 ${ok}명이 결제선생과 같아요`:`${lab(st.fm)} 수강료 초안 ${won(tot)}`;
 return `<div class="shead"><h1>${head}</h1></div>${tabs}
 ${useInv?`<p class="note">${inv.filter(v=>v.st==='draft').length}건 원장님 승인 대기 · 빠진 ${noInv.length}명은 명단 확인 뒤 청구</p>`:''}
 <div class="kpis"><div class="kpi"><b>${won(useInv?invTot:tot)}</b><span>${useInv?`청구 초안 (${inv.length}명)`:`계산 초안 (${dr.length-nc.length}명)`}</span></div><div class="kpi"><b>${withAct.length?Math.round(ok/withAct.length*100)+'%':'-'}</b><span>결제선생과 일치</span></div><div class="kpi ${nc.length?'bad':''}"><b>${nc.length}</b><span>계산 못 한 학생</span></div></div>
 ${unl.length||nobill.length||noInv.length?`<section class="sec">${[[unl,`학생 DB와 이름이 연결 안 된 청구 ${unl.length}건`,c=>esc(c.raw_payer_name||c.student_name)+(c.actual_tuition!=null?' '+won(c.actual_tuition):'')],[nobill,`결제선생 청구가 없는 학생 ${nobill.length}명 (휴원·무료·신규 확인)`,c=>{const s=sOf(c.student_code);return s?`<a href="#s-${s.id}">${esc(c.student_name)}</a>`:esc(c.student_name)}],[noInv,`청구 초안에서 빠진 학생 ${noInv.length}명 (명단 확인 뒤 청구)`,x=>{const s=M.S[x.student_id];return s?`<a href="#s-${s.id}">${esc(x.student_name)}</a>`:esc(x.student_name)}]].filter(a=>a[0].length).map(([l,t,f])=>`<details class="fold"><summary>${t}</summary><p>${l.map(f).join(' · ')}</p></details>`).join('')}</section>`:''}
 ${withAct.length?`<section class="sec"><h2>다른 이유별로 보기</h2>${Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="urow" style="grid-template-columns:minmax(0,12em) minmax(0,1fr) 3em"><span>${esc(k)}</span><div class="bar ${k==='일치'?'':'low'}" style="height:14px"><i style="width:${n/withAct.length*100}%"></i></div><span>${n}</span></div>`).join('')}</section>
 <section class="sec"><h2>다른 곳 ${mis.length}건</h2><div class="scroll"><table class="cmp stack"><thead><tr><th>학생</th><th>초안</th><th>실제</th><th>차이</th><th>사유</th><th>청구 원문</th></tr></thead><tbody>
 ${mis.map(c=>{const s=sOf(c.student_code);return `<tr><td>${s?`<a href="#s-${s.id}"><b>${esc(c.student_name)}</b></a>`:`<b>${esc(c.student_name||c.raw_payer_name)}</b>`}</td><td class="num">${c.draft_amount!=null?won(c.draft_amount):'-'}</td><td class="num">${won(c.actual_tuition)}</td><td class="num" style="color:${(c.diff||0)>0?'var(--red)':'inherit'}">${c.diff!=null?(c.diff>0?'+':'')+won(c.diff):'-'}</td><td>${esc(rn(c.result))}</td><td class="sub">${esc(c.actual_item||'')}</td></tr>`}).join('')}</tbody></table></div></section>`:empty('이 달 결제선생 청구 자료가 아직 없어서 초안만 보여요.')}
 <section class="sec"><h2>학생별 초안</h2><div class="scroll"><table class="cmp stack"><thead><tr><th>학생</th><th>초안</th><th>근거</th><th>형제</th><th>조정</th></tr></thead><tbody>
 ${dr.slice().sort((a,b)=>(a.draft_amount==null)-(b.draft_amount==null)||String(a.student_code).localeCompare(b.student_code)).map(x=>{const s=M.S[x.student_id];return `<tr><td>${s?`<a href="#s-${s.id}">${esc(x.student_name)}</a>`:esc(x.student_name)}</td><td class="num">${x.draft_amount!=null?won(x.draft_amount):'<span class="pill r">계산 불가</span>'}</td><td class="sub">${esc(x.basis)}</td><td>${x.sibling?'형제할인':''}</td><td class="num">${x.adjustments?won(x.adjustments):''}</td></tr>`}).join('')}</tbody></table></div>
 <p class="note">초안은 아직 학부모님께 나가지 않아요. 결제선생과 한 달 이상 맞춰 본 뒤에 청구서로 씁니다.</p></section>`;
}
function watchFees(m){if(!FEE||F[m]||fw[m])return;fw[m]=1;
 Promise.all([api.rpc('fee_compare',{p_month:m}),api.rpc('invoice_draft',{p_month:m})]).then(([cmp,draft])=>{F[m]={cmp,draft};delete Ferr[m]}).catch(e=>{Ferr[m]=e&&e.status===404?'수강료 계산이 아직 준비되지 않았어요. 계산식이 올라오면 자동으로 보여요.':'수강료 자료를 읽지 못했어요.';setTimeout(()=>{delete fw[m]},60000)}).finally(()=>{const hh=location.hash;if(hh==='#branches'||hh==='#fees'||hh===''||hh==='#today'||hh==='#students')render()})}

const FBS={drafted:'초안',in_review:'선생님 검수 중',held:'원장님 판단 필요',approved:'발송 대기',sending:'보내는 중',failed:'발송 실패',sent:'보냄',cancelled:'취소'};
const KIND={parent_report:'학부모 리포트',invoice:'수강료 청구',data_change:'자료 변경',teacher_request_batch:'선생님 요청'};
function vApprove(){
 if(!AP)return `<h1>승인함</h1>${empty(APerr||'승인할 것을 읽는 중이에요…')}`;
 const sc=new Set(scopeS().map(s=>s.id));
 const fb=AP.fb.filter(f=>LOCK?(f.reviewer_teacher_id===LOCK||sc.has(f.student_id)):(st.who==='all'||sc.has(f.student_id)));const apprL=LOCK?[]:AP.appr;
 const wait=fb.filter(f=>['held','drafted','in_review'].includes(f.status)).sort((a,b)=>(b.status==='held')-(a.status==='held')||b.lesson_date.localeCompare(a.lesson_date));
 const queued=fb.filter(f=>f.status==='approved'||f.status==='sending'),failed=fb.filter(f=>f.status==='failed');
 const n=apprL.length+wait.length;const sel=wait.filter(f=>apSel[f.id]);
 const fcard=f=>{const s=M.S[f.student_id];return `<div class="ap" id="fb-${f.id}"><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-sel="${f.id}" ${apSel[f.id]?'checked':''} style="width:22px;height:22px"> <b>${s?esc(s.n):'학생'}</b> <span class="sub">${md(f.lesson_date)} 수업 · ${esc(FBS[f.status]||f.status)}${f.reviewer_teacher_id?` · 검수 ${esc(tn(f.reviewer_teacher_id))}`:''}</span></label>
  <textarea id="fbt-${f.id}" rows="5" aria-label="학부모님께 갈 글">${esc(fbDraft[f.id]??f.draft_text)}</textarea>${f.teacher_note?`<p class="note">선생님 메모: ${esc(f.teacher_note)}</p>`:''}
  <div class="acts"><button class="btn p" data-fbok="${f.id}">승인하고 보내기</button><button class="btn" data-fbsave="${f.id}">글만 고치기</button>${f.status!=='held'?`<button class="btn" data-fbhold="${f.id}">보류</button>`:''}<button class="btn" data-fbcancel="${f.id}">보내지 않기</button>${s?`<a class="btn" style="text-decoration:none;display:inline-flex;align-items:center" href="#s-${s.id}">학생 보기</a>`:''}</div></div>`};
 return `<div class="shead"><h1>${n?`승인할 것 ${n}건`:'승인할 것이 없어요'}</h1>${sel.length?`<button class="btn p" data-fball="1">고른 ${sel.length}건 한꺼번에 승인</button>`:''}</div>
 <p class="note">학부모님께 가는 글과 청구서는 여기서 승인해야 나가요. 텔레그램에서 사라 카드로 승인해도 같은 결과예요.</p>
 ${apprL.length?`<section class="sec"><h2>사라가 올린 승인 요청 ${apprL.length}건</h2>${apprL.map(a=>{const L=Array.isArray(a.owner_labels)?a.owner_labels:[];return `<div class="ap"><span class="pill">${esc(KIND[a.kind]||a.kind)}</span> <b>${esc(a.owner_title||a.title)}</b>${a.owner_summary?`<p style="margin:8px 0">${esc(a.owner_summary)}</p><details class="fold"><summary>사라가 쓴 원문 보기</summary><pre>${esc(a.title)}\n\n${esc(a.body)}</pre></details>`:`<pre>${esc(a.body)}</pre>`}<div class="acts"><button class="btn p" data-apok="${a.id}">${esc(L[0]||'승인')}</button><button class="btn" data-apno="${a.id}">${esc(L[1]||'거절')}</button>${a.kind==='invoice'?`<a class="btn" style="text-decoration:none;display:inline-flex;align-items:center" href="#fees" data-fm="${esc(String((a.payload||{}).billing_month||'').slice(0,10))}">수강료 탭에서 보기</a>`:''}</div></div>`}).join('')}</section>`:''}
 <section class="sec"><h2>학부모 피드백 ${wait.length}건</h2>${wait.length?`<div class="filters"><button class="chip" data-selall="1">모두 고르기</button><button class="chip" data-selnone="1">고르기 해제</button></div>`:''}${wait.map(fcard).join('')||empty('승인할 피드백이 없어요.')}</section>
 <section class="sec"><h2>보내기 상태</h2><div class="kpis"><div class="kpi"><b>${queued.length}</b><span>발송 대기</span></div><div class="kpi"><b>${AP.sent}</b><span>최근 3일 보냄</span></div><div class="kpi ${failed.length?'bad':''}"><b>${failed.length}</b><span>발송 실패</span></div></div>
 ${failed.map(f=>{const s=M.S[f.student_id];return `<div class="row"><div class="main"><b>${s?esc(s.n):'학생'}</b> <span class="sub">${md(f.lesson_date)}</span><div class="sub">${esc(f.fail_reason||'')}</div></div></div>`}).join('')}</section>`;
}

const AST={present:'출석',late:'지각',absent:'결석',makeup:'보강',excused:'사유 결석'};
function vAttend(){
 if(!st.ad)st.ad=dstr(M.today);
 const days=[0,1,2].map(k=>{const d=new Date(M.today);d.setDate(d.getDate()-k);return dstr(d)});
 const ds=st.ad,w=pd(ds).getDay(),isToday=ds===days[0],now=new Date(),hm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
 const rows=scopeS().flatMap(s=>s.slots.filter(x=>x.w===w).map(x=>{const a=s.att.find(a=>a.d===ds&&a.sch===x.id)||s.att.find(a=>a.d===ds&&!a.sch);return {s,x,a}})).sort((p,q)=>p.x.s.localeCompare(q.x.s));
 const c={in:rows.filter(r=>r.a&&['present','late','makeup'].includes(r.a.st)).length,ab:rows.filter(r=>r.a&&['absent','excused'].includes(r.a.st)).length};
 const notYet=rows.filter(r=>!r.a&&(!isToday||r.x.s<=hm)).length;
 const pill=r=>r.a?`<span class="pill ${['absent','late'].includes(r.a.st)?'r':'s'}">${AST[r.a.st]||esc(r.a.st)}</span>`:(!isToday||r.x.s<=hm)?'<span class="pill r">미등원</span>':'<span class="pill">예정</span>';
 return `<div class="shead"><h1>${isToday?'오늘':md(ds)} 출결 ${rows.length}명</h1></div>
 <div class="filters">${days.map((d,i)=>`<button class="chip ${ds===d?'on':''}" data-ad="${d}">${['오늘','어제','그제'][i]} ${md(d)}(${WD[pd(d).getDay()]})</button>`).join('')}</div>
 <div class="kpis"><div class="kpi"><b>${c.in}</b><span>등원</span></div><div class="kpi ${notYet?'bad':''}"><b>${notYet}</b><span>미등원</span></div><div class="kpi"><b>${c.ab}</b><span>결석</span></div></div>
 <p class="note">${isToday&&KT?(KT.n?`입구 태블릿: 오늘 ${KT.n}번 찍힘 · 마지막 ${KT.last}`:'입구 태블릿: 오늘 아직 찍힌 기록이 없어요'):'입구 태블릿에서 번호를 누르면 자동으로 찍혀요.'} 틀린 건 여기서 눌러 고치면 돼요.</p>
 ${rows.map(r=>`<div class="row"><b style="width:3.2em">${r.x.s}</b><div class="main"><a href="#s-${r.s.id}"><b>${esc(r.s.n)}</b></a> ${pill(r)}<div class="sub">${esc(r.x.course)} · ${esc(tn(r.x.main))}</div></div><div class="acts" style="margin:0">${['present','late','absent'].map(k=>`<button class="btn sm ${r.a&&r.a.st===k?'p':''}" data-at="${r.s.id}|${r.x.id}|${ds}|${k}">${AST[k]}</button>`).join('')}</div></div>`).join('')||empty('이 날은 수업이 없어요.')}`;
}

const CH={phone:'전화',visit:'방문',kakao:'카톡',telegram:'텔레그램',other:'기타'};let CN={};
function cnList(sid){const l=CN[sid];if(l===undefined||l==='loading'){if(l===undefined)loadCN(sid);return empty('불러오는 중…')}if(l===null)return empty('면담 메모를 읽지 못했어요.');
 return l.map(n=>`<div class="rec"><b>${esc(String(n.occurred_at).slice(5,10).replace('-','/'))}</b> <span class="sub">${esc(CH[n.channel]||n.channel)}${n.teacher_id?' · '+esc(tn(n.teacher_id)):''}</span><div>${esc(n.summary)}</div>${n.follow_up?`<div class="sub">${n.status==='open'?'할 일':'한 일'}: ${esc(n.follow_up)}${n.follow_up_due?' · '+md(n.follow_up_due):''}</div>`:''}</div>`).join('')||empty('아직 메모가 없어요.')}

const toMin=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
function vBranches(){
 const dr=(F[curM()]&&F[curM()].draft)||null,fee={};(dr||[]).forEach(x=>fee[x.student_id]=x.draft_amount||0);
 const ids=Object.keys(M.T);if(!st.bsel||!M.T[st.bsel])st.bsel=st.who!=='all'&&M.T[st.who]?st.who:ids[0];
 const rows=ids.map(b=>{const l=Object.values(M.S).filter(s=>s.br===b);const at=l.flatMap(s=>s.att),ok=at.filter(a=>['present','late','makeup'].includes(a.st)).length;
  const logs=l.flatMap(s=>s.logs).length,miss=l.reduce((a,s)=>a+s.miss.length,0);
  return {b,n:l.length,min:l.reduce((a,s)=>a+s.wmin,0),fee:dr?l.reduce((a,s)=>a+(fee[s.id]||0),0):null,ar:at.length?Math.round(ok/at.length*100):null,rec:logs+miss?Math.round(logs/(logs+miss)*100):null,miss,at:attnList(l).length}}).filter(r=>r.n);
 const mxFee=Math.max(1,...rows.map(r=>r.fee||0));
 const b=st.bsel,my=M.slots.filter(x=>x.main===b),H=[13,14,15,16,17,18,19,20,21],W=[1,2,3,4,5,6];
 const cnt=(w,h)=>my.filter(x=>x.w===w&&toMin(x.s)<(h+1)*60&&toMin(x.e)>h*60).length;
 const grid=W.map(w=>H.map(h=>cnt(w,h)));const mx=Math.max(1,...grid.flat());
 const busy=new Set();W.forEach((w,i)=>H.forEach((h,j)=>{if(grid[i][j])busy.add(w)}));
 const empties=[];W.forEach((w,i)=>{if(!busy.has(w))return;H.forEach((h,j)=>{if(!grid[i][j])empties.push(`${WD[w]} ${h}시`)})});
 return `<h1>담당 선생님별 성적표</h1><p class="note" style="margin-top:6px">학생은 주담당 선생님 기준으로 묶었어요. 수강료는 ${dr?`${+curM().slice(5,7)}월 초안 기준`:'초안을 읽는 중'}이에요.</p>
 <div class="scroll"><table class="cmp stack"><thead><tr><th>담당 선생님</th><th>학생</th><th>주간 수업</th><th>월 수강료</th><th>기록률</th><th>출결률</th><th>주의</th><th></th></tr></thead><tbody>
 ${rows.map(r=>`<tr class="${r.b===b?'sel':''}"><td><b>${esc(tl(r.b))}</b></td><td class="num">${r.n}명</td><td class="num">${Math.round(r.min/60)}시간</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar" style="flex:1"><i style="width:${(r.fee||0)/mxFee*100}%"></i></div>${r.fee!=null?won(r.fee):'-'}</div></td><td class="num">${r.rec!=null?r.rec+'%':'-'}${r.miss?` <span class="sub">(${r.miss}건 빔)</span>`:''}</td><td class="num">${r.ar!=null?r.ar+'%':'-'}</td><td class="num">${r.at?`<span class="pill r">${r.at}</span>`:0}</td><td><button class="btn sm" data-bsel="${r.b}">시간표 보기</button></td></tr>`).join('')}
 <tr><td><b>합계</b></td><td class="num">${rows.reduce((a,r)=>a+r.n,0)}명</td><td class="num">${Math.round(rows.reduce((a,r)=>a+r.min,0)/60)}시간</td><td class="num">${dr?won(rows.reduce((a,r)=>a+(r.fee||0),0)):'-'}</td><td></td><td></td><td></td><td></td></tr></tbody></table></div>
 <section class="sec"><h2>${esc(tl(b))} 요일·시간별 학생 수</h2><p class="note">진할수록 학생이 많아요. 수업하는 요일의 빈칸은 새 학생을 받을 수 있는 시간이에요.</p>
 <div class="scroll"><table class="heat"><thead><tr><th></th>${W.map(w=>`<th>${WD[w]}</th>`).join('')}</tr></thead><tbody>${H.map((h,j)=>`<tr><th>${h}시</th>${W.map((w,i)=>{const v=grid[i][j];return `<td style="background:${v?`color-mix(in srgb,var(--sl) ${Math.round(15+v/mx*70)}%,var(--bg))`:'transparent'};color:${v/mx>.6?'#fff':'inherit'}">${v||(busy.has(w)?'<span class="sub">빈</span>':'')}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>
 ${empties.length?`<p>수업하는 요일 중 빈 시간 <b>${empties.length}칸</b>: ${esc(empties.slice(0,12).join(', '))}${empties.length>12?' …':''}</p>`:''}</section>`;
}
let KD=null,KDerr='',PAIR=null;// 패드: 연결 목록, 새 연결 코드
function vSettings(){if(KD===null&&!KDerr)loadKD();
 const hm=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
 const live=(KD||[]).filter(x=>!x.revoked_at);
 return `<h1>설정</h1>
 <section class="sec"><h2>입구 패드 연결</h2><p class="note">패드에서 출결 화면(주소 끝 /kiosk/)을 열고, 아래 버튼으로 받은 6자리를 패드에 누르면 연결돼요. 패드에는 로그인이 필요 없어요.</p>
 ${PAIR&&Date.now()<PAIR.until?`<div class="paircode" aria-live="polite"><b>${esc(PAIR.code)}</b><span>${esc(PAIR.name)} · ${hm(PAIR.until)}까지 (10분)</span></div>`:''}
 <form class="acts" data-pair="1"><input name="pname" value="입구 패드${live.length+1}" maxlength="40" aria-label="패드 이름" style="font:inherit;padding:10px;border:1px solid var(--line);border-radius:8px;min-height:44px"><button class="btn p" type="submit">패드 연결 코드 받기</button></form></section>
 <section class="sec"><h2>연결된 패드 ${live.length}대</h2>${KD===null?empty(KDerr||'읽는 중…'):live.map(x=>`<div class="row"><div class="main"><b>${esc(x.name)}</b><div class="sub">연결 ${hm(x.created_at)} · 마지막 사용 ${x.last_seen_at?hm(x.last_seen_at):'아직 없음'}</div></div><button class="btn sm" data-kdoff="${x.id}">연결 끊기</button></div>`).join('')||empty('아직 연결된 패드가 없어요.')}</section>`}
function render(){
 const ae=document.activeElement;if(ae&&ae.closest('#app')&&(ae.tagName==='TEXTAREA'||ae.closest('form')))return;
 const h=location.hash.slice(1)||'today';const sid=h.startsWith('s-')?h.slice(2):'';const v=sid?'students':(NAV.some(n=>n[0]===h)&&navOK(h)?h:'today');
 const apn=AP?AP.appr.length+AP.fb.filter(f=>f.status!=='approved'&&f.status!=='sending').length:0;
 $('nav').innerHTML=NAV.filter(n=>navOK(n[0])).map(([k,l])=>`<a href="#${k}" class="${v===k?'on':''}">${l}${k==='approve'&&apn?`<span class="n">${apn}</span>`:''}</a>`).join('');
 if(!M)return;
 $('app').innerHTML=sid?vStudent(sid):{today:vToday,students:vStudents,teachers:vTeachers,timetable:vTime,fees:vFees,health:vHealth,settings:vSettings,approve:vApprove,attend:vAttend,branches:vBranches}[v]();
 if(v==='branches'&&!F[curM()])watchFees(curM());
 if(v==='fees'&&st.fm)watchFees(st.fm);
 const f=$('fresh');if(f)f.textContent=`${new Date(M.now).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}에 읽은 데이터 · 화면을 켜 두면 1분마다 새로 읽어요`;
}
function fillWho(){const w=$('who');
 if(LOCK&&M.T[LOCK]){st.who=LOCK;w.innerHTML=`<option value="${LOCK}">${esc(M.T[LOCK].label)} 보기</option>`;w.value=LOCK;w.disabled=true;return}
 w.disabled=false;w.innerHTML=`<option value="all">원장님 · 전체</option>`+Object.keys(M.T).map(i=>`<option value="${i}">${esc(M.T[i].label)} 보기</option>`).join('');if(st.who!=='all'&&!M.T[st.who])st.who='all';w.value=st.who}
function apply(d){D=d;M=build(d);fillWho();if(!F[curM()])watchFees(curM());render();setLive(true)}
$('who').addEventListener('change',e=>{st.who=e.target.value;save();render()});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-cn]');if(!f)return;e.preventDefault();addCN(f)});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.mv&&e.target.value)write({mv:e.target.dataset.mv,to:e.target.value})});
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
document.addEventListener('input',e=>{if(e.target.id&&e.target.id.startsWith('fbt-')){fbDraft[e.target.id.slice(4)]=e.target.value;return}if(e.target.id==='q'){st.q=e.target.value;const p=e.target.selectionStart;render();const q=$('q');q.focus();q.setSelectionRange(p,p)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-bsel],[data-at],[data-sc],[data-scall],[data-ad],[data-go],[data-who],[data-f],[data-f2],[data-day],[data-t],[data-fm],[data-apok],[data-apno],[data-fbok],[data-fbsave],[data-fbhold],[data-fbcancel],[data-fball],[data-sel],[data-selall],[data-selnone]');if(!b)return;const d=b.dataset;
 if(d.apok||d.apno||d.fbok||d.fbsave||d.fbhold||d.fbcancel||d.fball){act(d);return}
 if(d.at||d.sc||d.scall){write(d);return}
 if(d.ad){st.ad=d.ad;render();return}
 if(d.bsel){st.bsel=d.bsel;render();return}
 if(d.go){e.preventDefault();const g=document.getElementById(d.go);g&&g.scrollIntoView();return}
 if(d.sel){apSel[d.sel]=b.checked;render();return}
 if(d.selall||d.selnone){(AP?AP.fb:[]).forEach(f=>{if(['held','drafted','in_review'].includes(f.status))apSel[f.id]=!!d.selall});render();return}
 if(d.who){st.who=d.who;save()}else if(d.f){st.f=d.f;return}else if(d.f2)st.f=d.f2;else if(d.day)st.day=+d.day;else if(d.t){st.tsel=d.t;save()}else if(d.fm){st.fm=d.fm}
 render()});
render();
// ---- 데이터 읽는 층 (한 곳): Supabase Auth 매직링크/6자리 코드 로그인 + RLS 걸린 RPC·뷰만 읽음 ----
const C=window.APP_CONFIG||{};
const SK='tw-app-session';
let sess=null;try{sess=JSON.parse(localStorage.getItem(SK)||'null')}catch(e){}
const H0=()=>({apikey:C.anonKey,'Content-Type':'application/json'});
function keep(j){sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(+j.expires_in||3600)*1000,email:(j.user&&j.user.email)||(sess&&sess.email)||''};try{localStorage.setItem(SK,JSON.stringify(sess))}catch(e){}}
function drop(){sess=null;try{localStorage.removeItem(SK);localStorage.removeItem('tw-app-cache')}catch(e){}}
async function req(path,opt){const r=await fetch(C.url+path,{credentials:'omit',cache:'no-store',...opt});const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){j=t}
 if(!r.ok){const e=new Error((j&&(j.error_description||j.msg||j.message))||('HTTP '+r.status));e.status=r.status;e.body=j;throw e}return j}
async function tok(){if(!sess)throw Object.assign(new Error('login'),{status:401});
 if(Date.now()<sess.expires_at-60000)return sess.access_token;
 try{keep(await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H0(),body:JSON.stringify({refresh_token:sess.refresh_token})}))}catch(e){if(e.status>=400&&e.status<500){drop();e.status=401}throw e}
 return sess.access_token}
const api={
 // 로그인 메일 보내기(링크 + 6자리 코드). 초대(member_invites)된 이메일이면 첫 로그인 때 권한이 붙음
 async sendLink(email){await req('/auth/v1/otp?redirect_to='+encodeURIComponent(location.origin+location.pathname),{method:'POST',headers:H0(),body:JSON.stringify({email,create_user:true})})},
 async verifyCode(email,token){keep(await req('/auth/v1/verify',{method:'POST',headers:H0(),body:JSON.stringify({type:'email',email,token})}))},
 async me(){return req('/auth/v1/user',{headers:{...H0(),Authorization:'Bearer '+(await tok())}})},
 async logout(){try{await req('/auth/v1/logout',{method:'POST',headers:{...H0(),Authorization:'Bearer '+(await tok())}})}catch(e){}drop()},
 async rpc(fn,args){const t=await tok();try{return await req('/rest/v1/rpc/'+fn,{method:'POST',headers:{...H0(),Authorization:'Bearer '+t},body:JSON.stringify(args||{})})}catch(e){if(e.status===401)drop();throw e}},
 async patch(path,body){const t=await tok();return req('/rest/v1/'+path,{method:'PATCH',headers:{...H0(),Authorization:'Bearer '+t,Prefer:'return=representation'},body:JSON.stringify(body)})},
 // 승인함 쓰기: approvals 는 approval_decide RPC(텔레그램 버튼과 같은 결과). 학부모 피드백은 RLS(본사만 update) 걸린 표를 대기 상태일 때만 바꿈(전용 RPC 나오면 feedback 만 교체).
 async decideApproval(id,ok){const r=await api.rpc('approval_decide',{p_id:+id,p_action:ok?'approve':'reject'});if(r&&r.ok===false){const e=new Error(r.message||'처리하지 못했어요');e.user=true;throw e}return [r]},
 async feedback(id,action,text){const b={updated_at:new Date().toISOString()};if(text!=null)b.draft_text=text;if(action==='approve'){b.status='approved';b.reviewed_at=b.updated_at;b.send_after=b.updated_at}else if(action==='hold')b.status='held';else if(action==='cancel')b.status='cancelled';
  return api.patch(`parent_feedback?id=eq.${+id}&status=in.(drafted,in_review,held)`,b)},
 async attendance(sid,sch,date,status){return api.rpc('attendance_mark',{p_student:sid,p_schedule:sch||null,p_date:date,p_status:status})},
 async staffConfirm(sch,t,role){return api.rpc('staff_confirm',{p_schedule:sch,p_teacher:t,p_role:role||'main'})},
 async staffConfirmTeacher(t){return api.rpc('staff_confirm_teacher',{p_teacher:t})},
 async staffSetMain(sch,t){return api.rpc('staff_set_main',{p_schedule:sch,p_teacher:t})},
 async counseling(sid){return api.get(`counseling_notes?student_id=eq.${sid}&order=occurred_at.desc&limit=30&select=occurred_at,channel,teacher_id,summary,follow_up,follow_up_due,status`)},
 async counselingAdd(sid,o){return api.rpc('counseling_add',{p_student:sid,p_summary:o.sm,p_channel:o.ch,p_follow_up:o.fu||null,p_follow_up_due:o.due||null})},
 async get(path){const t=await tok();return req('/rest/v1/'+path,{headers:{...H0(),Authorization:'Bearer '+t}})},
};
function setLive(ok,msg){const l=$('live');if(!l)return;l.textContent=msg||(ok?'연결됨':'연결 안 됨');l.classList.toggle('off',!ok)}
let lEmail='';const IOSAPP=!!(navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
const pend={get(){try{const p=JSON.parse(localStorage.getItem('tw-login-pending')||'null');return p&&Date.now()-p.t<3600000?p.e:''}catch(e){return ''}},set(e){try{e?localStorage.setItem('tw-login-pending',JSON.stringify({e,t:Date.now()})):localStorage.removeItem('tw-login-pending')}catch(x){}}};
function showLogin(msg,step){$('shell').hidden=true;$('login').hidden=false;const code=step==='code';
 $('embox').hidden=code;$('codebox').hidden=!code;$('lbtn').textContent=code?'로그인':'로그인 메일 받기';$('back').hidden=!code;
 $('lform').dataset.step=code?'code':'email';$('lhelp').textContent=code?(IOSAPP?`${lEmail} 로 메일을 보냈어요. 메일의 링크는 누르지 말고, 메일에 있는 숫자를 아래에 넣어 주세요. (홈 화면 앱은 링크로는 로그인이 안 돼요)`:`${lEmail} 로 메일을 보냈어요. 메일에 있는 숫자를 아래에 넣어 주세요. 메일의 링크를 눌러도 돼요.`):'원장님 이메일을 넣으면 로그인 메일이 가요. 비밀번호는 없어요.';$('havecode').hidden=code||!pend.get();
 $('lmsg').textContent=msg||'';if(code)setTimeout(()=>$('code').focus(),50)}
function showShell(){$('login').hidden=true;$('shell').hidden=false;$('me').textContent=sess&&sess.email||''}
let loading=false,pollT=null,hT=0,ACC=null;
async function load(){if(loading||!sess)return;loading=true;setLive(true,'읽는 중');
 try{if(!ACC){try{ACC=await api.rpc('my_access')}catch(e){if(e.status===401)throw e;ACC=[]}}
  if(Array.isArray(ACC)&&!ACC.length){setLive(false,'권한 없음');$('app').innerHTML=`<div class="brief"><h2>이 계정은 아직 학원에 연결되지 않았어요</h2><p>${esc(sess.email)} 로 로그인했어요. 초대된 이메일인지 확인해 주세요.</p></div>`;return}
  const a=ACC&&(ACC.find(x=>!x.branch_id&&['owner','hq_admin'].includes(x.role))||ACC[0]);if(a){$('acad').textContent=a.academy||'학원';$('scope').textContent=a.branch||'';
   // 본사 관리자가 아니면 자기(선생님) 분점만: my_access 의 teacher_id 사용
   FEE=['owner','hq_admin'].includes(a.role)&&!a.branch_id;LOCK=FEE?null:(a.teacher_id||null)}
  const d=await api.rpc('dashboard_snapshot');
  try{localStorage.setItem('tw-app-cache',JSON.stringify(d))}catch(e){}
  apply(d);
  loadAp();
  api.get(`attendance?source=eq.kiosk&date=eq.${dstr(M.today)}&select=check_in_at&order=check_in_at.desc.nullslast`).then(r=>{const t=r&&r[0]&&r[0].check_in_at;KT={n:(r||[]).length,last:t?new Date(t).toTimeString().slice(0,5):'-'}}).catch(()=>{KT=null}).finally(()=>{if(location.hash==='#attend')render()});
  if(Date.now()-hT>300000){hT=Date.now();api.get('data_health?select=*&order=count.desc').then(h=>{H=(h||[]).sort((a,b)=>(b.level==='warn')-(a.level==='warn')||b.count-a.count);Herr=''}).catch(()=>{Herr='점검 표를 읽지 못했어요.'}).then(()=>api.get('mathflat_students_raw?link_status=in.(ambiguous,not_found,pending)&select=name,grade,link_status,link_note&order=name').then(r=>{MF=r||[]}).catch(()=>{})).finally(()=>{const x=location.hash;if(x==='#health'||x===''||x==='#today')render()})}
 }catch(e){if(e.status===401){showLogin('로그인이 끝났어요. 다시 로그인해 주세요.');return}
  setLive(false,navigator.onLine?'읽지 못함 · 1분 뒤 다시':'오프라인 · 저장된 화면');if(!M)$('app').innerHTML=`<div class="brief"><h2>학원 자료를 읽지 못했어요</h2><p>${navigator.onLine?'잠시 후 새로고침을 눌러 주세요.':'인터넷 연결을 확인해 주세요.'}</p></div>`}
 finally{loading=false}}
function poll(){clearInterval(pollT);pollT=setInterval(()=>{if(!document.hidden)load()},60000)}
function refresh(){hT=0;Object.keys(F).forEach(k=>delete F[k]);Object.keys(fw).forEach(k=>delete fw[k]);load()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sess&&M&&Date.now()-new Date(M.now)>55000)load()});
addEventListener('online',()=>load());
// 당겨서 새로고침(폰)
{let y0=null,pulled=false;addEventListener('touchstart',e=>{y0=scrollY<=0?e.touches[0].clientY:null;pulled=false},{passive:true});
 addEventListener('touchmove',e=>{if(y0!=null&&e.touches[0].clientY-y0>90&&!pulled){pulled=true;setLive(true,'놓으면 새로 읽어요')}},{passive:true});
 addEventListener('touchend',()=>{if(pulled)refresh();y0=null;pulled=false})}
function startApp(){showShell();try{const c=JSON.parse(localStorage.getItem('tw-app-cache')||'null');if(c&&!M){apply(c);setLive(false,'저장된 화면 · 새로 읽는 중')}}catch(e){}load();poll()}
function boot(){
 if(!C.anonKey){showLogin('앱 설정(config.js)에 Supabase 공개 키가 아직 없어요.');return}
 // 메일 링크를 누르고 돌아온 경우: 주소 # 뒤에 토큰이 붙어 옴
 const hp=new URLSearchParams(location.hash.slice(1));
 if(hp.get('access_token')){keep({access_token:hp.get('access_token'),refresh_token:hp.get('refresh_token'),expires_in:hp.get('expires_in')});history.replaceState(null,'',location.pathname);
  api.me().then(u=>{sess.email=u&&u.email||'';keep(sess)}).catch(()=>{}).finally(startApp);return}
 if(hp.get('error_description')){history.replaceState(null,'',location.pathname);showLogin('로그인 링크가 만료됐거나 이미 쓰였어요. 다시 받아 주세요.');return}
 if(!sess){const pe=pend.get();if(pe){lEmail=pe;showLogin('','code')}else showLogin();return}
 startApp()}
$('lform').addEventListener('submit',async e=>{e.preventDefault();const m=$('lmsg');
 try{if($('lform').dataset.step==='code'){const c=$('code').value.replace(/\D/g,'');if(c.length<6){m.textContent='메일에 있는 6자리 숫자를 넣어 주세요.';return}
   m.textContent='확인 중…';await api.verifyCode(lEmail,c);$('code').value='';pend.set('');startApp();return}
  lEmail=$('em').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lEmail)){m.textContent='이메일 주소를 확인해 주세요.';return}
  m.textContent='보내는 중…';await api.sendLink(lEmail);pend.set(lEmail);showLogin('','code')}
 catch(err){m.textContent=err.status===429?'잠시 뒤에 다시 시도해 주세요(메일은 1분에 한 번).':err.status===401||err.status===403?'숫자가 맞지 않거나 시간이 지났어요. 메일을 다시 받아 주세요.':'처리하지 못했어요: '+(err.message||'')}});
$('back').addEventListener('click',()=>{pend.set('');showLogin()});
$('havecode').addEventListener('click',()=>{lEmail=pend.get();if(lEmail)showLogin('','code')});
$('out').addEventListener('click',async()=>{await api.logout();M=null;D=null;ACC=null;AP=null;$('app').innerHTML='';showLogin('로그아웃했어요.')});
$('reload').addEventListener('click',refresh);
function loadKD(){KDerr='';api.rpc('kiosk_devices_list').then(r=>{KD=r||[]}).catch(()=>{KD=null;KDerr='패드 목록을 읽지 못했어요.'}).finally(()=>{if(location.hash==='#settings')render()})}
document.addEventListener('submit',async e=>{const f=e.target.closest('form[data-pair]');if(!f)return;e.preventDefault();const name=f.querySelector('[name=pname]').value.trim()||'입구 패드';
 try{const r=await api.rpc('kiosk_pair_start',{p_name:name});PAIR={code:r.code,name,until:Date.now()+(r.expires_in_min||10)*60000};document.activeElement&&document.activeElement.blur();render();setTimeout(()=>{KD=null;loadKD()},60000)}
 catch(err){toast(err.message&&!/^HTTP/.test(err.message)?err.message:'코드를 받지 못했어요')}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-kdoff]');if(!b)return;b.disabled=true;
 try{await api.rpc('kiosk_device_revoke',{p_id:b.dataset.kdoff});toast('연결을 끊었어요');KD=null;loadKD()}catch(err){b.disabled=false;toast('끊지 못했어요')}});

async function loadAp(){try{const since=new Date(Date.now()-3*864e5).toISOString();
 const [appr,fb,sent]=await Promise.all([api.get('approvals?status=eq.pending&order=created_at.desc&select=id,kind,title,body,payload,created_at,owner_title,owner_summary,owner_labels').catch(()=>api.get('approvals?status=eq.pending&order=created_at.desc&select=id,kind,title,body,payload,created_at')),
  api.get('parent_feedback?status=in.(drafted,in_review,held,approved,sending,failed)&order=lesson_date.desc&limit=300&select=id,student_id,lesson_date,draft_text,teacher_note,status,version,reviewer_teacher_id,fail_reason'),
  api.get(`parent_feedback?status=eq.sent&sent_at=gte.${encodeURIComponent(since)}&select=id`)]);
 AP={appr:appr||[],fb:fb||[],sent:(sent||[]).length};APerr=''}catch(e){if(!AP)APerr=e.status===404?'승인함 표가 아직 준비되지 않았어요.':'승인함을 읽지 못했어요.'}
 const x=location.hash;if(x==='#approve'||x===''||x==='#today'||document.querySelector('#nav'))render()}
async function act(d){const id=d.apok||d.apno||d.fbok||d.fbsave||d.fbhold||d.fbcancel;let r,msg;
 try{if(d.apok||d.apno){r=await api.decideApproval(id,!!d.apok);msg=d.apok?'승인했어요':'거절했어요'}
  else if(d.fball){const ids=AP.fb.filter(f=>apSel[f.id]&&['held','drafted','in_review'].includes(f.status)).map(f=>f.id);let ok=0;
   for(const i of ids){const t=document.getElementById('fbt-'+i);const x=await api.feedback(i,'approve',t?t.value:null);if(x&&x.length)ok++;delete apSel[i];delete fbDraft[i]}
   toast(`${ok}건 승인했어요${ok<ids.length?` (${ids.length-ok}건은 이미 처리됨)`:''}`);await loadAp();return}
  else{const t=document.getElementById('fbt-'+id);const txt=t?t.value.trim():null;if(txt==='')return toast('글이 비어 있어요');
   const a=d.fbok?'approve':d.fbhold?'hold':d.fbcancel?'cancel':'save';r=await api.feedback(id,a,txt);delete fbDraft[id];msg={approve:'승인했어요. 곧 보내요',hold:'보류했어요',cancel:'보내지 않기로 했어요',save:'고쳤어요'}[a];delete apSel[id]}
  toast(r&&r.length?msg:'이미 다른 곳에서 처리됐어요');await loadAp()}
 catch(e){toast(e.user?e.message:e.status===401||e.status===403?'승인 권한이 없는 계정이에요':'저장하지 못했어요. 다시 눌러 주세요');loadAp()}}
function toast(m){let t=$('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2200)}

async function write(d){try{
 if(d.at){const [sid,sch,ds,k]=d.at.split('|');const r=await api.attendance(sid,sch,ds,k);if(!r||r.ok===false)return toast((r&&r.message)||'저장하지 못했어요');
  const s=M.S[sid];s.att=s.att.filter(a=>!(a.d===ds&&a.sch===sch));s.att.push({sid,sch,d:ds,st:k});render();toast(`${s.n} ${AST[k]}으로 저장했어요`)}
 else if(d.sc){const [sch,t,role]=d.sc.split('|');const x=M.slots.find(x=>x.id===sch);const roles=role==='*'?(x?x.staff.filter(a=>a.t===t&&!a.ok).map(a=>a.r):[]):[role];
  for(const r0 of roles){const r=await api.staffConfirm(sch,t,r0);if(!r||r.ok===false)return toast((r&&r.message)||'저장하지 못했어요');x&&x.staff.forEach(a=>{if(a.t===t&&a.r===r0)a.ok=true});if(x&&r0==='main')x.mainOk=true}
  render();toast('확정했어요')}
 else if(d.scall){const t=d.scall;const r=await api.staffConfirmTeacher(t);if(!r||r.ok===false)return toast((r&&r.message)||'저장하지 못했어요');
  M.slots.forEach(x=>x.staff.forEach(a=>{if(a.t===t&&!a.ok){a.ok=true;if(a.r==='main')x.mainOk=true}}));render();toast(`${r.count??''}칸 확정했어요`)}
 else if(d.mv){const r=await api.staffSetMain(d.mv,d.to);if(!r||r.ok===false)return toast((r&&r.message)||'저장하지 못했어요');
  const x=M.slots.find(x=>x.id===d.mv);if(x){x.staff=x.staff.filter(a=>a.r!=='main');x.staff.push({t:d.to,r:'main',ok:true});x.main=d.to;x.mainOk=true}render();toast(`${M.T[d.to].n} 선생님으로 바꿨어요`)}
 setTimeout(load,1500)}catch(e){toast(e.status===404?'이 기능은 DB 준비 후 쓸 수 있어요':e.status===401||e.status===403?'권한이 없는 계정이에요':'저장하지 못했어요. 다시 눌러 주세요')}}

async function loadCN(sid){CN[sid]='loading';try{CN[sid]=await api.counseling(sid)||[]}catch(e){CN[sid]=null}if(location.hash==='#s-'+sid)render()}
async function addCN(f){const E=n=>f.querySelector(`[name=${n}]`);const o={ch:E('ch').value,sm:E('sm').value.trim(),fu:E('fu').value.trim(),due:E('due').value};if(!o.sm)return toast('면담 내용을 적어 주세요');
 const b=f.querySelector('button');b.disabled=true;try{const r=await api.counselingAdd(f.dataset.cn,o);if(!r||r.ok===false){toast((r&&r.message)||'저장하지 못했어요');return}
  E('sm').value='';E('fu').value='';E('due').value='';delete CN[f.dataset.cn];toast('메모를 남겼어요');render()}
 catch(e){toast(e.status===404?'이 기능은 DB 준비 후 쓸 수 있어요':'저장하지 못했어요')}finally{b.disabled=false}}

boot();
}
