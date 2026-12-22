/* GPL Elanor add-on: load after the dashboard's main <script>. */
(()=>{
let all=[],rows=[],view='detail',sort=['timestamp',-1],chan=null;
const $=id=>document.getElementById(id);
const F=[['pnl','PNL Head','pnlHead'],['manager','Manager','manager'],['tl','Team Lead','teamLead'],['emp','Employee','employee'],['cluster','Cluster','cluster'],['closure','Closure','closure'],['type','Type','visitType'],['family','Family','family'],['time','Visit Time','visitTime']];
const C=[['cluster','Cluster'],['manager','Manager'],['employee','SE'],['customer','Customer'],['phone','Phone'],['timestamp','Created'],['family','Family'],['visitTime','Time'],['requirement','Requirements'],['closure','Closure'],['visitType','Type'],['remark','Remark']];
const fam=v=>v?'+'+v:'';
document.head.insertAdjacentHTML('beforeend',`<style>
.dash-tab[data-dash="visitdone"],#visitdoneDash{display:none!important}
.dash-tab[data-dash="gplelanor"]{background:linear-gradient(135deg,#9E1B32,#0B5D3B);color:#fff;box-shadow:inset 0 0 0 1px #C9A24B}
.dash-tab[data-dash="gplelanor"]:hover,.dash-tab[data-dash="gplelanor"].active{background:linear-gradient(135deg,#0B5D3B,#9E1B32);color:#fff;box-shadow:0 0 0 2px #C9A24B}
#gplDash .ge-menu:not([hidden]){display:flex;flex-direction:column;gap:4px;position:absolute;right:0;top:34px;z-index:60;background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:6px;box-shadow:0 12px 28px rgba(15,23,42,.18)}
#gplDash .ge-menu .clear-btn{white-space:nowrap;text-align:left}
#gplDash .metric-card{border-top:3px solid #9E1B32}#gplDash th{background:#0B3B2A!important;color:#F6E3A5}
</style>`);
document.querySelector('.dash-tab[data-dash="visitdone"]').insertAdjacentHTML('afterend',`<button class="dash-tab" data-dash="gplelanor" onclick="switchDashboard('gplelanor')">🎄 GPL Elanor Event <span class="tab-badge" id="tabBadge-gpl">0</span></button>`);
$('dashPanel').insertAdjacentHTML('beforeend',`<div id="gplDash" style="display:none">
<div class="metrics-row kpi-banner">${[['total','🎄','Total RSVPs'],['guests','🎁','Expected guests'],['visits','⭐','Visit / VC'],['ses','🎅','Executives']].map(([k,i,l])=>`<div class="metric-card"><div class="metric-icon">${i}</div><div class="metric-body"><div class="metric-value" id="gem-${k}">—</div><div class="metric-label">${l}</div></div></div>`).join('')}</div>
<input type="search" id="ge-globalSearch" placeholder="Search client, phone, SE…" hidden>
<div class="filters-bar"><div class="filters-grid">${F.map(([k,l])=>`<div class="filter-item"><label>${l}</label><select id="ge-${k}Filter"><option value="">All</option></select></div>`).join('')}
<div class="filter-item"><label>Customer</label><input id="ge-custFilter"></div><div class="filter-item"><label>Phone</label><input id="ge-phoneFilter"></div>
<div class="filter-item"><label>&nbsp;</label><div class="filter-actions"><button class="clear-btn" id="ge-clear">Clear</button><button class="clear-btn" id="ge-view">Pivot</button><span id="ge-dl" style="display:none;position:relative"><button class="clear-btn" id="ge-dlbtn" type="button">⬇ Download ▾</button><div class="ge-menu" id="ge-dlmenu" hidden><button class="clear-btn" data-dl="all" type="button">All clients</button><button class="clear-btn" data-dl="today" type="button">Today's clients</button></div></span></div></div></div></div>
<div class="table-meta"><div class="row-count" id="ge-count">Loading…</div></div>
<div class="table-wrap"><table id="ge-table"><thead></thead><tbody></tbody></table></div></div>`);
function options(){
 let pool=all;
 F.forEach(([k,l,p],i)=>{const vals=[...new Set((i<4?pool:all).map(r=>r[p]).filter(Boolean))].sort();fillSelect(`ge-${k}Filter`,vals,'All');const s=$(`ge-${k}Filter`).value;if(i<4&&s)pool=pool.filter(r=>r[p]===s)});
}
function apply(){
 options();
 const q=$('ge-globalSearch').value.trim().toLowerCase(),c=$('ge-custFilter').value.trim().toLowerCase(),ph=$('ge-phoneFilter').value.trim();
 rows=all.filter(r=>F.every(([k,,p])=>{const s=$(`ge-${k}Filter`).value;return!s||r[p]===s})&&r.customer.toLowerCase().includes(c)&&r.phone.includes(ph)&&(!q||Object.values(r).join(' ').toLowerCase().includes(q)));
 rows.sort((a,b)=>sort[0]==='timestamp'?(Date.parse(a.timestamp)-Date.parse(b.timestamp))*sort[1]:String(a[sort[0]]).localeCompare(String(b[sort[0]]),undefined,{numeric:true})*sort[1]);
 draw();
}
function draw(){
 $('ge-dl').style.display=isAdmin()?'inline-block':'none';
 $('gem-total').textContent=rows.length;
 $('gem-guests').textContent=rows.reduce((s,r)=>s+1+(+r.family||0),0);
 $('gem-visits').textContent=rows.filter(r=>r.visitType==='Visit').length+' / '+rows.filter(r=>r.visitType==='VC').length;
 $('gem-ses').textContent=new Set(rows.map(r=>r.employee)).size;
 $('tabBadge-gpl').textContent=rows.length;
 $('ge-count').textContent=rows.length+' RSVP(s)';
 const head=document.querySelector('#ge-table thead'),body=document.querySelector('#ge-table tbody');
 if(view==='pivot'){
  const g={};rows.forEach(r=>{const x=g[r.teamLead+'|'+r.employee]||=[r.teamLead,r.employee,0,0,0,0,0,0];if(r.family)x[+r.family+1]++;x[6]++;x[7]+=1+(+r.family||0)});
  head.innerHTML='<tr>'+['Team Lead','Employee','+1','+2','+3','+4','RSVPs','Guests'].map(h=>`<th>${h}</th>`).join('')+'</tr>';
  body.innerHTML=Object.values(g).map(x=>'<tr>'+x.map(v=>`<td>${esc(String(v))}</td>`).join('')+'</tr>').join('');
 }else{
  head.innerHTML='<tr>'+C.map(([k,l])=>`<th class="sortable${sort[0]===k?(sort[1]>0?' asc':' desc'):''}" data-k="${k}">${l}</th>`).join('')+'<th>Convert</th></tr>';
  body.innerHTML=rows.map((r,i)=>`<tr class="clickable-row" data-i="${i}">${C.map(([k])=>k==='remark'?remarkCell(r.remark):`<td style="white-space:nowrap">${esc(k==='family'?fam(r.family):k==='timestamp'?fmtCreated(r.timestamp):r[k])}</td>`).join('')}<td><button class="convert-btn" data-c="${i}" title="Convert to FN client">⋮</button></td></tr>`).join('')||`<tr><td colspan="12" class="no-data">No RSVPs match these filters</td></tr>`;
 }
 syncDataLabels('ge-table');
}
function detail(r){
 const f=(label,value)=>({label,value});
 $('visitModalCustomerName').textContent=r.customer;
 $('visitDetailGrid').innerHTML=dcCard('Customer',[f('Name',r.customer),f('Phone',r.phone),f('Family attending',fam(r.family)),f('Sales Executive',r.employee),f('Team Leader',r.teamLead),f('Manager',r.manager),f('PNL Head',r.pnlHead),f('Cluster',r.cluster)])+
 dcCard('Event visit',[f('Project',r.project),f('Developer',r.developer),f('Date',r.visitDate),f('Time',r.visitTime),f('Type',r.visitType),f('Closure',r.closure)])+
 dcText('Remarks',[{label:'Requirements',value:r.requirement},{label:'Notes',value:r.remark}]);
 $('visitDetailModal').classList.add('open');document.body.style.overflow='hidden';
}
const IST='Asia/Kolkata';
const ymd=d=>new Intl.DateTimeFormat('en-CA',{timeZone:IST}).format(d);
const fmtCreated=t=>{const d=new Date(t);return isNaN(d)?'—':d.toLocaleString('en-IN',{timeZone:IST,day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})};
async function fetchAll(since){
 let out=[];
 for(let o=0;;o+=1000){
  let q=supabaseClient.from('gpl_elanor_rsvp').select('*').order('submitted_at',{ascending:false}).order('id').range(o,o+999);
  if(since)q=q.gte('submitted_at',since);
  const{data,error}=await q;if(error)throw error;
  out=out.concat(data);if(data.length<1000)break;
 }
 return out;
}
async function load(){
 try{all=(await fetchAll()).map(r=>({...mapVisitRow(r),family:String(r.family_members||'')}));apply()}
 catch(e){$('ge-count').textContent='Failed to load: '+e.message}
}
const cell=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
function toCsv(rows){
 const H=['Created Date','Created Time (IST)','Cluster','PNL Head','Manager','Team Lead','Sales Executive','Customer','Phone','Family Members','Project','Developer','Visit Date','Visit Time','Requirements','Closure','Type','Remark'];
 const L=[H.map(cell).join(',')];
 rows.forEach(r=>{const d=new Date(r.submitted_at);
  L.push([ymd(d),d.toLocaleTimeString('en-IN',{timeZone:IST,hour:'2-digit',minute:'2-digit'}),r.cluster,r.pnl_head,r.manager,r.team_lead,r.employee_name,r.customer_name].map(cell).join(',')
   +',"=""'+String(r.phone||'').replace(/\D/g,'')+'""",'
   +[r.family_members||'',r.project_name,r.developer_name,r.visit_date,r.visit_time,r.requirements,r.closure_chance,r.visit_type,r.remark].map(cell).join(','));});
 return '\ufeff'+L.join('\r\n');
}
async function dl(kind){
 if(!isAdmin())return;
 $('ge-dlmenu').hidden=true;
 const today=kind==='today',day=ymd(new Date());
 showQuickToast('Preparing download…');
 try{
  const rows=await fetchAll(today?new Date(day+'T00:00:00+05:30').toISOString():null);
  if(!rows.length){showQuickToast('No RSVPs created today','err');return}
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([toCsv(rows)],{type:'text/csv;charset=utf-8'}));
  a.download=`gpl-elanor-rsvp-${today?'today':'all'}-${day}.csv`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  showQuickToast(`Downloaded ${rows.length} RSVP(s)`,'ok');
 }catch(e){showQuickToast('Download failed: '+(e.message||e),'err')}
}
$('gplDash').addEventListener('input',e=>{if(e.target.matches('#ge-globalSearch,#ge-custFilter,#ge-phoneFilter'))apply()});
$('gplDash').addEventListener('change',e=>{if(e.target.matches('select'))apply()});
document.addEventListener('click',e=>{if(!e.target.closest('#ge-dl'))$('ge-dlmenu').hidden=true});
$('gplDash').addEventListener('click',e=>{
 const dlb=e.target.closest('[data-dl]');if(dlb){dl(dlb.dataset.dl);return}
 if(e.target.closest('#ge-dlbtn')){$('ge-dlmenu').hidden=!$('ge-dlmenu').hidden;return}
 const c=e.target.closest('[data-c]'),tr=e.target.closest('tr[data-i]'),th=e.target.closest('th[data-k]');
 if(c)convertToFN(rows[c.dataset.c]);else if(tr)detail(rows[tr.dataset.i]);
 else if(th){sort=[th.dataset.k,sort[0]===th.dataset.k?-sort[1]:1];apply()}
});
$('ge-clear').onclick=()=>{$('gplDash').querySelectorAll('select,input').forEach(x=>x.value='');apply()};
$('ge-view').onclick=e=>{view=view==='detail'?'pivot':'detail';e.target.textContent=view==='detail'?'Pivot':'Detail';draw()};
HS_MAP.gplelanor='ge';
const sw=switchDashboard;
switchDashboard=w=>{sw(w);if(isLoanDept())return;
 $('gplDash').style.display=w==='gplelanor'?'block':'none';
 document.querySelectorAll('.dash-tab').forEach(t=>t.classList.toggle('active',t.dataset.dash===w));syncHdrSearch()};
const loan=setupLoanDeptView;
setupLoanDeptView=()=>{loan();document.querySelectorAll('.dash-tab').forEach(t=>t.style.display=t.dataset.dash==='fnclients'?'block':'none')};
const la=loadAllSections;
loadAllSections=async x=>{await Promise.all([la(x),load()])};
const live=startAutoRefresh;
startAutoRefresh=()=>{live();if(chan)supabaseClient.removeChannel(chan);chan=null;if(isLoanDept())return;
 chan=supabaseClient.channel('gpl-elanor-live').on('postgres_changes',{event:'*',schema:'public',table:'gpl_elanor_rsvp'},()=>auth&&load()).subscribe()};
const ra=refreshAll;refreshAll=()=>{ra();if(auth&&!isLoanDept())load()};
const cl=clearActiveFilters;clearActiveFilters=()=>activeDash==='gplelanor'?$('ge-clear').click():cl();
})();
