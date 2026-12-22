(() => {
  const cfg = window.WBV3_CONFIG || {};
  const $ = id => document.getElementById(id);
  const ready = cfg.SUPABASE_URL?.startsWith("https://") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");
  let db, customers=[], reportRecords=[], filteredReportRecords=[], financeRows=[], filteredFinanceRows=[], editing=null, editingApplication=null, editingFinance=null, currentFinanceReport=[];
  const customerFields={full_name:"fullName",phone_number:"phone",whatsapp_number:"whatsapp",email_address:"customerEmail",address:"address",contact_date:"contactDate"};
  const appFields={country:"country",visa_type:"visaType",file_opening_date:"fileDate",application_reference:"reference",submission_date:"submissionDate",application_status:"status",decision_date:"decisionDate",visa_validity_expiry:"expiryDate",notes:"notes"};
  const val=id=>$(id).value.trim();
  const setMsg=(id,msg,error=false)=>{if($(id)){ $(id).textContent=msg; $(id).className="message"+(error?" error":""); }};
  const show=(id,yes=true)=>$(id).classList.toggle("hidden",!yes);
  const money=x=>"£"+Number(x||0).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2});
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function tab(name){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));["dashboard","customers","applications","reports","finance","financeReports"].forEach(t=>show(t+"Tab",t===name));if(name==="reports")generateReport();if(name==="finance")refreshFinance();if(name==="financeReports")populateFinanceYears();}
  function whatsappLink(number,name){let d=String(number||"").replace(/\D/g,"");if(d.startsWith("0"))d="44"+d.slice(1);return `https://wa.me/${d}?text=${encodeURIComponent(`Hello ${name||""}, this is World Bridge Visa. How can we help you?`)}`;}
  function customerNo(c){return c.customer_number ?? c.customer_no ?? "—";}
  async function refresh(){
    const {data,error}=await db.from("customers").select("*, visa_applications(*)").order("created_at",{ascending:true});
    if(error)throw error;
    customers=(data||[]).map(c=>({...c,application:(c.visa_applications||[])[0]||null}));
    reportRecords=(data||[]).flatMap(c=>(c.visa_applications||[]).map(a=>({customer_number:customerNo(c),full_name:c.full_name||"",phone_number:c.phone_number||"",email_address:c.email_address||"",...a})));
    render();
    if(!$("reportsTab").classList.contains("hidden"))generateReport();
    await refreshFinance();
  }
  function card(c){const a=c.application||{},wa=c.whatsapp_number||c.phone_number||"",w=wa?`<a class="small secondary" target="_blank" rel="noopener" href="${whatsappLink(wa,c.full_name)}">WhatsApp</a>`:"";return `<div class="item"><div><b>${esc(customerNo(c))}. ${esc(c.full_name)}</b><small>${esc(c.phone_number||"")} · ${esc(a.country||"")} · ${esc(a.application_status||"New Customer")}</small></div><div class="itemactions">${w}<button class="small secondary" data-edit="${esc(c.id)}">View / Edit</button></div></div>`;}
  function render(){
    $("totalCount").textContent=customers.length;
    const count=s=>customers.filter(c=>(c.application?.application_status||"New Customer")===s).length;
    $("newCount").textContent=count("New Customer");$("processCount").textContent=count("On Process");$("successCount").textContent=count("Visa Success");$("refusedCount").textContent=count("Refused");$("closedCount").textContent=count("Closed");
    $("recentList").innerHTML=customers.slice(-5).reverse().map(card).join("")||"No customer records yet.";
    filterCustomers();
    $("applicationList").innerHTML=customers.filter(c=>c.application).map(c=>`<div class="item"><div><b>${esc(customerNo(c))}. ${esc(c.full_name)}</b><small>${esc(c.application.country||"")} · ${esc(c.application.visa_type||"")} · ${esc(c.application.application_reference||"No reference")}</small></div><span class="status">${esc(c.application.application_status||"New Customer")}</span></div>`).join("")||"No applications recorded yet.";
    populateFinanceCustomer();
  }
  function filterCustomers(){
    const q=val("searchBox").toLowerCase(),s=val("statusFilter");
    const rows=customers.filter(c=>{const a=c.application||{};return(!s||(a.application_status||"New Customer")===s)&&[c.full_name,c.phone_number,c.email_address,a.application_reference,a.country].some(v=>String(v||"").toLowerCase().includes(q));});
    $("customerList").innerHTML=rows.map(card).join("")||"No matching customers.";
    document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openEdit(b.dataset.edit));
  }
  function generateReport(){
    const country=$("reportCountry").value,status=$("reportStatus").value,from=$("reportFrom").value,to=$("reportTo").value,field=$("reportDateField").value;
    filteredReportRecords=reportRecords.filter(r=>{const d=String(r[field]||"").slice(0,10);return(!country||r.country===country)&&(!status||(r.application_status||"New Customer")===status)&&(!from||(d&&d>=from))&&(!to||(d&&d<=to));});
    filteredReportRecords.sort((a,b)=>(a.file_opening_date||"").localeCompare(b.file_opening_date||""));
    const count=s=>filteredReportRecords.filter(r=>(r.application_status||"New Customer")===s).length;
    $("reportTotal").textContent=filteredReportRecords.length;$("reportSuccess").textContent=count("Visa Success");$("reportProcess").textContent=count("On Process");$("reportRefused").textContent=count("Refused");
    $("reportRows").innerHTML=filteredReportRecords.map(r=>`<tr><td>${esc(r.customer_number)}</td><td>${esc(r.full_name)}</td><td>${esc(r.country||"")}</td><td>${esc(r.visa_type||"")}</td><td>${esc(r.application_reference||"")}</td><td>${esc(r.file_opening_date||"")}</td><td>${esc(r.submission_date||"")}</td><td>${esc(r.application_status||"New Customer")}</td><td>${esc(r.decision_date||"")}</td></tr>`).join("")||'<tr><td colspan="9">No records match these filters.</td></tr>';
    setMsg("reportMsg",`${filteredReportRecords.length} application(s) found.`);
  }
  function downloadCsv(filename,headers,rows){const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const csv=[headers.map(q).join(","),...rows.map(r=>r.map(q).join(","))].join("\r\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}
  function exportVisaCsv(){const keys=["customer_number","full_name","phone_number","email_address","country","visa_type","application_reference","file_opening_date","submission_date","application_status","decision_date","visa_validity_expiry"];downloadCsv(`WBV05-visa-report-${new Date().toISOString().slice(0,10)}.csv`,["No.","Customer name","Phone","Email","Country","Visa type","Application reference","File opening date","Submission date","Status","Decision date","Visa expiry"],filteredReportRecords.map(r=>keys.map(k=>r[k])));}
  function printHtml(title,body){const w=window.open("","_blank");if(!w){alert("Please allow pop-ups to print or save PDF.");return;}w.document.write(`<!doctype html><html><head><title>${esc(title)}</title><style>body{font:12px Arial;padding:24px;color:#172b3c}h1{color:#12385a}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccd5dd;padding:7px;text-align:left}th{background:#eaf1f6}.summary{white-space:pre-wrap;line-height:1.6}</style></head><body><h1>WORLD BRIDGE</h1><h2>${esc(title)}</h2><p>Generated: ${new Date().toLocaleString()}</p>${body}</body></html>`);w.document.close();w.focus();w.print();}
  function printVisa(){printHtml("Visa Application Report",$("reportsTab").querySelector(".report-table-wrap").innerHTML);}
  function clearForm(){$("recordForm").reset();$("recordId").value="";editing=null;editingApplication=null;$("formTitle").textContent="Add customer";show("deleteBtn",false);setMsg("formMsg","");}
  function openNew(){clearForm();show("customerForm");$("customerForm").scrollIntoView({behavior:"smooth"});}
  function openEdit(id){const c=customers.find(x=>x.id===id);if(!c)return;clearForm();editing=id;editingApplication=c.application?.id||null;$("recordId").value=id;$("formTitle").textContent=`Edit customer ${customerNo(c)}`;Object.entries(customerFields).forEach(([k,i])=>$(i).value=c[k]||"");Object.entries(appFields).forEach(([k,i])=>$(i).value=c.application?.[k]||"");show("deleteBtn");show("customerForm");$("customerForm").scrollIntoView({behavior:"smooth"});}
  async function login(){setMsg("loginMsg","Signing in…");const {data,error}=await db.auth.signInWithPassword({email:val("email"),password:$("password").value});if(error){setMsg("loginMsg",error.message,true);return;}await checkProfile(data.user);}
  async function checkProfile(user){const {data,error}=await db.from("profiles").select("role,full_name").eq("id",user.id).maybeSingle();if(error||!data||data.role!=="admin"){await db.auth.signOut();setMsg("loginMsg","This account is not approved as WBV05 Admin. Please check the Supabase profile role.",true);return;}show("loginView",false);show("appView");show("logoutBtn");show("homeBtn");$("syncState").textContent="Connected";await refresh();}
  async function saveCustomer(e){
    e.preventDefault();const {data:ud}=await db.auth.getUser();const user=ud.user;if(!user)throw new Error("Your session has expired. Please sign in again.");
    const customer={};Object.entries(customerFields).forEach(([k,i])=>customer[k]=val(i)||null);customer.updated_by=user.id;
    const application={};Object.entries(appFields).forEach(([k,i])=>application[k]=val(i)||null);application.country=application.country||"Canada";application.visa_type=application.visa_type||"Visit";application.application_status=application.application_status||"New Customer";application.updated_by=user.id;
    setMsg("formMsg","Saving customer…");let cr;
    if(editing)cr=await db.from("customers").update(customer).eq("id",editing).select().single();else{customer.created_by=user.id;cr=await db.from("customers").insert(customer).select().single();}
    if(cr.error){setMsg("formMsg",cr.error.message,true);return;}
    application.customer_id=cr.data.id;let ar;
    if(editingApplication)ar=await db.from("visa_applications").update(application).eq("id",editingApplication).select().single();else{application.created_by=user.id;ar=await db.from("visa_applications").insert(application).select().single();}
    if(ar.error){setMsg("formMsg","Customer saved, but visa application could not be saved: "+ar.error.message,true);await refresh();return;}
    await refresh();clearForm();show("customerForm",false);tab("customers");
  }
  async function removeCustomer(){if(!editing||!confirm("Permanently delete this customer and linked application records?"))return;const {error}=await db.from("customers").delete().eq("id",editing);if(error){setMsg("formMsg",error.message,true);return;}clearForm();show("customerForm",false);await refresh();}

  // Finance functions use the integrated Supabase finance_transactions table created by WBV05_SETUP.sql.
  async function refreshFinance(){
    if(!db)return;
    const {data,error}=await db.from("finance_transactions").select("*, customers(customer_number,full_name)").order("transaction_date",{ascending:false}).order("created_at",{ascending:false});
    if(error){financeRows=[];setMsg("financeFormMsg","Finance table not ready. Run WBV05_SETUP.sql in Supabase SQL Editor. Details: "+error.message,true);renderFinance([]);return;}
    financeRows=data||[];renderFinance(financeRows);
  }
  function populateFinanceCustomer(){const sel=$("financeCustomer");if(!sel)return;const keep=sel.value;sel.innerHTML='<option value="">General business transaction</option>'+customers.map(c=>`<option value="${esc(c.id)}">${esc(customerNo(c))}. ${esc(c.full_name)}</option>`).join("");if([...sel.options].some(o=>o.value===keep))sel.value=keep;}
  function renderFinance(rows){
    const inc=rows.filter(r=>r.transaction_type==="Income").reduce((s,r)=>s+Number(r.received_amount||0),0),exp=rows.filter(r=>r.transaction_type==="Expense").reduce((s,r)=>s+Number(r.received_amount||0),0),id=rows.filter(r=>r.transaction_type==="Income").reduce((s,r)=>s+Number(r.due_amount||0),0),ed=rows.filter(r=>r.transaction_type==="Expense").reduce((s,r)=>s+Number(r.due_amount||0),0);
    $("financeIncome").textContent=money(inc);$("financeExpenses").textContent=money(exp);$("financeIncomeDue").textContent=money(id);$("financeExpenseDue").textContent=money(ed);$("financeNet").textContent=money(inc-exp);
    const q=val("financeSearch").toLowerCase(),type=val("financeTypeFilter");filteredFinanceRows=rows.filter(r=>(!type||r.transaction_type===type)&&[r.name,r.purpose,r.transaction_date].some(v=>String(v||"").toLowerCase().includes(q)));
    $("financeRows").innerHTML=filteredFinanceRows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.transaction_type)}</td><td>${esc(r.transaction_date||"")}</td><td>${esc(r.name||r.customers?.full_name||"")}</td><td>${esc(r.purpose||"")}</td><td>${money(r.received_amount)}</td><td>${money(r.due_amount)}</td><td><button class="small secondary" data-fin-edit="${esc(r.id)}">Edit</button></td></tr>`).join("")||'<tr><td colspan="8">No finance entries found.</td></tr>';
    document.querySelectorAll("[data-fin-edit]").forEach(b=>b.onclick=()=>openFinanceEdit(b.dataset.finEdit));
  }
  function clearFinanceForm(){ $("financeEntryForm").reset();$("financeRecordId").value="";$("financeDate").value=new Date().toISOString().slice(0,10);$("financeReceived").value="0";$("financeDue").value="0";editingFinance=null;$("financeFormTitle").textContent="Add finance entry";show("deleteFinanceBtn",false);setMsg("financeFormMsg","");populateFinanceCustomer();}
  function newFinance(){clearFinanceForm();show("financeForm");$("financeForm").scrollIntoView({behavior:"smooth"});}
  function openFinanceEdit(id){const r=financeRows.find(x=>String(x.id)===String(id));if(!r)return;clearFinanceForm();editingFinance=r.id;$("financeFormTitle").textContent="Edit finance entry";$("financeRecordId").value=r.id;$("financeKind").value=r.transaction_type;$("financeDate").value=r.transaction_date||"";$("financeCustomer").value=r.customer_id||"";$("financeName").value=r.name||"";$("financePurpose").value=r.purpose||"";$("financeReceived").value=Number(r.received_amount||0);$("financeDue").value=Number(r.due_amount||0);$("financeNotes").value=r.notes||"";show("deleteFinanceBtn");show("financeForm");$("financeForm").scrollIntoView({behavior:"smooth"});}
  async function saveFinance(e){e.preventDefault();const {data:ud}=await db.auth.getUser();const user=ud.user;if(!user)throw new Error("Session expired. Sign in again.");const type=val("financeKind");if(!["Income","Expense"].includes(type)){setMsg("financeFormMsg","Choose Income or Expense.",true);return;}const received=Number(val("financeReceived")||0),due=Number(val("financeDue")||0);if(!Number.isFinite(received)||received<0||!Number.isFinite(due)||due<0){setMsg("financeFormMsg","Enter valid non-negative amounts.",true);return;}
    const customerId=val("financeCustomer")||null,customer=customers.find(c=>c.id===customerId);const payload={transaction_type:type,transaction_date:val("financeDate")||null,customer_id:customerId,name:val("financeName")||(customer?.full_name||null),purpose:val("financePurpose")||null,received_amount:received,due_amount:due,notes:val("financeNotes")||null,updated_by:user.id};
    let result;if(editingFinance)result=await db.from("finance_transactions").update(payload).eq("id",editingFinance).select().single();else{payload.created_by=user.id;result=await db.from("finance_transactions").insert(payload).select().single();}
    if(result.error){setMsg("financeFormMsg",result.error.message,true);return;}clearFinanceForm();show("financeForm",false);await refreshFinance();setMsg("financeFormMsg","Finance entry saved.");}
  async function deleteFinance(){if(!editingFinance||!confirm("Permanently delete this finance entry?"))return;const {error}=await db.from("finance_transactions").delete().eq("id",editingFinance);if(error){setMsg("financeFormMsg",error.message,true);return;}clearFinanceForm();show("financeForm",false);await refreshFinance();}
  function populateFinanceYears(){const sel=$("financeYear");if(!sel.options.length){const y=new Date().getFullYear();for(let n=y-5;n<=y+1;n++)sel.add(new Option(String(n),String(n)));sel.value=String(y);}if(!$("financeMonth").value)$("financeMonth").value=new Date().toISOString().slice(0,7);}
  function buildFinanceReport(mode){populateFinanceYears();const month=$("financeMonth").value,year=$("financeYear").value;let rows;if(mode==="month"){if(!/^\d{4}-\d{2}$/.test(month)){alert("Choose a valid month.");return;}rows=financeRows.filter(r=>(r.transaction_date||"").startsWith(month));}else rows=financeRows.filter(r=>(r.transaction_date||"").startsWith(year));currentFinanceReport=rows;const sum=(kind,key)=>rows.filter(r=>r.transaction_type===kind).reduce((s,r)=>s+Number(r[key]||0),0),inc=sum("Income","received_amount"),idue=sum("Income","due_amount"),exp=sum("Expense","received_amount"),edue=sum("Expense","due_amount");const title=mode==="month"?"MONTHLY FINANCE STATEMENT – "+month:"YEARLY INCOME / EXPENSE SUMMARY – "+year;$("financeReportSummary").textContent=[title,"=".repeat(52),`Income received:       ${money(inc)}`,`Income still due:       ${money(idue)}`,`Expenses paid:          ${money(exp)}`,`Expenses still due:     ${money(edue)}`,`Net cash received less expenses paid: ${money(inc-exp)}`,"","Yearly income is shown before tax; this is a bookkeeping total, not a tax calculation."].join("\n");$("financeReportRows").innerHTML=rows.map(r=>`<tr><td>${esc(r.transaction_date||"")}</td><td>${esc(r.transaction_type)}</td><td>${esc(r.name||"")}</td><td>${esc(r.purpose||"")}</td><td>${money(r.received_amount)}</td><td>${money(r.due_amount)}</td></tr>`).join("")||'<tr><td colspan="6">No transactions for this period.</td></tr>';}
  function financeCsv(){downloadCsv("WBV05-finance-transactions.csv",["Date","Type","Name","Purpose","Received / Paid","Due","Notes"],financeRows.map(r=>[r.transaction_date,r.transaction_type,r.name,r.purpose,r.received_amount,r.due_amount,r.notes]));}
  function printFinance(){const summary=esc($("financeReportSummary").textContent).replace(/\n/g,"<br>");printHtml("Financial Statement",`<div class="summary">${summary}</div><table>${$("financeReportsTab").querySelector("table").innerHTML}</table>`);}
  function init(){
    if(!ready||!window.supabase){show("setupNotice");$("loginBtn").disabled=true;return;}
    db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    $("loginBtn").onclick=()=>login().catch(e=>setMsg("loginMsg",e.message,true));$("logoutBtn").onclick=async()=>{await db.auth.signOut();show("appView",false);show("loginView");show("logoutBtn",false);show("homeBtn",false);$("syncState").textContent="Signed out";};
    $("homeBtn").onclick=()=>{show("customerForm",false);show("financeForm",false);tab("dashboard");window.scrollTo({top:0,behavior:"smooth"});};
    $("recordForm").onsubmit=e=>saveCustomer(e).catch(e=>setMsg("formMsg",e.message,true));$("deleteBtn").onclick=removeCustomer;
    $("newCustomerBtn").onclick=$("newCustomerTop").onclick=openNew;$("cancelForm").onclick=()=>{show("customerForm",false);clearForm();};
    $("searchBox").oninput=filterCustomers;$("statusFilter").onchange=filterCustomers;
    document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
    ["reportCountry","reportStatus","reportFrom","reportTo","reportDateField"].forEach(id=>$(id).addEventListener("change",generateReport));
    $("generateReport").onclick=generateReport;$("resetReport").onclick=()=>{["reportCountry","reportStatus","reportFrom","reportTo"].forEach(id=>$(id).value="");$("reportDateField").value="file_opening_date";generateReport();};$("exportCsv").onclick=exportVisaCsv;$("printReport").onclick=printVisa;
    $("newFinanceBtn").onclick=newFinance;$("cancelFinance").onclick=()=>{show("financeForm",false);clearFinanceForm();};$("clearFinanceForm").onclick=clearFinanceForm;$("financeEntryForm").onsubmit=e=>saveFinance(e).catch(e=>setMsg("financeFormMsg",e.message,true));$("deleteFinanceBtn").onclick=deleteFinance;
    $("financeSearch").oninput=()=>renderFinance(financeRows);$("financeTypeFilter").onchange=()=>renderFinance(financeRows);$("financeClearFilter").onclick=()=>{$("financeSearch").value="";$("financeTypeFilter").value="";renderFinance(financeRows);};
    $("showMonthly").onclick=()=>buildFinanceReport("month");$("showYearly").onclick=()=>buildFinanceReport("year");$("monthlyPdf").onclick=()=>{buildFinanceReport("month");printFinance();};$("yearlyPdf").onclick=()=>{buildFinanceReport("year");printFinance();};$("financeCsv").onclick=financeCsv;
    db.auth.getSession().then(({data})=>{if(data.session)checkProfile(data.session.user).catch(e=>setMsg("loginMsg",e.message,true));});
  }
  init();
  if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();