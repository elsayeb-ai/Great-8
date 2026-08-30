const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
let token=localStorage.getItem("barshe_token"), me=null, config=null, project=null, activities=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
const money=n=>new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n)||0);
function toast(m){$("#toast").textContent=m;$("#toast").style.display="block";setTimeout(()=>$("#toast").style.display="none",2800)}
async function api(url,opt={}){opt.headers={...(opt.headers||{}),...(token?{Authorization:"Bearer "+token}:{})};if(opt.body&&typeof opt.body!=="string"){opt.headers["Content-Type"]="application/json";opt.body=JSON.stringify(opt.body)}const r=await fetch(url,opt);const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Request failed");return d}
function logout(){localStorage.removeItem("barshe_token");token=null;me=null;renderAuth()}
async function init(){try{config=await api("/api/config");if(token)me=await api("/api/me");}catch(e){token=null;localStorage.removeItem("barshe_token")}me?renderApp():renderAuth()}
function renderNav(){ $("#nav").innerHTML=me?`<span class="pill">${esc(me.role)}: ${esc(me.name)}</span><button class="btn secondary" onclick="logout()">Logout</button>`:""; }
function renderAuth(){
 renderNav();$("#app").innerHTML=`<div class="auth card"><h1>Barshe Cost Estimator</h1><p class="muted">Client accounts are separate from the protected Administrator portal.</p>
 <div class="tabs"><button class="btn primary" onclick="showClientLogin()">Client Login</button><button class="btn secondary" onclick="showRegister()">Register</button><button class="btn secondary" onclick="showAdminLogin()">Admin Login</button></div><div id="authbox"></div></div>`;showClientLogin()
}
function pwField(id,placeholder){return `<div class="pwrap"><input id="${id}" type="password"${placeholder?` placeholder="${placeholder}"`:""}><button type="button" class="pwtoggle" tabindex="-1" onclick="togglePw('${id}',this)" aria-label="Show password">👁</button></div>`}
function togglePw(id,btn){const el=$("#"+id);if(!el)return;if(el.type==="password"){el.type="text";btn.textContent="🙈";btn.setAttribute("aria-label","Hide password")}else{el.type="password";btn.textContent="👁";btn.setAttribute("aria-label","Show password")}}
function showClientLogin(){$("#authbox").innerHTML=`<h2>Client login</h2><label>Email<input id="email"></label><label>Password${pwField("password")}</label><button class="btn primary" style="margin-top:12px;width:100%" onclick="clientLogin()">Login</button><p class="muted" style="margin-top:10px;text-align:right"><a href="#" onclick="showForgotPassword();return false">Forgot password?</a></p>`}
function showRegister(){$("#authbox").innerHTML=`<h2>Create client account</h2><div class="grid"><label>Name<input id="name"></label><label>Phone<input id="phone"></label><label>Email<input id="email"></label><label>Password${pwField("password","Minimum 8 characters")}</label></div><button class="btn primary" style="margin-top:14px;width:100%" onclick="register()">Create account</button>`}
function showAdminLogin(){$("#authbox").innerHTML=`<h2>Administrator login</h2><p class="muted">Administrator accounts cannot be created from this public registration form.</p><label>Email<input id="email"></label><label>Password${pwField("password")}</label><button class="btn primary" style="margin-top:12px;width:100%" onclick="adminLogin()">Admin Login</button>`}
function showForgotPassword(){$("#authbox").innerHTML=`<h2>Forgot password</h2><p class="muted">Enter the email you registered with. An admin will verify your account and reset your password.</p><label>Email<input id="fpEmail"></label><button class="btn primary" style="margin-top:12px;width:100%" onclick="forgotPassword()">Send request</button><p class="muted" style="margin-top:10px;text-align:right"><a href="#" onclick="showClientLogin();return false">Back to login</a></p>`}
async function forgotPassword(){
  const email=$("#fpEmail").value.trim();
  if(!email){toast("Enter your email");return}
  try{const d=await api("/api/forgot-password",{method:"POST",body:{email}});toast(d.message);showClientLogin()}
  catch(e){toast(e.message)}
}
async function clientLogin(){try{const d=await api("/api/login",{method:"POST",body:{email:$("#email").value,password:$("#password").value}});token=d.token;localStorage.setItem("barshe_token",token);me=d.user;renderApp()}catch(e){toast(e.message)}}
async function adminLogin(){try{const d=await api("/api/admin/login",{method:"POST",body:{email:$("#email").value,password:$("#password").value}});token=d.token;localStorage.setItem("barshe_token",token);me=d.user;renderApp()}catch(e){toast(e.message)}}
async function register(){try{const d=await api("/api/register",{method:"POST",body:{name:$("#name").value,email:$("#email").value,password:$("#password").value,phone:$("#phone").value}});token=d.token;localStorage.setItem("barshe_token",token);me=d.user;renderApp()}catch(e){toast(e.message)}}
async function renderApp(){renderNav();if(me.role==="admin")return renderAdmin();await loadActivities();await loadProjects();
 if(!project) return startNewProject();
 renderClient();}
// "New Project" now goes straight into the module workspace at Module 1
// (Project Info) instead of a separate chooser screen — defaults to the
// Full Professional BOQ (419 items); the starting item set can still be
// swapped from the WBS & BOQ Items tab (Apply region preset / Upload Rates)
// or reset via "Start blank" from My Projects if needed.
async function startNewProject(){try{const t=await api("/api/templates/full");activities=t.items.map(a=>({...a}));}catch(e){activities=[]}project=null;buildBlankProject();renderClient();}
async function startBlank(){activities=[];project=null;buildBlankProject();renderClient();}
function buildBlankProject(){project={name:"Barshe Residential Project",projectCode:"",client:me.name,location:"",city:"Addis Ababa",consultant:"",contractorName:"",projectDate:new Date().toISOString().slice(0,10),purpose:"residential",purposeSubtype:"Villa",buildingUse:"Villa",floorArea:440,floors:3,basements:0,height:3.2,roofHeight:0.6,activities:activities.map(a=>({...a}))};activeModule="info";}
async function loadActivities(){activities=await api("/api/activities")}
async function loadProjects(){window.projects=await api("/api/projects")}
function calc(){const subtotal=activities.reduce((s,a)=>s+(Number(a.quantity)||0)*(Number(a.rate)||0),0);return{subtotal,vat:subtotal*(config?.vatRate||.15),total:subtotal*(1+(config?.vatRate||.15))}}
// ---------------------------------------------------------------------------
// The 7 project modules, shown as a Gmail-style left sidebar. Clicking an
// item swaps only the content pane; the top bar (project name + live total)
// stays put. Module 6 (CRUD) lives inside Module 4's WBS table itself (every
// row already has inline edit/delete and a per-category "+ Add"), so its tab
// is a short pointer over to Module 4 rather than a duplicate table.
const MODULES=[
 {key:"info",icon:"📋",label:"Project Info"},
 {key:"purpose",icon:"🏷️",label:"Project Purpose"},
 {key:"parameters",icon:"📐",label:"Building Parameters"},
 {key:"wbs",icon:"🧱",label:"WBS & BOQ Items"},
 {key:"rates",icon:"📤",label:"Upload Rates"},
 {key:"edit",icon:"✏️",label:"Edit / Add / Delete"},
 {key:"report",icon:"📄",label:"Project Report"}
];
let activeModule="info";
function setModule(key){activeModule=key;renderClient();}
async function renderClient(){if(!project) return startNewProject();const c=calc();
 // Payment status is only relevant to the Report tab, so it's only fetched
 // when that tab is open instead of on every keystroke in every module.
 let payment=null;if(activeModule==="report"&&project.id){try{payment=await api("/api/payments/"+project.id)}catch(e){payment=null}}
 $("#app").innerHTML=`<div class="gtopbar">
 <div><div class="muted">ETHIOPIAN CONSTRUCTION BOQ ESTIMATOR</div><h1 style="margin:2px 0;font-size:24px">${esc(project.name||"Untitled project")}</h1></div>
 <div class="row"><button class="btn secondary" onclick="showProjects()">My Projects</button><button class="btn secondary" onclick="saveCurrent()">Save Project</button><div class="total">Estimated total incl. VAT<strong>ETB ${money(c.total)}</strong></div></div>
 </div>
 <div class="gwrap">
 <nav class="modsidebar">${MODULES.map(m=>`<button class="modbtn ${m.key===activeModule?"active":""}" onclick="setModule('${m.key}')"><span class="modicon">${m.icon}</span><span>${esc(m.label)}</span></button>`).join("")}</nav>
 <div class="modcontent" id="modulebody">${renderModule(activeModule,c,payment)}</div>
 </div>`;
 if(activeModule==="wbs") renderBOQ();
 $$("#modulebody input,#modulebody select").forEach(x=>x.addEventListener("change",syncFields));
}
function renderModule(key,c,payment){
 if(key==="purpose") return modulePurpose();
 if(key==="parameters") return moduleParameters();
 if(key==="wbs") return moduleWBS();
 if(key==="rates") return moduleRates();
 if(key==="edit") return moduleEdit();
 if(key==="report") return moduleReport(c,payment);
 return moduleInfo();
}
function moduleInfo(){
 const cityOptions=(config.cities||[]).map(c=>c[0]);
 const cityRegion=(config.cities||[]).find(c=>c[0]===project.city);
 return `<div class="card"><h2>Project Info</h2><p class="muted">Core identification details for this project.</p><div class="grid">
 ${field("Project name","name",project.name)}${field("Project code","projectCode",project.projectCode||"")}${field("Client","client",project.client)}
 ${field("Project sub-city / address","location",project.location||"")}${select("Project city","city",project.city,cityOptions)}${field("Consultant","consultant",project.consultant||"")}
 ${field("Contractor","contractorName",project.contractorName||"")}${field("Date","projectDate",project.projectDate||"","date")}
 </div>${cityRegion?`<p class="muted" style="margin-top:8px">Region: <b>${esc(cityRegion[1])}</b></p>`:""}</div>`}
function purposeCard(value,letter,title,examples){const active=project.purpose===value;return `<button type="button" class="purposecard ${active?"active":""}" onclick="setPurpose('${value}')"><b>${letter}. ${esc(title)}</b><span class="muted">${esc(examples)}</span></button>`}
function subtypeCard(value){const active=project.purposeSubtype===value;return `<button type="button" class="purposecard ${active?"active":""}" onclick="setPurposeSubtype('${value}')" style="text-align:center"><b>${esc(value)}</b></button>`}
function modulePurpose(){return `<div class="card"><h2>Project Purpose</h2><p class="muted">Defines the primary building typology — guides default templates, specification notes and finishing profiles.</p>
 <div class="purposegrid">
 ${purposeCard("residential","A","Residential","Villas, apartments, housing")}
 ${purposeCard("commercial","B","Commercial","Retail complexes, office buildings, hotels")}
 ${purposeCard("public","C","Public","Institutional, schools, administrative facilities")}
 </div>
 <h3 style="margin-top:18px;margin-bottom:8px;font-size:14px">Building type</h3>
 <div class="purposegrid">
 ${subtypeCard("Villa")}
 ${subtypeCard("Medium Rise")}
 ${subtypeCard("With Basement")}
 </div></div>`}
function setPurpose(v){project.purpose=v;renderClient()}
function setPurposeSubtype(v){project.purposeSubtype=v;renderClient()}
function moduleParameters(){return `<div class="card"><h2>Building Parameters</h2><p class="muted">Key geometric metrics, used for parametric quantity checks and rule-based estimation.</p><div class="grid">
 ${field("Building area (m²)","floorArea",project.floorArea,"number")}${field("Floor level (floors above ground)","floors",project.floors,"number")}${field("Basements","basements",project.basements,"number")}
 ${field("Height of each floor (m)","height",project.height,"number")}${field("Height of roof (m)","roofHeight",project.roofHeight||0,"number")}${field("Building use","buildingUse",project.buildingUse)}
 </div></div>`}
function moduleWBS(){return `<div class="card"><div class="row"><h2>WBS & BOQ Items</h2><span class="muted">15 group activities across the 2-phase WBS (A. Sub-Structure / B. Super-Structure)</span><button class="btn secondary right" onclick="applyRegion()">Apply region preset</button></div><div id="boq"></div></div>`}
function moduleRates(){return `<div class="card"><h2>Upload Rates</h2><p class="muted">Upload a CSV to bulk-update unit rates (and quantities) across every matching activity in this project, instead of editing each line by hand.</p>
 <div class="row"><label class="btn secondary" style="cursor:pointer">Choose CSV file<input type="file" id="ratesFile" accept=".csv,text/csv" style="display:none" onchange="handleRatesFile(this)"></label><button class="btn secondary" onclick="downloadRatesCSV()">Download current rates as CSV</button></div>
 <p class="muted" style="margin-top:12px">Required header row: <code>category,description,unit,quantity,rate</code>. Rows are matched by <b>description</b> (and category, if given) — download the current rates first so descriptions match exactly, edit rate/quantity, then re-upload.</p>
 </div>`}
function moduleEdit(){return `<div class="card"><h2>Edit, Insert, Add, Delete</h2><p class="muted">Full CRUD control over every BOQ line item lives in the <b>WBS & BOQ Items</b> tab: each of the 15 groups has its own "+ Add" button, every row's description/unit/quantity/rate is directly editable, and every row has a delete (×) button.</p>
 <button class="btn primary" onclick="setModule('wbs')">Go to WBS & BOQ Items →</button>
 </div>`}
function moduleReport(c,payment){const majors=groupActivities(activities);
 return `<div class="card"><h2>Project Report</h2><p class="muted">Compiles every line item, group subtotal and phase summary into a client-ready PDF or an Excel workbook for further adjustment.</p>
 <div class="scroll"><table><tr><th>Group</th><th style="text-align:right">Subtotal ETB</th></tr>
 ${majors.map(m=>`<tr><td><b>${esc(m.key)}. ${esc(m.title)}</b></td><td style="text-align:right"><b>${money(m.subtotal)}</b></td></tr>${m.categories.map(g=>`<tr><td style="padding-left:22px">${esc(g.category)}</td><td style="text-align:right">${money(g.subtotal)}</td></tr>`).join("")}`).join("")}
 </table></div>
 <div class="sum" style="margin-top:14px"><span>Subtotal ETB ${money(c.subtotal)}</span><span>VAT ${(config.vatRate*100).toFixed(0)}% ETB ${money(c.vat)}</span><span>Total ETB ${money(c.total)}</span></div>
 <div class="row" style="margin-top:10px">${exportControls(payment)}</div>
 </div>`}
function exportControls(payment){
 if(!project.id) return `<span class="muted right">Save the project to enable export</span>`;
 if(payment&&payment.status==="approved"){
   const excelBtn=payment.excelDownloaded?`<span class="pill">Excel used</span>`:`<button class="btn primary" onclick="exportFile('excel')">Download Excel</button>`;
   const pdfBtn=payment.pdfDownloaded?`<span class="pill">PDF used</span>`:`<button class="btn primary" onclick="exportFile('pdf')">Download PDF</button>`;
   if(payment.excelDownloaded&&payment.pdfDownloaded){
     return `<span class="right"><span class="pill wait">Both downloads used</span> <button class="btn primary" onclick="paymentModal()">Pay ${config.exportFeeETB} ETB for another export</button></span>`;
   }
   return `<span class="right">${excelBtn} ${pdfBtn}</span>`;
 }
 if(payment&&payment.status==="pending") return `<span class="right"><span class="pill wait">Payment pending admin approval</span> <button class="btn secondary" onclick="renderClient()">Refresh status</button></span>`;
 return `<button class="btn primary right" onclick="paymentModal()">Pay ${config.exportFeeETB} ETB & Unlock Excel/PDF</button>`;
}
function field(label,id,value,type="text"){return`<label>${label}<input id="${id}" type="${type}" value="${esc(value)}"></label>`}
function select(label,id,value,opts){return`<label>${label}<select id="${id}">${opts.map(o=>`<option ${o===value?"selected":""}>${esc(o)}</option>`).join("")}</select></label>`}
function syncFields(){["name","projectCode","client","location","city","consultant","contractorName","projectDate","buildingUse","floorArea","floors","basements","height","roofHeight"].forEach(k=>{if($("#"+k))project[k]=$("#"+k).value})}
// ---------------------------------------------------------------------------
// WBS grouping helpers (client-side mirror of the server's CATEGORY_ORDER /
// MAJOR_MAP, sourced from /api/config so the editor, the admin master rates
// page, and the Excel/PDF exports all show the exact same 2-phase, 15-group
// structure and never drift out of sync).
function categoryOrderIndex(cat){const i=(config.categoryOrder||[]).indexOf(cat);return i===-1?9999:i}
function majorOf(cat){return (config.categoryMajor||{})[cat]||"C"}
function majorTitle(key){return (config.majorTitles||{})[key]||"OTHER WORKS"}
function groupActivities(list){
  const catMap={};const catOrderSeen=[];
  list.forEach((a,i)=>{
    const cat=a.category||"Other";
    if(!catMap[cat]){catMap[cat]={rows:[],subtotal:0};catOrderSeen.push(cat)}
    catMap[cat].rows.push({a,i});
    catMap[cat].subtotal+=(Number(a.quantity)||0)*(Number(a.rate)||0);
  });
  catOrderSeen.sort((x,y)=>categoryOrderIndex(x)-categoryOrderIndex(y));
  const majMap={};const majOrder=[];
  catOrderSeen.forEach(cat=>{
    const key=majorOf(cat);
    if(!majMap[key]){majMap[key]={categories:[],subtotal:0};majOrder.push(key)}
    majMap[key].categories.push({category:cat,rows:catMap[cat].rows,subtotal:catMap[cat].subtotal});
    majMap[key].subtotal+=catMap[cat].subtotal;
  });
  majOrder.sort((a,b)=>(a==="C"?1:0)-(b==="C"?1:0));
  return majOrder.map(key=>({key,title:majorTitle(key),categories:majMap[key].categories,subtotal:majMap[key].subtotal}));
}
function renderBOQ(){
  const body=$("#boq");
  const majors=groupActivities(activities);
  body.innerHTML=majors.map(maj=>`<details class="wbsmajor" open><summary><span>${esc(maj.key)}. ${esc(maj.title)}</span><span>ETB ${money(maj.subtotal)}</span></summary>
   ${maj.categories.map(g=>`<details class="wbscat"><summary><span>${esc(g.category)} <span class="pill">${g.rows.length}</span></span><span>ETB ${money(g.subtotal)}</span></summary>
     <div class="scroll"><table><thead><tr><th>Activity</th><th>Unit</th><th>Qty</th><th>Rate ETB</th><th>Amount ETB</th><th></th></tr></thead><tbody>
     ${g.rows.map(({a,i})=>`<tr><td><input value="${esc(a.description)}" onchange="upd(${i},'description',this.value)"></td><td><input value="${esc(a.unit)}" onchange="upd(${i},'unit',this.value)" style="width:64px"></td><td><input type="number" value="${a.quantity}" onchange="upd(${i},'quantity',this.value)" style="width:90px"></td><td><input type="number" value="${a.rate}" onchange="upd(${i},'rate',this.value)" style="width:110px"></td><td>${money((Number(a.quantity)||0)*(Number(a.rate)||0))}</td><td><button class="btn danger" onclick="delRow(${i})">×</button></td></tr>`).join("")}
     </tbody></table></div>
     <button class="btn secondary" style="margin-top:8px" onclick='addRow(${JSON.stringify(g.category)})'>+ Add to ${esc(g.category)}</button>
   </details>`).join("")}
  </details>`).join("")+`<div class="row" style="margin-top:12px"><button class="btn secondary" onclick="addRow()">+ Add custom activity</button></div>`;
}
function upd(i,k,v){activities[i][k]=(k==="quantity"||k==="rate")?Number(v):v;project.activities=activities;renderClient()}
function addRow(category){activities.push({category:category||"Other",description:"New activity",unit:"LS",quantity:1,rate:0});project.activities=activities;renderClient()}
function delRow(i){activities.splice(i,1);project.activities=activities;renderClient()}
function applyRegion(){const f={"Addis Ababa":1,Hawassa:.94,"Wolaita Sodo":.9,Areka:.88,"Other Ethiopia":1}[project.city]||1;activities=activities.map(a=>({...a,rate:Math.round((a.baseRate??a.rate)*f),baseRate:a.baseRate??a.rate}));renderClient();toast("Regional starting rates applied; all rates remain editable.")}
// ---------------------------------------------------------------------------
// Module 5 — Upload Rates: a small quote-aware CSV parser/writer so master
// pricing sheets can be bulk-applied to (or exported from) the current
// project without needing a bundler-only CSV library. Everything happens in
// the browser against the in-memory `activities` array; "Save Project"
// persists the result exactly like a manual edit would.
function csvEscape(v){v=String(v??"");return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function parseCSVLine(line){const out=[];let cur="",inQ=false;for(let i=0;i<line.length;i++){const ch=line[i];if(inQ){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++}else inQ=false}else cur+=ch}else{if(ch===','){out.push(cur);cur=""}else if(ch==='"')inQ=true;else cur+=ch}}out.push(cur);return out}
function parseCSV(text){const lines=text.split(/\r\n|\n/).filter(l=>l.length);if(!lines.length)return[];const header=parseCSVLine(lines[0]).map(h=>h.trim().toLowerCase());return lines.slice(1).map(line=>{const cells=parseCSVLine(line);const obj={};header.forEach((h,i)=>obj[h]=(cells[i]??"").trim());return obj})}
function downloadRatesCSV(){const header=["category","description","unit","quantity","rate"];const lines=[header.join(",")].concat(activities.map(a=>header.map(h=>csvEscape(a[h])).join(",")));const blob=new Blob([lines.join("\n")],{type:"text/csv"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(project.name||"BOQ_rates").replace(/[^a-z0-9_-]+/gi,"_")+".csv";a.click();URL.revokeObjectURL(url)}
async function handleRatesFile(input){
 const file=input.files[0];if(!file)return;
 const text=await file.text();
 const rows=parseCSV(text);
 let matched=0,updated=0;
 rows.forEach(r=>{
  const desc=(r.description||"").trim().toLowerCase();
  if(!desc)return;
  const cat=(r.category||"").trim().toLowerCase();
  let idx=activities.findIndex(a=>a.description.trim().toLowerCase()===desc&&(!cat||(a.category||"").trim().toLowerCase()===cat));
  if(idx===-1) idx=activities.findIndex(a=>a.description.trim().toLowerCase()===desc);
  if(idx===-1)return;
  matched++;
  let changed=false;
  if(r.rate!==undefined&&r.rate!==""&&!isNaN(Number(r.rate))){activities[idx].rate=Number(r.rate);changed=true}
  if(r.quantity!==undefined&&r.quantity!==""&&!isNaN(Number(r.quantity))){activities[idx].quantity=Number(r.quantity);changed=true}
  if(changed)updated++;
 });
 project.activities=activities;
 input.value="";
 toast(`Rates import: ${matched} matched, ${updated} updated, ${rows.length-matched} unmatched of ${rows.length} rows`);
 renderClient();
}
async function saveCurrent(){try{syncFields();project.activities=activities;const p=await api("/api/projects",{method:"POST",body:project});project=p;await loadProjects();toast("Project saved");renderClient();}catch(e){toast(e.message)}}
async function showProjects(){await loadProjects();$("#app").innerHTML=`<div class="container"><div class="card"><div class="row"><h2>My Projects</h2><button class="btn primary right" onclick="startNewProject()">New Project</button></div>${window.projects.length?window.projects.map(p=>`<div class="row" style="padding:12px 0;border-top:1px solid #eee"><span><b>${esc(p.name||"Untitled")}</b><small class="muted"> ${esc(p.city||"")}</small></span><button class="btn secondary" onclick="cloneProject('${p.id}')">Clone</button><button class="btn secondary right" onclick="openProject('${p.id}')">Open</button></div>`).join(""):"<p class='muted'>No saved projects.</p>"}</div></div>`}
async function cloneProject(id){try{const p=await api(`/api/projects/${id}/clone`,{method:"POST"});toast("Project cloned");openProject(p.id)}catch(e){toast(e.message)}}
async function openProject(id){project=await api("/api/project/"+id);activities=project.activities||[];
 project.projectCode=project.projectCode||"";project.location=project.location||"";project.consultant=project.consultant||"";
 project.contractorName=project.contractorName||"";project.projectDate=project.projectDate||new Date().toISOString().slice(0,10);
 project.purpose=project.purpose||"residential";project.roofHeight=project.roofHeight??0;
 activeModule="info";renderClient()}
function paymentModal(){syncFields();if(!project.id){toast("Save the project first.");return}$("#app").insertAdjacentHTML("beforeend",`<div class="modal"><div class="paymodal">
 <div class="payicon">📊</div>
 <div class="paytitle">Unlock Excel &amp; PDF export</div>
 <div class="paysub">Get your full BOQ in Excel and PDF format</div>
 <div class="paycard">
   <div class="paylabel">One-time payment</div>
   <div class="payamount">ETB ${config.exportFeeETB}</div>
   <div class="payvia">via TeleBirr</div>
   <div class="payfeatures"><span>⚡ Instant check</span><span>✓ One-time</span><span>🔒 No subscription</span></div>
 </div>
 <div class="paystep">
   <div class="stepnum">1</div>
   <div class="stepbody">
     <div class="steptitle">Send ETB ${config.exportFeeETB} via TeleBirr</div>
     <div class="phonebox">
       <div class="phonelabel">TeleBirr number</div>
       <div class="phonenum">${esc(config.telebirrRecipient)}</div>
       <img src="/telebirr-qr.png" alt="Scan to pay with TeleBirr" class="qrsmall">
     </div>
   </div>
 </div>
 <div class="paystep">
   <div class="stepnum">2</div>
   <div class="stepbody">
     <div class="steptitle">Enter your transaction ID</div>
     <input id="tx" placeholder="e.g. DFH5V9YXGR">
   </div>
 </div>
 <button class="btn gold full" onclick="submitPayment()">🔓 Unlock &amp; Download</button>
 <button class="btn secondary full" onclick="this.closest('.modal').remove()">Cancel</button>
 </div></div>`)}
async function submitPayment(){try{const p=await api("/api/payments",{method:"POST",body:{projectId:project.id,transactionCode:$("#tx").value,amount:config.exportFeeETB}});document.querySelector(".modal").remove();toast("Payment submitted. Wait for administrator approval.");}catch(e){toast(e.message)}}
async function exportFile(type){try{const r=await fetch(`/api/export/${type}/${project.id}`,{headers:{Authorization:"Bearer "+token}});if(!r.ok){const d=await r.json();throw new Error(d.error)}const blob=await r.blob();const ext=type==="excel"?"xlsx":"pdf";const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=(project.name||"Barshe_BOQ")+"."+ext;a.click();renderClient();}catch(e){toast(e.message)}}
function renderAdmin(){renderNav();$("#app").innerHTML=`<div class="container"><div class="hero"><div><div class="muted">PROTECTED ADMINISTRATOR PORTAL</div><h1>Barshe Control Center</h1><p class="muted">Manage clients, BOQ activities, rates and TeleBirr payment requests.</p></div></div><div id="adminbox"></div></div>`;adminDashboard()}
async function adminDashboard(){
 const s=await api("/api/admin/stats");
 let sec=null;try{sec=await api("/api/admin/security-status")}catch(e){}
 const warn=sec&&(sec.usingDefaultAdminPassword||sec.usingGeneratedJwtSecret)?`<div class="card" style="border:1px solid #e0b400;background:#fffaf0"><b>⚠ Security notice:</b> ${sec.usingDefaultAdminPassword?"the admin account is still using the built-in default password. ":""}${sec.usingGeneratedJwtSecret?"JWT_SECRET isn't set, so sessions reset on every restart. ":""}Set ADMIN_PASSWORD and JWT_SECRET as environment variables on your host before giving this URL to real clients.</div>`:"";
 let resetReqs=[];try{resetReqs=await api("/api/admin/password-reset-requests")}catch(e){}
 $("#adminbox").innerHTML=`${warn}<div class="statgrid">${stat("Clients",s.clients)}${stat("Projects",s.projects)}${stat("Pending payments",s.pendingPayments)}${stat("Approved",s.approvedPayments)}</div><div class="adminnav card"><button class="btn primary" onclick="adminUsers()">Clients</button><button class="btn secondary" onclick="adminPayments()">Payments</button><button class="btn secondary" onclick="adminRates()">BOQ & Rates</button><button class="btn secondary" onclick="adminSettings()">Settings</button><button class="btn secondary" onclick="adminWebhook()">Auto-Approve (SMS)</button><button class="btn ${resetReqs.length?'danger':'secondary'}" onclick="adminResetRequests()">Password reset requests${resetReqs.length?` (${resetReqs.length})`:""}</button></div><div id="admincontent"></div>`;
}
async function adminResetRequests(){
  const r=await api("/api/admin/password-reset-requests");
  $("#admincontent").innerHTML=`<div class="card"><h2>Password reset requests</h2><p class="muted">A client used "Forgot password" with this email. Verify it's really them, then reset their password and mark it done.</p>${r.length?`<div class="scroll"><table><tr><th>Email</th><th>Requested</th><th>Account</th><th></th></tr>${r.map(x=>`<tr><td>${esc(x.email)}</td><td>${new Date(x.createdAt).toLocaleString()}</td><td>${x.userActive?"Active":"Disabled"}</td><td><button class="btn secondary" onclick="resetClientPassword('${x.userId}','${esc(x.email)}')">Reset password</button> <button class="btn secondary" onclick="resolveResetRequest('${x.id}')">Mark done</button></td></tr>`).join("")}</table></div>`:`<p class="muted">No open requests.</p>`}</div>`;
}
async function resolveResetRequest(id){try{await api(`/api/admin/password-reset-requests/${id}/resolve`,{method:"PUT"});toast("Marked resolved");adminResetRequests()}catch(e){toast(e.message)}}
function stat(n,v){return`<div class="stat"><span class="muted">${n}</span><b>${v}</b></div>`}
async function adminUsers(){const u=await api("/api/admin/users");$("#admincontent").innerHTML=`<div class="card"><h2>Registered clients</h2><div class="scroll"><table><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th></th></tr>${u.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td>${esc(x.phone)}</td><td>${x.active?"Active":"Disabled"}</td><td><button class="btn secondary" onclick="resetClientPassword('${x.id}','${esc(x.name)}')">Reset password</button></td></tr>`).join("")}</table></div></div>`}
async function resetClientPassword(id,name){
 const pw=prompt(`New password for ${name} (min 8 characters):`);
 if(!pw)return;
 try{await api(`/api/admin/users/${id}/reset-password`,{method:"PUT",body:{newPassword:pw}});toast("Password reset — tell the client their new password directly.")}catch(e){toast(e.message)}
}
async function adminPayments(){const p=await api("/api/admin/payments");$("#admincontent").innerHTML=`<div class="card"><h2>TeleBirr payment requests</h2><p class="muted">Payments marked "Auto (SMS)" were verified automatically by matching the incoming telebirr SMS. Manually verify anything else before approving. Each approved payment allows one Excel download and one PDF download.</p><div class="scroll"><table><tr><th>Client</th><th>Amount</th><th>Recipient</th><th>Transaction code</th><th>Status</th><th>Downloads used</th><th>Action</th></tr>${p.map(x=>`<tr><td>${esc(x.user.name)}<br>${esc(x.user.email)}</td><td>ETB ${money(x.amount)}${x.status==="pending"?` <button class="btn secondary" onclick="adjustAmount('${x.id}',${x.amount})" style="padding:3px 8px;font-size:11px">Adjust</button>`:""}</td><td>${esc(x.recipient)}</td><td><b>${esc(x.transactionCode)}</b></td><td><span class="pill ${x.status==="approved"?"ok":x.status==="pending"?"wait":""}">${x.status}</span>${x.autoApproved?' <span class="pill ok">Auto (SMS)</span>':""}</td><td>${x.status==="approved"?`Excel: ${x.excelDownloaded?"used":"—"} / PDF: ${x.pdfDownloaded?"used":"—"}`:"—"}</td><td>${x.status==="pending"?`<button class="btn primary" onclick="review('${x.id}','approved')">Approve</button> <button class="btn danger" onclick="review('${x.id}','rejected')">Reject</button>`:"—"}</td></tr>`).join("")}</table></div></div>`}
async function adjustAmount(id,current){
 const val=prompt("New amount owed (ETB) for this pending payment:",current);
 if(val===null)return;
 const amount=Number(val);
 if(!Number.isFinite(amount)||amount<=0){toast("Enter a valid positive number");return}
 try{await api(`/api/admin/payments/${id}/amount`,{method:"PUT",body:{amount}});toast("Amount updated");adminPayments()}catch(e){toast(e.message)}
}
async function adminWebhook(){
 const info=await api("/api/admin/webhook-info");
 const log=await api("/api/admin/sms-log");
 $("#admincontent").innerHTML=`<div class="card"><h2>Automatic TeleBirr approval via SMS</h2>
 <p class="muted">Install an "SMS to webhook/URL forwarder" app on the phone that receives telebirr payment SMS (the one for ${esc(config.telebirrRecipient)}). Point it at the URL below. Whenever a payment SMS arrives, matching pending requests are approved automatically — no admin click needed.</p>
 <label>Webhook URL (paste into the forwarding app)<input id="whurl" readonly value="${esc(info.webhookUrl)}" onclick="this.select()"></label>
 <div class="row" style="margin-top:10px"><button class="btn secondary" onclick="navigator.clipboard.writeText('${esc(info.webhookUrl)}');toast('Copied')">Copy URL</button><button class="btn danger" onclick="regenSecret()">Regenerate secret</button></div>
 <p class="muted" style="margin-top:14px">Regenerating the secret invalidates the old URL — update your forwarding app afterward.</p>
 </div>
 <div class="card"><h2>Recent SMS received</h2><div class="scroll"><table><tr><th>Received</th><th>Parsed?</th><th>Transaction #</th><th>Amount</th><th>Matched payment?</th></tr>${log.length?log.map(l=>`<tr><td>${new Date(l.receivedAt).toLocaleString()}</td><td>${l.parsed?"Yes":"<b>No — check format</b>"}</td><td>${esc(l.transactionNumber||"—")}</td><td>${l.amount?money(l.amount):"—"}</td><td>${l.matchedPaymentId?'<span class="pill ok">Approved</span>':'<span class="pill wait">No match yet</span>'}</td></tr>`).join(""):"<tr><td colspan='5' class='muted'>No SMS received yet.</td></tr>"}</table></div></div>`}
async function regenSecret(){if(!confirm("This invalidates the current webhook URL. Continue?"))return;try{await api("/api/admin/webhook-secret",{method:"PUT"});toast("Secret regenerated");adminWebhook()}catch(e){toast(e.message)}}
async function review(id,status){try{await api("/api/admin/payments/"+id,{method:"PUT",body:{status}});adminPayments();toast("Payment updated")}catch(e){toast(e.message)}}
async function adminRates(){
 const a=await api("/api/admin/activities");
 const majors=groupActivities(a); // reuses the same WBS grouping as the client BOQ editor
 $("#admincontent").innerHTML=`<div class="card"><div class="row"><h2>Master BOQ & rates</h2><span class="muted">Grouped by the 15-activity WBS (A. Sub-Structure / B. Super-Structure)</span><button class="btn secondary right" onclick="adminAddRate()">+ Add activity</button></div>
 ${majors.map(maj=>`<details class="wbsmajor" open><summary><span>${esc(maj.key)}. ${esc(maj.title)}</span><span>ETB ${money(maj.subtotal)}</span></summary>
   ${maj.categories.map(g=>`<details class="wbscat"><summary><span>${esc(g.category)} <span class="pill">${g.rows.length}</span></span><span>ETB ${money(g.subtotal)}</span></summary>
     <div class="scroll"><table><tr><th>Category</th><th>Description</th><th>Unit</th><th>Default Qty</th><th>Rate ETB</th><th>Active</th><th></th></tr>
     ${g.rows.map(({a:x})=>`<tr><td><input id="c${x.id}" value="${esc(x.category)}"></td><td><input id="d${x.id}" value="${esc(x.description)}"></td><td><input id="u${x.id}" value="${esc(x.unit)}"></td><td><input id="q${x.id}" type="number" value="${x.quantity}"></td><td><input id="r${x.id}" type="number" value="${x.rate}"></td><td><input id="a${x.id}" type="checkbox" ${x.active?"checked":""}></td><td><button class="btn primary" onclick="saveRate('${x.id}')">Save</button></td></tr>`).join("")}
     </table></div>
   </details>`).join("")}
 </details>`).join("")}
 </div>`;
}
async function saveRate(id){try{await api("/api/admin/activities/"+id,{method:"PUT",body:{category:$("#c"+id).value,description:$("#d"+id).value,unit:$("#u"+id).value,quantity:Number($("#q"+id).value),rate:Number($("#r"+id).value),active:$("#a"+id).checked}});toast("Rate saved");adminRates()}catch(e){toast(e.message)}}
async function adminAddRate(){try{await api("/api/admin/activities",{method:"POST",body:{category:"Other",description:"New activity",unit:"LS",quantity:1,rate:0}});adminRates()}catch(e){toast(e.message)}}
async function adminSettings(){const c=await api("/api/config");$("#admincontent").innerHTML=`<div class="card"><h2>Payment & tax settings</h2><div class="grid">${field("Export fee (ETB)","fee",c.exportFeeETB,"number")}${field("TeleBirr recipient","recipient",c.telebirrRecipient)}${field("VAT rate (decimal)","vat",c.vatRate,"number")}</div><button class="btn primary" style="margin-top:14px" onclick="saveSettings()">Save settings</button><p class="muted">Only administrators can change these values.</p></div>`}
async function saveSettings(){try{await api("/api/admin/settings",{method:"PUT",body:{exportFeeETB:Number($("#fee").value),telebirrRecipient:$("#recipient").value,vatRate:Number($("#vat").value)}});config=await api("/api/config");toast("Settings saved")}catch(e){toast(e.message)}}
init();
