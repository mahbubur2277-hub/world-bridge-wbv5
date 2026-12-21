(() => {
  const cfg = window.WBV3_CONFIG || {};
  const $ = id => document.getElementById(id);
  const ready = cfg.SUPABASE_URL?.startsWith("https://") &&
    cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");
  let db, customers = [], editing = null, editingApplication = null;

  const customerFields = {
    full_name:"fullName", phone_number:"phone", whatsapp_number:"whatsapp",
    email_address:"customerEmail", address:"address", contact_date:"contactDate"
  };
  const appFields = {
    country:"country", visa_type:"visaType", file_opening_date:"fileDate",
    application_reference:"reference", submission_date:"submissionDate",
    application_status:"status", decision_date:"decisionDate",
    visa_validity_expiry:"expiryDate", notes:"notes"
  };
  const val = id => $(id).value.trim();
  const setMsg = (id, msg, error=false) => {
    $(id).textContent=msg;
    $(id).className="message "+(error?"error":"");
  };
  function show(id, yes=true) { $(id).classList.toggle("hidden", !yes); }
  function tab(name) {
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
    ["dashboard","customers","applications"].forEach(t=>show(t+"Tab",t===name));
  }
  function escapeHtml(s="") {
    return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function whatsappLink(number, name) {
    let digits=String(number||"").replace(/\D/g,"");
    if(digits.startsWith("0")) digits="44"+digits.slice(1);
    const msg=encodeURIComponent(`Hello ${name||""}, this is World Bridge Visa. How can we help you?`);
    return `https://wa.me/${digits}?text=${msg}`;
  }
  async function refresh() {
    const {data,error}=await db.from("customers")
      .select("*, visa_applications(*)").order("created_at",{ascending:false});
    if(error) throw error;
    customers=(data||[]).map(c=>({...c, application:(c.visa_applications||[])[0]||null}));
    render();
  }
  function card(c) {
    const a=c.application||{};
    const wa=c.whatsapp_number||c.phone_number||"";
    const waButton=wa ? `<a class="small secondary" target="_blank" rel="noopener" href="${whatsappLink(wa,c.full_name)}">WhatsApp</a>` : "";
    return `<div class="item"><div><b>${escapeHtml(c.customer_id)} · ${escapeHtml(c.full_name)}</b><small>${escapeHtml(c.phone_number||"")} · ${escapeHtml(a.country||"")} · ${escapeHtml(a.application_status||"New Customer")}</small></div><div class="itemactions">${waButton}<button class="small secondary" data-edit="${c.id}">View / Edit</button></div></div>`;
  }
  function render() {
    $("totalCount").textContent=customers.length;
    const count=s=>customers.filter(c=>(c.application?.application_status||"New Customer")===s).length;
    $("newCount").textContent=count("New Customer");
    $("processCount").textContent=count("On Process");
    $("successCount").textContent=count("Visa Success");
    $("refusedCount").textContent=count("Refused");
    $("closedCount").textContent=count("Closed");
    $("recentList").innerHTML=customers.slice(0,5).map(card).join("")||"No customer records yet.";
    filterCustomers();
    $("applicationList").innerHTML=customers.filter(c=>c.application).map(c=>{
      const a=c.application;
      return `<div class="item"><div><b>${escapeHtml(c.customer_id)} · ${escapeHtml(c.full_name)}</b><small>${escapeHtml(a.country||"")} · ${escapeHtml(a.visa_type||"")} · ${escapeHtml(a.application_reference||"No reference")}</small></div><span class="status">${escapeHtml(a.application_status||"New Customer")}</span></div>`;
    }).join("")||"No applications recorded yet.";
  }
  function filterCustomers() {
    const q=val("searchBox").toLowerCase(), status=val("statusFilter");
    const rows=customers.filter(c=>{
      const a=c.application||{};
      return (!status||(a.application_status||"New Customer")===status) &&
        [c.customer_id,c.full_name,c.phone_number,c.email_address,a.application_reference,a.country]
          .some(v=>String(v||"").toLowerCase().includes(q));
    });
    $("customerList").innerHTML=rows.map(card).join("")||"No matching customers.";
    document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openEdit(b.dataset.edit));
  }
  function clearForm() {
    $("recordForm").reset(); $("recordId").value="";
    editing=null; editingApplication=null;
    $("formTitle").textContent="Add customer"; show("deleteBtn",false); setMsg("formMsg","");
  }
  function openNew() {
    clearForm(); show("customerForm"); $("customerForm").scrollIntoView({behavior:"smooth"});
  }
  function openEdit(id) {
    const c=customers.find(x=>x.id===id); if(!c)return;
    clearForm(); editing=id; editingApplication=c.application?.id||null;
    $("recordId").value=id; $("formTitle").textContent=`Edit ${c.customer_id}`;
    Object.entries(customerFields).forEach(([col,input])=>$(input).value=c[col]||"");
    Object.entries(appFields).forEach(([col,input])=>$(input).value=c.application?.[col]||"");
    show("deleteBtn"); show("customerForm"); $("customerForm").scrollIntoView({behavior:"smooth"});
  }
  async function login() {
    setMsg("loginMsg","Signing in…");
    const {data,error}=await db.auth.signInWithPassword({email:val("email"),password:$("password").value});
    if(error){setMsg("loginMsg",error.message,true);return;}
    await checkProfile(data.user);
  }
  async function checkProfile(user) {
    const {data,error}=await db.from("profiles").select("role,full_name").eq("id",user.id).maybeSingle();
    if(error||!data||data.role!=="admin") {
      await db.auth.signOut();
      setMsg("loginMsg","This account is not approved as WBV3 Admin. Please check the Supabase profile role.",true);
      return;
    }
    show("loginView",false); show("appView"); show("logoutBtn"); show("homeBtn");
    $("syncState").textContent="Connected";
    await refresh();
  }
  async function save(e) {
    e.preventDefault();
    const userResult=await db.auth.getUser();
    const user=userResult.data.user;
    if(!user) throw new Error("Your session has expired. Please sign in again.");
    const customer={};
    Object.entries(customerFields).forEach(([col,input])=>customer[col]=val(input)||null);
    customer.updated_by=user.id;
    const application={};
    Object.entries(appFields).forEach(([col,input])=>application[col]=val(input)||null);
    application.country=application.country||"Canada";
    application.visa_type=application.visa_type||"Visit";
    application.application_status=application.application_status||"New Customer";
    application.updated_by=user.id;
    setMsg("formMsg","Saving customer…");
    let customerResult;
    if(editing) {
      customerResult=await db.from("customers").update(customer).eq("id",editing).select().single();
    } else {
      customer.created_by=user.id;
      customerResult=await db.from("customers").insert(customer).select().single();
    }
    if(customerResult.error) { setMsg("formMsg",customerResult.error.message,true); return; }
    const customerId=customerResult.data.id;
    application.customer_id=customerId;
    let appResult;
    if(editingApplication) {
      appResult=await db.from("visa_applications").update(application).eq("id",editingApplication).select().single();
    } else {
      application.created_by=user.id;
      appResult=await db.from("visa_applications").insert(application).select().single();
    }
    if(appResult.error) {
      setMsg("formMsg","Customer saved, but visa application could not be saved: "+appResult.error.message,true);
      await refresh();
      return;
    }
    setMsg("formMsg",`Saved ${customerResult.data.customer_id}`);
    await refresh(); clearForm(); show("customerForm",false); tab("customers");
  }
  async function remove() {
    if(!editing||!confirm("Permanently delete this customer and linked application records?"))return;
    const {error}=await db.from("customers").delete().eq("id",editing);
    if(error){setMsg("formMsg",error.message,true);return;}
    clearForm(); show("customerForm",false); await refresh();
  }
  async function signout() {
    await db.auth.signOut(); show("appView",false); show("loginView");
    show("logoutBtn",false); show("homeBtn",false); $("syncState").textContent="Signed out";
  }
  function init() {
    if(!ready||!window.supabase) {
      show("setupNotice"); $("loginBtn").disabled=true; return;
    }
    db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    $("loginBtn").onclick=()=>login().catch(e=>setMsg("loginMsg",e.message,true));
    $("logoutBtn").onclick=signout;
    $("homeBtn").onclick=()=>{ show("customerForm",false); clearForm(); tab("dashboard"); window.scrollTo({top:0,behavior:"smooth"}); };
    $("recordForm").onsubmit=e=>save(e).catch(err=>setMsg("formMsg",err.message,true));
    $("deleteBtn").onclick=remove;
    $("newCustomerBtn").onclick=$("newCustomerTop").onclick=openNew;
    $("cancelForm").onclick=()=>{show("customerForm",false);clearForm();};
    $("searchBox").oninput=filterCustomers;
    $("statusFilter").onchange=filterCustomers;
    document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
    db.auth.getSession().then(({data})=>{
      if(data.session)checkProfile(data.session.user).catch(e=>setMsg("loginMsg",e.message,true));
    });
  }
  init();
  if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();
