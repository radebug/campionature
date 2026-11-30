const $ = (s) => document.querySelector(s);

/* ============================
   Custom modal helpers (replace native alert/confirm to avoid browser domain label)
   ============================ */
function showAlert(msg) {
  return new Promise(resolve => {
    const overlay = document.getElementById('customModalOverlay');
    const body    = document.getElementById('customModalBody');
    const btns    = document.getElementById('customModalBtns');
    if (!overlay) { window._nativeAlert(msg); resolve(); return; }
    body.textContent = msg;
    btns.innerHTML = '';
    const ok = document.createElement('button');
    ok.className = 'btn primary'; ok.textContent = 'OK';
    ok.onclick = () => { overlay.style.display = 'none'; resolve(); };
    btns.appendChild(ok);
    overlay.style.display = 'flex';
    setTimeout(() => ok.focus(), 50);
  });
}
function showConfirm(msg) {
  return new Promise(resolve => {
    const overlay = document.getElementById('customModalOverlay');
    const body    = document.getElementById('customModalBody');
    const btns    = document.getElementById('customModalBtns');
    if (!overlay) { resolve(window._nativeConfirm(msg)); return; }
    body.textContent = msg;
    btns.innerHTML = '';
    const cancel = document.createElement('button');
    cancel.className = 'btn ghost'; cancel.textContent = 'Annulla';
    cancel.onclick = () => { overlay.style.display = 'none'; resolve(false); };
    const ok = document.createElement('button');
    ok.className = 'btn primary'; ok.textContent = 'Conferma';
    ok.onclick = () => { overlay.style.display = 'none'; resolve(true); };
    btns.append(cancel, ok);
    overlay.style.display = 'flex';
    setTimeout(() => ok.focus(), 50);
  });
}
// Dismiss modal on overlay click
document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('customModalOverlay');
  if (overlay) overlay.addEventListener('click', e => {
    if (e.target === overlay) { /* don't close on overlay click — user must press button */ }
  });
});

const els = {
  btnOpenFolder: $("#btnOpenFolder"),
  folderStatus: $("#folderStatus"),
  btnLoad: $("#btnLoad"),
  btnSave: $("#btnSave"),
  fileNote: $("#fileNote"),
  filePicker: $("#filePicker"),
  search: $("#search"),
  btnAddProduct: $("#btnAddProduct"),
  btnAddCategory: $("#btnAddCategory"),
  btnShipments: $("#btnShipments"),
  btnExportExcel: $("#btnExportExcel"),
  btnResetAllStock: $("#btnResetAllStock"),
  catSearch: $("#catSearch"),
  categoryList: $("#categoryList"),
  filterLine: $("#filterLine"),
  productGrid: $("#productGrid"),
  empty: $("#empty"),
  catDlg: $("#catDlg"),
  catForm: $("#catForm"),
  catTitle: $("#catTitle"),
  catName: $("#catName"),
  prodDlg: $("#prodDlg"),
  prodForm: $("#prodForm"),
  prodTitle: $("#prodTitle"),
  prodName: $("#prodName"),
  prodCtSize: $("#prodCtSize"),
  prodCustomsCode: $("#prodCustomsCode"),
  prodUnitWeightKg: $("#prodUnitWeightKg"),
  prodPosition: $("#prodPosition"),
  prodCategory: $("#prodCategory"),
  prodCategoriesBox: $("#prodCategoriesBox"),
  prodWordings: $("#prodWordings"),
  prodCodes: $("#prodCodes"),
  prodNotes: $("#prodNotes"),
  prodImageFileName: $("#prodImageFileName"),
  imgPreview: $("#imgPreview"),
  btnPickImage: $("#btnPickImage"),
  btnClearImage: $("#btnClearImage"),
  imgFilePicker: $("#imgFilePicker"),
  imgHint: $("#imgHint"),
  stockDlg: $("#stockDlg"),
  stockHeader: $("#stockHeader"),
  lotList: $("#lotList"),
  stockExpiry: $("#stockExpiry"),
  stockUnknownExpiry: $("#stockUnknownExpiry"),
  stockQty: $("#stockQty"),
  btnStockAdd: $("#btnStockAdd"),
  btnStockWithdraw: $("#btnStockWithdraw"),
  btnStockOrder: $("#btnStockOrder"),
  stockMsg: $("#stockMsg"),
  infoDlg: $("#infoDlg"),
  infoTitle: $("#infoTitle"),
  infoSub: $("#infoSub"),
  infoWordings: $("#infoWordings"),
  infoCodes: $("#infoCodes"),
  infoLots: $("#infoLots"),
  btnCatCancel: $("#btnCatCancel"),
  btnProdCancel: $("#btnProdCancel"),
  btnProdDuplicate: $("#btnProdDuplicate"),
  shipDlg: $("#shipDlg"),
  shipForm: $("#shipForm"),
  shipTitle: $("#shipTitle"),
  shipProductName: $("#shipProductName"),
  shipDate: $("#shipDate"),
  shipQty: $("#shipQty"),
  shipDestination: $("#shipDestination"),
  shipRecipient: $("#shipRecipient"),
  shipReference: $("#shipReference"),
  shipNotes: $("#shipNotes"),
  shipAvailableNote: $("#shipAvailableNote"),
  btnShipCancel: $("#btnShipCancel"),
  shipHistDlg: $("#shipHistDlg"),
  shipHistBody: $("#shipHistBody"),
  shipHistSearch: $("#shipHistSearch"),
  shipHistCount: $("#shipHistCount"),
  btnShipHistClose: $("#btnShipHistClose"),
  btnShipExport: $("#btnShipExport"),
  cardTpl: $("#cardTpl"),
  // Cart elements (new layout)
  shipmentCartList: $("#shipmentCartList"),
  shipmentCartSummary: $("#shipmentCartSummary"),
  cartOverview: $("#cartOverview"),
  btnClearCart: $("#btnClearCart"),
  cartShipDate: $("#cartShipDate"),
  cartDestination: $("#cartDestination"),
  cartRecipient: $("#cartRecipient"),
  cartReference: $("#cartReference"),
  cartNotes: $("#cartNotes"),
  cartExtraUE: null, // removed — kept for compat
  cartCampionatura: $("#cartCampionatura"),
  btnCreateShipment: $("#btnCreateShipment"),
  btnCartPdf: $("#btnCartPdf"),
  btnCartExcel: $("#btnCartExcel"),
  btnCartDhl: $("#btnCartDhl"),
};

/* -------------------- Supabase + Portal Auth -------------------- */
const SUPABASE_URL = window.SUPABASE_URL;
const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY;
const CATALOGUE_ROW_ID = "main";

let supabaseClient = null;
let catalogueRevision = null;
let catalogueSaveQueue = Promise.resolve();
let catalogueEditVersion = 0;

const PORTAL_SESSION_KEY = "portal_session_v1";
let portalSession = null;

function loadPortalSession() {
  try {
    const raw = localStorage.getItem(PORTAL_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.token) return null;
    // If we have a refresh_token, initSupabase will handle renewal — don't expire locally
    if (!s.supabaseSession && s.exp && Date.now() > (s.exp * 1000)) {
      localStorage.removeItem(PORTAL_SESSION_KEY);
      return null;
    }
    return s;
  } catch { return null; }
}
function savePortalSession(s) {
  portalSession = s;
  localStorage.setItem(PORTAL_SESSION_KEY, JSON.stringify(s));
  refreshAuthUI();
}
function clearPortalSession() {
  portalSession = null;
  secureRequests = [];
  shipmentCart = [];
  document.getElementById("commRequestsDlg")?.close();
  const requestBody = document.getElementById("commReqBody");
  if (requestBody) requestBody.replaceChildren();
  localStorage.removeItem(PORTAL_SESSION_KEY);
  refreshAuthUI();
}
function isAdmin() { return portalSession?.role === "admin"; }
function isCommerciale() { return ["commerciale", "marketing"].includes(portalSession?.role); }
function isOmaggiAccount() {
  const username = (portalSession?.username || "").toLowerCase().trim();
  const email = (portalSession?.email || "").toLowerCase().trim();
  // Supabase mostra spesso l'account come email (es. omaggi@campionature.local).
  // Il pulsante deve quindi essere visibile sia per username "omaggi" sia per email che inizia con "omaggi@".
  return username === "omaggi" || username.startsWith("omaggi@") || email === "omaggi" || email.startsWith("omaggi@");
}

/* ---- EmailJS config (per invio automatico) ---- */
// Per attivare l'invio automatico:
// 1. Registrati su https://www.emailjs.com (piano gratuito: 200 email/mese)
// 2. Crea un "Email Service" collegato a Gmail/Outlook e copia il Service ID
// 3. Crea un "Email Template" con variabili {{reference}}, {{email}}, {{product_list}}, {{date}}
//    e come allegato usa {{pdf_attachment}} con nome {{pdf_name}}
// 4. Copia il tuo Public Key dalla sezione Account
// 5. Sostituisci i valori EMAILJS_* qui sotto
const EMAILJS_SERVICE_ID  = "service_cj0rkor";
const EMAILJS_TEMPLATE_ID = "template_gm4ulb7";
const EMAILJS_PUBLIC_KEY  = "Xt-FOX9VRrybIkv1k";
const EMAILJS_CONFIGURED  = true;

function refreshAuthUI() {
  const st = document.getElementById("authStatus");
  const btnLogin = document.getElementById("btnLogin");
  const btnLogout = document.getElementById("btnLogout");
  const u = document.getElementById("authUser");
  const p = document.getElementById("authPass");

  if (portalSession?.token) {
    if (st) st.textContent = `👤 ${portalSession.username} (${portalSession.role})`;
    if (btnLogin) btnLogin.style.display = "none";
    if (btnLogout) btnLogout.style.display = "";
    if (u) u.style.display = "none";
    if (p) p.style.display = "none";
  } else {
    if (st) st.textContent = "Viewer";
    if (btnLogin) btnLogin.style.display = "";
    if (btnLogout) btnLogout.style.display = "none";
    if (u) u.style.display = "";
    if (p) p.style.display = "";
  }

  // Apply role class to body for CSS targeting
  document.body.classList.remove('role-admin', 'role-commerciale', 'role-marketing', 'role-viewer');
  if (portalSession?.role) document.body.classList.add('role-' + (isCommerciale() ? 'commerciale' : portalSession.role));

  // Show info banner for commerciale role
  const commBanner = document.getElementById('commInfoBanner');
  if (commBanner) commBanner.style.display = isCommerciale() ? 'flex' : 'none';

  const editable = isAdmin();
  if (els?.btnSave) {
    els.btnSave.disabled = !editable;
    els.btnSave.title = editable ? "" : "Login as admin to save changes";
  }
  if (els?.btnAddProduct) {
    els.btnAddProduct.disabled = !editable;
    els.btnAddProduct.style.opacity = editable ? "" : ".4";
  }
  if (els?.btnAddCategory) {
    els.btnAddCategory.disabled = !editable;
    els.btnAddCategory.style.opacity = editable ? "" : ".4";
  }
  const btnImportExcel = document.getElementById("btnImportExcel");
  if (btnImportExcel) {
    btnImportExcel.disabled = !editable;
    btnImportExcel.style.opacity = editable ? "" : ".4";
  }
  if (els?.btnShipments) {
    els.btnShipments.disabled = !state;
    els.btnShipments.style.display = isCommerciale() ? 'none' : '';
  }
  if (els?.btnExportExcel) {
    els.btnExportExcel.disabled = !state;
    els.btnExportExcel.style.display = isCommerciale() ? 'none' : '';
  }
  if (els?.btnResetAllStock) {
    const showReset = !!state && isOmaggiAccount();
    els.btnResetAllStock.style.display = showReset ? '' : 'none';
    els.btnResetAllStock.disabled = !showReset;
  }
  const btnCommRequests = document.getElementById('btnCommRequests');
  if (btnCommRequests) btnCommRequests.style.display = (isAdmin() || isCommerciale()) ? '' : 'none';
  // Commerciale: hide/show cart form elements accordingly
  updateCartUIForRole();
  // Barcode buttons: update visibility based on login state
  if (typeof refreshBarcodeButtons === 'function') refreshBarcodeButtons();
}

function applyVerifiedUser(user) {
  const role = user?.app_metadata?.sampling_role || (user?.email === "omaggi@campionature.local" ? "admin" : null);
  if (!["admin", "commerciale", "marketing"].includes(role)) {
    clearPortalSession();
    return false;
  }
  portalSession = { token: "verified", username: user.email.split("@")[0], email: user.email, role, userId: user.id };
  refreshAuthUI();
  return true;
}
async function initSupabase() {
  localStorage.removeItem(PORTAL_SESSION_KEY);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return;
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabaseClient.auth.getUser();
  if (!error && data.user) applyVerifiedUser(data.user);
  else clearPortalSession();
}

async function loadCatalogueOnline() {
  if (!supabaseClient) return false;
  const { data, error } = await supabaseClient
    .from("catalogue")
    .select("data, updated_at")
    .eq("id", CATALOGUE_ROW_ID)
    .single();
  if (error) { console.warn("Supabase load failed:", error.message); return false; }
  const obj = data?.data || {};
  validateAndNormalize(obj);
  state = obj;
  catalogueRevision = data.updated_at;
  loadedFileName = "online:supabase/catalogue/main";
  setEnabled(true);
  setDirty(false);
  render();
  refreshAuthUI();
  return true;
}

async function portalLogin(username, password) {
  if (!supabaseClient) { await showAlert("Supabase not configured."); return; }
  const normalized = username.trim().toLowerCase();
  const email = normalized.includes("@") ? normalized : normalized + "@campionature.local";
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error || !data?.user) { await showAlert("Login failed: " + (error?.message || "Invalid credentials")); return; }
  if (!applyVerifiedUser(data.user)) {
    await supabaseClient.auth.signOut();
    await showAlert("Account non autorizzato. Contattare l'amministratore.");
    return;
  }
  await loadCatalogueOnline();
  if (state) render();
}

function updateCartUIForRole() {
  const comm = isCommerciale();
  const cartForm = document.querySelector('.cart-form');
  if (!cartForm) return;
  let addressButton=document.getElementById('btnAddressBook');
  if(!addressButton){addressButton=operationButton('Rubrica destinatari',openAddressBook);addressButton.id='btnAddressBook';cartForm.prepend(addressButton);}
  addressButton.hidden=!(isAdmin()||isCommerciale());

  // Elements that belong to the admin/normal shipment form
  const adminEls = [
    cartForm.querySelector('.cart-form-title'),
    ...Array.from(cartForm.querySelectorAll('.grid2')),
    document.getElementById('btnCreateShipment'),
    cartForm.querySelector('.cart-action-row'),
  ];

  if (comm) {
    // Hide all normal shipment fields
    adminEls.forEach(el => { if (el) el.style.display = 'none'; });

    // Create comm-fields block if not yet present
    if (!document.getElementById('comm-fields')) {
      const commFields = document.createElement('div');
      commFields.id = 'comm-fields';
      commFields.innerHTML = `
        <div class="cart-form-title" style="margin-bottom:10px">Richiesta Campionatura</div>
        <label class="row" style="margin-bottom:8px">
          <span>Nome Commerciale <span style="color:#e74c3c">*</span></span>
          <input id="commName" type="text" placeholder="Nome e cognome" autocomplete="off" />
        </label>
        <label class="row" style="margin-bottom:8px">
          <span>Email <span style="color:#e74c3c">*</span></span>
          <input id="commEmail" type="email" placeholder="tua.email@esempio.com" autocomplete="off" />
        </label>
        <label class="row" style="margin-bottom:8px">
          <span>Riferimento / Cliente <span style="color:#e74c3c">*</span></span>
          <input id="commReference" type="text" placeholder="Nome cliente o riferimento" autocomplete="off" />
        </label>
        <label class="row" style="margin-bottom:8px">
          <span>Destinazione</span>
          <input id="commDestination" type="text" placeholder="Paese / città" autocomplete="off" />
        </label>
        <label class="row" style="margin-bottom:4px">
          <span>Indirizzo <span style="color:#e74c3c">*</span></span>
          <input id="commAddress" type="text" placeholder="Via, numero civico, CAP" autocomplete="off" />
        </label>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#555;margin-bottom:8px;cursor:pointer;padding-left:2px">
          <input type="checkbox" id="commNoAddress" style="width:auto;margin:0" />
          Non ho un indirizzo
        </label>
        <label class="row" style="margin-bottom:8px">
          <span>Campionatura richiesta per il</span>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="commDeliveryDate" type="text" placeholder="DD/MM/AAAA" style="flex:1" autocomplete="off" />
            <label style="display:flex;align-items:center;gap:4px;white-space:nowrap;font-size:12px;cursor:pointer">
              <input type="checkbox" id="commAsSoonAsPossible" style="width:auto" />
              Non ho una data
            </label>
          </div>
        </label>
        <label class="row" style="margin-bottom:8px">
          <span>Note</span>
          <textarea id="commNotes" rows="2" placeholder="Eventuali note o istruzioni aggiuntive…" style="resize:vertical;font-size:12px;padding:6px 8px"></textarea>
        </label>
        <div style="display:flex;gap:8px;margin-top:6px">
          <button class="btn primary" type="button" id="btnSendSamplingRequest" style="flex:1">
            📧 Invia Richiesta
          </button>
          <button class="btn ghost danger" type="button" id="btnClearCommCart" style="white-space:nowrap" title="Svuota carrello e campi">
            🗑 Clear
          </button>
        </div>
      `;
      // Insert at top of cart-form, before everything else
      cartForm.insertBefore(commFields, cartForm.firstChild);
      document.getElementById('btnSendSamplingRequest').addEventListener('click', sendSamplingRequest);
      document.getElementById('btnClearCommCart').addEventListener('click', clearCommCart);

      // "Non ho una data" checkbox disables date field
      document.getElementById('commAsSoonAsPossible').addEventListener('change', function() {
        const dateInput = document.getElementById('commDeliveryDate');
        if (this.checked) { dateInput.value = ''; dateInput.disabled = true; }
        else { dateInput.disabled = false; }
      });

      // "Non ho un indirizzo" checkbox disables address field
      document.getElementById('commNoAddress').addEventListener('change', function() {
        const addrInput = document.getElementById('commAddress');
        if (this.checked) { addrInput.value = ''; addrInput.disabled = true; }
        else { addrInput.disabled = false; }
      });
    }

    document.getElementById('comm-fields').style.display = '';

  } else {
    // Restore normal admin view
    adminEls.forEach(el => { if (el) el.style.display = ''; });
    const commFields = document.getElementById('comm-fields');
    if (commFields) commFields.style.display = 'none';
  }
}

let samplingSubmissionInFlight = false;
async function sendSamplingRequest() {
  if (samplingSubmissionInFlight) return;
  if (!isCommerciale() || !supabaseClient) { await showAlert("Accesso commerciale o marketing richiesto."); return; }
  if (!shipmentCart.length) { await showAlert("Il carrello è vuoto."); return; }


  const asap        = document.getElementById('commAsSoonAsPossible')?.checked;
  const delivDate   = asap ? 'Non ho una data' : (document.getElementById('commDeliveryDate')?.value || '').trim();

  const name        = (document.getElementById('commName')?.value || '').trim();
  const email       = (document.getElementById('commEmail')?.value || '').trim();
  const reference   = (document.getElementById('commReference')?.value || '').trim();
  const destination = (document.getElementById('commDestination')?.value || '').trim();
  const noAddress   = document.getElementById('commNoAddress')?.checked;
  const address     = noAddress ? 'Non fornito' : (document.getElementById('commAddress')?.value || '').trim();
  const notes       = (document.getElementById('commNotes')?.value || '').trim();

  if (!name)      { await showAlert("Il campo Nome Commerciale è obbligatorio."); document.getElementById('commName')?.focus(); return; }
  if (!email)     { await showAlert("Il campo Email è obbligatorio."); document.getElementById('commEmail')?.focus(); return; }
  if (!reference) { await showAlert("Il campo Riferimento è obbligatorio."); document.getElementById('commReference')?.focus(); return; }
  if (!noAddress && !address) { await showAlert("Il campo Indirizzo è obbligatorio. Se non hai un indirizzo, spunta 'Non ho un indirizzo'."); document.getElementById('commAddress')?.focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { await showAlert("Inserisci un indirizzo email valido."); document.getElementById('commEmail')?.focus(); return; }
  const missingCustom = shipmentCart.find(item => isCustomRequestProduct(state.products.find(p=>p.id===item.productId)) && !customRequestText(item));
  if (missingCustom) { await showAlert("Inserisci la descrizione per ogni Custom Request."); document.getElementById("custom-request-"+missingCustom.id)?.focus(); return; }
  // Email and PDF are optional side effects of a persisted request.

  const requestRecord = {
    name, email, reference, destination, address, notes, deliveryDate: delivDate,
    items: shipmentCart.map(item => ({
      productId: item.productId, productName: item.productName, qty: item.qty, unitMode: item.unitMode, customRequest: customRequestText(item)
    }))
  };
  const submitButton = document.getElementById('btnSendSamplingRequest');
  if (submitButton?.disabled) return;
  samplingSubmissionInFlight = true;
  if (submitButton) submitButton.disabled = true;
  let saved;
  try {
    const { data, error } = await supabaseClient.from('sampling_requests_v2')
      .insert({ payload: requestRecord }).select('id,request_number').single();
    if (error || !data) throw error || new Error("Missing request number");
    saved = data;
  } catch (error) {
    samplingSubmissionInFlight = false;
    if (submitButton) submitButton.disabled = false;
    await showAlert("Salvataggio non confermato: " + error.message + ". Controlla lo storico prima di riprovare.");
    return;
  }
  const requestNumber = saved.request_number;
  const submittedItems = requestRecord.items;
  shipmentCart = [];
  const warnings = [];
  let doc = null;
  let pdfFileName = "";
  try {
  // ---- Build PDF ----
  const jspdfNs = window.jspdf;
  if (!jspdfNs?.jsPDF) throw new Error("Libreria PDF non disponibile");
  doc = new jspdfNs.jsPDF();
  let y = 18;

  doc.setFillColor(19, 25, 33);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16); doc.setFont(undefined, 'bold');
  doc.text('Richiesta Campionatura — Balconi Dolciaria', 14, 12);
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  doc.text(`N° ${requestNumber}  |  Data: ${new Date().toLocaleDateString('it-IT')}`, 14, 21);
  doc.setTextColor(0, 0, 0); y = 38;

  doc.setFontSize(12); doc.setFont(undefined, 'bold');
  doc.text('Dettagli Richiesta', 14, y); y += 6;
  doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  const detailRows = [
    ['Nome Commerciale', name],
    ['Email', email],
    ['Riferimento / Cliente', reference],
    ['Destinazione', destination || '—'],
    ['Indirizzo', address || '—'],
    ['Campionatura richiesta per il', delivDate || '—'],
  ];
  if (notes) detailRows.push(['Note', notes]);
  for (const [label, val] of detailRows) {
    doc.setFont(undefined, 'bold'); doc.text(`${label}:`, 14, y);
    doc.setFont(undefined, 'normal');
    const lines = doc.splitTextToSize(val, 110);
    doc.text(lines, 75, y);
    y += 6 * lines.length;
  }
  y += 4;

  doc.setFontSize(12); doc.setFont(undefined, 'bold');
  doc.text('Prodotti Richiesti', 14, y); y += 6;
  doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;
  doc.setFillColor(240, 242, 242); doc.rect(14, y - 3, 182, 8, 'F');
  doc.setFontSize(10); doc.setFont(undefined, 'bold');
  doc.text('#', 16, y + 3); doc.text('Prodotto', 24, y + 3); doc.text('Quantità', 145, y + 3); doc.text('Modalità', 170, y + 3);
  y += 10;
  doc.setFont(undefined, 'normal');
  submittedItems.forEach((item, i) => {
    if (y > 275) { doc.addPage(); y = 16; }
    const bg = i % 2 === 0 ? [255, 255, 255] : [248, 250, 250];
    doc.setFillColor(...bg); doc.rect(14, y - 4, 182, 8, 'F');
    doc.text(String(i + 1), 16, y + 1);
    doc.text(item.productName.substring(0, 55), 24, y + 1);
    doc.text(String(item.qty), 150, y + 1);
    doc.text(item.unitMode === 'ct' ? 'CT' : 'unità', 172, y + 1);
    y += 8;
    y = writeCustomRequestPDF(doc,item,y);
  });

  pdfFileName = `campionatura_N${requestNumber}_${name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(pdfFileName);
  } catch(error) { warnings.push("PDF: " + error.message); }


  // ---- Testo email ----
  const productList = submittedItems.map((it, i) =>
    `  ${i + 1}. ${requestItemLabel(it)} — ${it.qty} ${it.unitMode === 'ct' ? 'CT' : 'unità'}`
  ).join('\n');
  const emailBody = [
    `${name} ha inviato una richiesta di campionatura (N°${requestNumber}).`,
    ``,
    `Nome Commerciale: ${name}`,
    `Email: ${email}`,
    `Riferimento / Cliente: ${reference}`,
    `Destinazione: ${destination || '—'}`,
    `Indirizzo: ${address || '—'}`,
    `Campionatura richiesta per il: ${delivDate || '—'}`,
    notes ? `Note: ${notes}` : null,
    ``,
    `--- PRODOTTI RICHIESTI ---`,
    productList,
  ].filter(l => l !== null).join('\n');

  // ---- Invia via EmailJS ----
  const btn = document.getElementById('btnSendSamplingRequest');
  const origText = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Invio in corso…'; }
  try {
    if (!EMAILJS_CONFIGURED) throw new Error('EmailJS non configurato');
    if (!window.emailjs) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
        const timer = setTimeout(()=>reject(new Error('Timeout caricamento servizio email')),15000);
        s.onload = ()=>{clearTimeout(timer);resolve();}; s.onerror = ()=>{clearTimeout(timer);reject(new Error('Servizio email non disponibile'));};
        document.head.appendChild(s);
      });
    }
    window.emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    await window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      to_email:       'rahal.essalhi@balconidolciaria.com',
      from_name:      name,
      from_email:     email,          // mittente apparente = email del commerciale
      reply_to:       email,          // rispondi a = email del commerciale
      subject:        `Richiesta campionatura N°${requestNumber} — ${name} — ${reference}`,
      request_number: String(requestNumber),
      reference,
      destination:    destination || '—',
      address:        address || '—',
      delivery_date:  delivDate || '—',
      notes:          notes || '—',
      product_list:   productList,
      date:           new Date().toLocaleDateString('it-IT'),
      message:        emailBody,
    });
  } catch(err) {
    warnings.push("Email: " + (err?.text || err?.message || String(err)));
  } finally {
    samplingSubmissionInFlight = false;
    if (btn) { btn.disabled = false; btn.textContent = origText; }
    render();
  }
  await showAlert("Richiesta N°" + requestNumber + " registrata." + (warnings.length ? "\n" + warnings.join("\n") + "\nNon inviare nuovamente la richiesta." : "\nNotifica inviata e ricevuta PDF scaricata."));
}

async function clearCommCart() {
  if (!await showConfirm('Svuotare il carrello e azzerare tutti i campi?')) return;
  shipmentCart = [];
  // Reset form fields
  ['commName','commEmail','commReference','commDestination','commAddress','commDeliveryDate','commNotes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.disabled = false; }
  });
  const asap = document.getElementById('commAsSoonAsPossible');
  if (asap) asap.checked = false;
  const noAddr = document.getElementById('commNoAddress');
  if (noAddr) noAddr.checked = false;
  renderCart();
  updateCartUIForRole();
}


// Serialize saves and compare the last loaded database revision before writing.
function persistCatalogue() {
  const operation = catalogueSaveQueue.then(async () => {
    if (!isAdmin() || !supabaseClient || !state || !catalogueRevision)
      throw new Error("Online admin session and loaded catalogue required.");
    const version = catalogueEditVersion;
    const payload = JSON.parse(JSON.stringify(state));
    payload._dirty = false;
    const timestamp = new Date().toISOString();
    const { data, error } = await supabaseClient.from("catalogue")
      .update({ data: payload, updated_at: timestamp })
      .eq("id", CATALOGUE_ROW_ID).eq("updated_at", catalogueRevision)
      .select("updated_at").maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Catalogue changed on another device. Your changes remain unsaved; export a backup before reloading.");
    catalogueRevision = data.updated_at;
    if (version === catalogueEditVersion) setDirty(false);
  });
  catalogueSaveQueue = operation.catch(() => {});
  return operation;
}
function showSaveFailure(error) {
  if (state) state._dirty = true;
  if (els.fileNote) els.fileNote.textContent = "⚠ Unsaved: " + error.message;
}
async function portalSaveCatalogue() {
  try {
    await persistCatalogue();
    await showAlert("Saved online ✅");
  } catch (error) {
    showSaveFailure(error);
    await showAlert("Save failed: " + error.message);
  }
}

/* ------------------------------------------------------------------ */
let state = null;
let loadedFileName = "";
let shipmentCart = [];

let ui = {
  selectedCategoryId: "__all__",
  search: "",
  catSearch: "",
  editingCategoryId: null,
  editingProductId: null,
  stockProductId: null,
  lotSort: "none", // "none" | "asc" | "desc"
};

const fs = { folderHandle: null, jsonFileName: "catalogue.json" };

let autosaveTimer = null;
let autosaveInFlight = false;
let autosaveQueued = false;

function requestAutosave() {
  if (!fs.folderHandle || !state) return;
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => doAutosave(), 600);
}

async function doAutosave() {
  if (!fs.folderHandle || !state) return;
  if (autosaveInFlight) { autosaveQueued = true; return; }
  autosaveInFlight = true; autosaveQueued = false;
  try {
    await saveJsonToFolder();
    setDirty(false);
    if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (saved)";
  } catch (e) {
    if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (save failed)";
  } finally {
    autosaveInFlight = false;
    if (autosaveQueued) { autosaveQueued = false; doAutosave(); }
  }
}

/* ===================== WIRE ===================== */
function wire() {
  const btnLogin = document.getElementById("btnLogin");
  const btnLogout = document.getElementById("btnLogout");
  const authUser = document.getElementById("authUser");
  const authPass = document.getElementById("authPass");

  if (btnLogin) {
    btnLogin.addEventListener("click", async () => {
      const username = (authUser?.value || "omaggi").trim();
      const password = authPass?.value || "";
      if (!password) { await showAlert("Inserisci la password"); return; }
      await portalLogin(username, password);
      if (authPass) authPass.value = "";
      refreshAuthUI(); if (state) render();
    });
  }
  if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
      if (state?._dirty && isAdmin()) { await showAlert("Salva le modifiche prima di uscire."); return; }
      try { if (supabaseClient?.auth) { const {error}=await supabaseClient.auth.signOut(); if(error)throw error; } } catch(e) { await showAlert("Logout non riuscito: "+e.message); return; }
      clearPortalSession(); refreshAuthUI(); if (state) render();
    });
  }
  if (authPass) {
    authPass.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") { e.preventDefault(); btnLogin?.click(); }
    });
  }

  if (els.btnOpenFolder) els.btnOpenFolder.addEventListener("click", openCatalogueFolder);

  els.stockUnknownExpiry.addEventListener("change", () => {
    if (els.stockUnknownExpiry.checked) {
      els.stockExpiry.value = ""; els.stockExpiry.disabled = true;
    } else { els.stockExpiry.disabled = false; }
  });

  els.btnLoad.addEventListener("click", () => els.filePicker.click());
  els.filePicker.addEventListener("change", loadJsonFromPicker);

  els.btnCatCancel.addEventListener("click", () => { ui.editingCategoryId = null; els.catDlg.close(); });
  els.btnProdCancel.addEventListener("click", () => { ui.editingProductId = null; els.prodDlg.close(); });

  els.btnSave.addEventListener("click", async () => {
    if (supabaseClient) { await portalSaveCatalogue(); return; }
    if (!state) return;
    if (fs.folderHandle) {
      await saveJsonToFolder(); setDirty(false);
      if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (saved)";
      await showAlert("Saved to data/catalogue.json");
    } else { downloadJSON(state, "catalogue.json"); }
  });

  els.search.addEventListener("input", () => { ui.search = els.search.value.trim(); render(); });

  const lotSortSelect = document.getElementById("lotSortSelect");
  if (lotSortSelect) lotSortSelect.addEventListener("change", () => { ui.lotSort = lotSortSelect.value; render(); });

  els.btnAddCategory.addEventListener("click", () => openCategoryDlg(null));
  els.btnAddProduct.addEventListener("click", () => openProductDlg(null));
  els.btnResetAllStock?.addEventListener("click", resetAllStock);

  els.catSearch.addEventListener("input", () => {
    ui.catSearch = els.catSearch.value.toLowerCase();
    renderCategories();
  });

  els.catForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = (els.catName.value || "").trim();
    if (!name) return;
    if (ui.editingCategoryId) {
      const c = state.categories.find(x => x.id === ui.editingCategoryId);
      if (!c) return;
      c.name = name;
    } else {
      state.categories.push({ id: uid("cat"), name });
    }
    ui.editingCategoryId = null; els.catDlg.close(); setDirty(true); render();
  });

  els.prodForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = (els.prodName.value || "").trim();
    if (!name) return;
    const ctSize = parseInt($("#prodCtSize").value) || null;
    const customsCode = (els.prodCustomsCode?.value || "").trim();
    const unitWeightKg = Number(els.prodUnitWeightKg?.value || 0) || null;
    const position = (els.prodPosition?.value || "").trim();
    const selectedCategoryIds = Array
      .from(els.prodCategoriesBox.querySelectorAll('input[type="checkbox"]:checked'))
      .map(cb => cb.value);
    const wordings = splitLines(els.prodWordings.value);
    const codes = splitLines(els.prodCodes.value);
    const notes = (els.prodNotes.value || "").trim();
    const imageFileName = (els.prodImageFileName.value || "").trim();
    const discontinued = !!(document.getElementById('prodDiscontinued')?.checked);
    if (ui.editingProductId) {
      const p = state.products.find(x => x.id === ui.editingProductId);
      if (!p) return;
      p.name = name; p.ctSize = ctSize; p.customsCode = customsCode; p.unitWeightKg = unitWeightKg; p.position = position;
      p.categoryIds = selectedCategoryIds; delete p.categoryId;
      p.wordings = wordings; p.codes = codes; p.notes = notes; p.imageFileName = imageFileName;
      p.discontinued = discontinued;
      p.lots = normalizeLots(p.lots);
    } else {
      state.products.push({
        id: uid("prod"), name, ctSize, customsCode, unitWeightKg, position,
        categoryIds: selectedCategoryIds, wordings, codes, notes, imageFileName, lots: [], discontinued,
      });
    }
    ui.editingProductId = null; els.prodDlg.close(); setDirty(true); render();
  });

  els.btnProdDuplicate.addEventListener("click", () => duplicateProductFromDialog());

  els.btnStockAdd.addEventListener("click", () => adjustStock(+1));
  els.btnStockWithdraw.addEventListener("click", () => adjustStock(-1));
  els.btnStockOrder.addEventListener("click", () => createOrder());
  attachDMYMask(els.stockExpiry);

  if (els.cartShipDate) { els.cartShipDate.value = formatDateDMY(todayISO()); attachDMYMask(els.cartShipDate); }
  els.btnClearCart?.addEventListener("click", clearShipmentCart);
  els.btnCreateShipment?.addEventListener("click", createShipmentFromCart);
  els.btnCartPdf?.addEventListener("click", () => exportShipmentDraftPDF(buildShipmentDraftFromCart(false)));
  els.btnCartExcel?.addEventListener("click", () => exportShipmentDraftExcel(buildShipmentDraftFromCart(false)));
  els.btnCartDhl?.addEventListener("click", () => exportDHLList(buildShipmentDraftFromCart(false)));

  els.btnPickImage.addEventListener("click", () => els.imgFilePicker.click());
  els.btnClearImage.addEventListener("click", () => {
    els.prodImageFileName.value = ""; els.imgHint.textContent = "Image cleared.";
    renderProductPreview(null); setDirty(true);
  });
  els.imgFilePicker.addEventListener("change", async () => {
    const file = els.imgFilePicker.files && els.imgFilePicker.files[0];
    els.imgFilePicker.value = "";
    if (!file) return;
    els.imgHint.textContent = "⏳ Caricamento immagine...";
    els.btnPickImage.disabled = true;
    try {
      const { fileName, publicUrl } = await uploadImageToSupabase(file);
      els.prodImageFileName.value = publicUrl; // salva l'URL pubblico Supabase
      els.imgHint.textContent = `✅ Caricata: ${fileName}`;
      renderProductPreview({ imageFileName: publicUrl });
      setDirty(true);
    } catch (e) {
      els.imgHint.textContent = `❌ Errore upload: ${e?.message || e}`;
    } finally {
      els.btnPickImage.disabled = false;
    }
  });

  if (els.btnShipments) els.btnShipments.addEventListener("click", openShipmentHistoryDlg);
  const btnCommRequests = document.getElementById("btnCommRequests");
  if (btnCommRequests) btnCommRequests.addEventListener("click", openCommRequestsDlg);
  const btnCommReqClose = document.getElementById("btnCommReqClose");
  if (btnCommReqClose) btnCommReqClose.addEventListener("click", () => document.getElementById("commRequestsDlg")?.close());
  const commReqSearch = document.getElementById("commReqSearch");
  if (commReqSearch) commReqSearch.addEventListener("input", renderCommRequests);
  if (els.btnExportExcel) els.btnExportExcel.addEventListener("click", exportCatalogueExcel);
  if (els.btnShipExport) els.btnShipExport.addEventListener("click", exportCatalogueExcel);
  if (els.btnShipCancel) els.btnShipCancel.addEventListener("click", () => els.shipDlg.close());
  if (els.btnShipHistClose) els.btnShipHistClose.addEventListener("click", () => els.shipHistDlg.close());
  if (els.shipHistSearch) els.shipHistSearch.addEventListener("input", renderShipmentHistory);
  if (els.shipForm) els.shipForm.addEventListener("submit", onShipSubmit);
  if (els.shipDate) attachDMYMask(els.shipDate);

  // Import Excel
  const btnImportExcel = document.getElementById("btnImportExcel");
  const importExcelPicker = document.getElementById("importExcelPicker");
  if (btnImportExcel && importExcelPicker) {
    btnImportExcel.addEventListener("click", () => importExcelPicker.click());
    importExcelPicker.addEventListener("change", () => {
      const file = importExcelPicker.files?.[0];
      importExcelPicker.value = "";
      if (!file) return;
      importCatalogueFromExcel(file);
    });
  }

  setEnabled(false);
  if (els.fileNote) els.fileNote.textContent = "Loading…";
}

/* Folder mode */
async function openCatalogueFolder() {
  if (!window.showDirectoryPicker) { await showAlert("Folder mode not supported. Use Chrome/Edge."); return; }
  try {
    const dir = await window.showDirectoryPicker({ id: "catalogueFolder", mode: "readwrite", startIn: "documents" });
    fs.folderHandle = dir;
    if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (loading…)";
    await loadJsonFromFolder();
    if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (ready)";
  } catch {}
}

async function loadJsonFromFolder() {
  if (!fs.folderHandle) return;
  const dataDir = await fs.folderHandle.getDirectoryHandle("data", { create: false });
  const fileHandle = await dataDir.getFileHandle(fs.jsonFileName, { create: false });
  const file = await fileHandle.getFile();
  const obj = JSON.parse(await file.text());
  validateAndNormalize(obj);
  state = obj; loadedFileName = "data/catalogue.json (folder mode)";
  ui.selectedCategoryId = "__all__"; ui.search = ""; els.search.value = "";
  setEnabled(true); setDirty(false); render();
  if (els.fileNote) els.fileNote.textContent = "📁 Folder: data/catalogue.json";
}

async function saveJsonToFolder() {
  if (!fs.folderHandle || !state) return;
  const dataDir = await fs.folderHandle.getDirectoryHandle("data", { create: true });
  const fileHandle = await dataDir.getFileHandle(fs.jsonFileName, { create: true });
  const writable = await fileHandle.createWritable();
  const clean = JSON.parse(JSON.stringify(state)); delete clean._dirty;
  await writable.write(JSON.stringify(clean, null, 2)); await writable.close();
}

async function loadJsonFromPicker() {
  const file = els.filePicker.files?.[0];
  if (!file) return;
  try {
    const obj = JSON.parse(await file.text());
    validateAndNormalize(obj);
    state = obj; loadedFileName = file.name;
    ui.selectedCategoryId = "__all__"; ui.search = ""; els.search.value = "";
    setEnabled(true); setDirty(false); render();
  } catch (e) { await showAlert("Failed to load JSON: " + (e?.message || "Unknown error")); }
  finally { els.filePicker.value = ""; }
}

/* State + UI */
function setEnabled(on) {
  els.btnSave.disabled = !on;
  els.search.disabled = !on;
  els.btnAddCategory.disabled = !on;
  els.btnAddProduct.disabled = !on;
  if (els.btnShipments) els.btnShipments.disabled = !on;
  if (els.btnExportExcel) els.btnExportExcel.disabled = !on;
}

let supabaseAutosaveTimer = null;

function requestSupabaseAutosave() {
  if (!supabaseClient || !isAdmin() || !state) return;
  if (supabaseAutosaveTimer) clearTimeout(supabaseAutosaveTimer);
  supabaseAutosaveTimer = setTimeout(async () => {
    try { await persistCatalogue(); }
    catch (error) { showSaveFailure(error); }
  }, 800);
}

function setDirty(isDirty) {
  if (!state) return;
  state._dirty = !!isDirty;
  if (isDirty) catalogueEditVersion++;
  if (els.fileNote) {
    els.fileNote.textContent =
      (loadedFileName ? `📂 ${loadedFileName}` : "Loaded.")
      + (isDirty ? " • ⚠ Saving…" : " • ✓ Saved");
  }
  if (isDirty && fs.folderHandle) {
    if (els.folderStatus) els.folderStatus.textContent = "Folder mode: ON (saving…)";
    requestAutosave();
  }
  if (isDirty && supabaseClient) {
    requestSupabaseAutosave();
  }
}



function validateAndNormalize(obj) {
  if (!obj || typeof obj !== "object") throw new Error("Invalid JSON format");
  obj.version = 1;
  obj.categories = Array.isArray(obj.categories) ? obj.categories : [];
  obj.products = Array.isArray(obj.products) ? obj.products : [];
  obj.shipments = Array.isArray(obj.shipments) ? obj.shipments : [];
  obj.commercialeRequests = Array.isArray(obj.commercialeRequests) ? obj.commercialeRequests : [];
  for (const c of obj.categories) { if (!c.id) c.id = uid("cat"); if (!c.name) c.name = "Unnamed"; }
  obj.shipments = normalizeShipmentRecords(obj.shipments);
  for (const p of obj.products) {
    if (!p.id) p.id = uid("prod");
    if (!p.name) p.name = "Unnamed product";
    if (Array.isArray(p.categoryIds)) p.categoryIds = p.categoryIds.filter(Boolean);
    else if (typeof p.categoryId === "string" && p.categoryId.trim()) p.categoryIds = [p.categoryId.trim()];
    else p.categoryIds = [];
    delete p.categoryId;
    p.wordings = Array.isArray(p.wordings) ? p.wordings : [];
    p.codes = Array.isArray(p.codes) ? p.codes : [];
    p.notes = p.notes || "";
    p.customsCode = p.customsCode || inferCustomsCodeForProduct(p, obj.categories);
    p.unitWeightKg = Number(p.unitWeightKg || 0) || "";
    p.position = p.position || "";
    p.imageFileName = p.imageFileName || "";
    p.ctSize = (p.ctSize !== undefined && p.ctSize !== null && p.ctSize > 0) ? Number(p.ctSize) : null;
    p.lots = normalizeLots(Array.isArray(p.lots) ? p.lots : []);
  }
}

function makeOperationsDialog(title) {
  const d = document.createElement('dialog'); d.className = 'dlg operations-dialog';
  const body = document.createElement('div'); body.className = 'dlgBody wide';
  const h = document.createElement('div'); h.className = 'dlgTitle'; h.textContent = title;
  const close = document.createElement('button'); close.type='button'; close.className='btn ghost'; close.textContent='Chiudi';
  close.onclick=()=>d.close(); body.append(h); d.append(body); document.body.append(d);
  d.addEventListener('close',()=>d.remove(),{once:true});
  return {d,body,close};
}
function operationField(parent,label,value='',required=false) {
  const wrap=document.createElement('label'); wrap.className='row';
  const caption=document.createElement('span'); caption.textContent=label;
  const input=document.createElement('input'); input.value=value; input.required=required; input.maxLength=1000;
  wrap.append(caption,input); parent.append(wrap); return input;
}
function operationButton(label,action) {
  const button=document.createElement('button'); button.type='button'; button.className='btn ghost';
  button.textContent=label; button.addEventListener('click',action); return button;
}
async function openAddressBook() {
  if (!isAdmin() && !isCommerciale()) return;
  const {data,error}=await supabaseClient.from('sampling_addresses').select('*').order('label');
  if(error){await showAlert(error.message);return;}
  const {d,body,close}=makeOperationsDialog('Rubrica clienti e destinatari');
  const search=operationField(body,'Cerca cliente o indirizzo');
  const list=document.createElement('div'); list.className='operations-list'; body.append(list);
  const fields=[['label','Nome indirizzo'],['company','Cliente / azienda'],['contact','Destinatario'],['address','Via e numero civico'],['city','Città'],['postal_code','CAP'],['country','Paese'],['phone','Telefono']];
  const form=document.createElement('form'); form.className='operations-form'; body.append(form);
  let editing=null; const inputs={};
  for(const [key,label] of fields) inputs[key]=operationField(form,label,'',['label','company','address'].includes(key));
  const save=document.createElement('button');save.type='submit';save.className='btn primary';save.textContent='Salva indirizzo';form.append(save);
  const reset=operationButton('Nuovo indirizzo',()=>{editing=null;form.reset();});body.append(reset,close);
  function paint(){
    list.replaceChildren();const q=search.value.toLowerCase();
    for(const a of data.filter(a=>[a.label,a.company,a.address,a.city,a.country,a.contact].join(' ').toLowerCase().includes(q))){
      const row=document.createElement('div');row.className='operations-list-row';
      const text=document.createElement('div');text.textContent=[a.label,a.company,a.address,a.postal_code,a.city,a.country].filter(Boolean).join(' · ');
      const use=operationButton('Usa',()=>{
        const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||'';};
        if(isCommerciale()){
          const no=document.getElementById('commNoAddress');if(no?.checked){no.checked=false;no.dispatchEvent(new Event('change'));}
          set('commReference',a.company);set('commAddress',[a.address,a.postal_code,a.city,a.country,a.contact,a.phone].filter(Boolean).join(', '));set('commDestination',[a.city,a.country].filter(Boolean).join(', '));
        }else{
          set('cartRecipient',a.contact||a.company);set('cartDestination',[a.city,a.country].filter(Boolean).join(', '));
          set('cartNotes',[a.company,a.address,a.postal_code,a.city,a.country,a.phone].filter(Boolean).join(', '));
        }
        d.close();
      });
      const edit=operationButton('Modifica',()=>{editing=a.id;for(const [key] of fields)inputs[key].value=a[key]||'';});
      row.append(text,use,edit);list.append(row);
    }
    if(!list.children.length)list.textContent='Nessun indirizzo trovato.';
  }
  search.addEventListener('input',paint);paint();
  form.addEventListener('submit',async e=>{
    e.preventDefault();save.disabled=true;
    try{
      const payload=Object.fromEntries(fields.map(([key])=>[key,inputs[key].value.trim()]));
      if(!payload.label||!payload.company||!payload.address)throw new Error('Compila nome, cliente e indirizzo.');
      const query=editing?supabaseClient.from('sampling_addresses').update(payload).eq('id',editing):supabaseClient.from('sampling_addresses').insert(payload);
      const {error}=await query.select('id').single();if(error)throw error;
      d.close();await openAddressBook();
    }catch(error){await showAlert('Salvataggio non riuscito: '+error.message);}finally{save.disabled=false;}
  });
  d.showModal();
}
async function openTrackingEditor(shipmentId) {
  if(!isAdmin())return;
  const {data,error}=await supabaseClient.from('sampling_tracking').select('*').eq('shipment_id',shipmentId).maybeSingle();
  if(error){await showAlert(error.message);return;}
  const {d,body,close}=makeOperationsDialog('Tracking spedizione');
  const form=document.createElement('form');form.className='operations-form';body.append(form);
  const choose=(label,values,current)=>{
    const wrap=document.createElement('label');wrap.className='row';const span=document.createElement('span');span.textContent=label;
    const select=document.createElement('select');for(const [v,t] of values){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}select.value=current||values[0][0];wrap.append(span,select);form.append(wrap);return select;
  };
  const carrier=choose('Corriere',[['DHL','DHL'],['UPS','UPS'],['FedEx','FedEx'],['Other','Altro']],data?.carrier);
  const number=operationField(form,'Numero tracking',data?.tracking_number||'',true);number.maxLength=100;
  const status=choose('Stato (aggiornamento manuale)',[['registered','Registrata'],['shipped','Spedita'],['delivered','Consegnata'],['exception','Problema di consegna']],data?.status);
  const save=document.createElement('button');save.type='submit';save.className='btn primary';save.textContent='Salva tracking';form.append(save);
  const links={DHL:'https://www.dhl.com/global-en/home/tracking.html?tracking-id=',UPS:'https://www.ups.com/track?tracknum=',FedEx:'https://www.fedex.com/fedextrack/?trknbr='};
  body.append(operationButton('Apri sito corriere',()=>{if(number.value.trim()&&links[carrier.value])window.open(links[carrier.value]+encodeURIComponent(number.value.trim()),'_blank','noopener,noreferrer');else showAlert('Inserisci un tracking e seleziona un corriere supportato.');}),close);
  form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
    if(!number.value.trim())throw new Error('Numero tracking obbligatorio.');
    const {error}=await supabaseClient.from('sampling_tracking').upsert({shipment_id:shipmentId,carrier:carrier.value,tracking_number:number.value.trim(),status:status.value,updated_at:new Date().toISOString()});
    if(error)throw error;d.close();await showAlert('Tracking salvato.');
  }catch(error){await showAlert(error.message);}finally{save.disabled=false;}};
  d.showModal();
}
function exportOperationsReport(){
  if(!isAdmin()||!state||!window.XLSX)return;
  const wb=XLSX.utils.book_new();
  const products=(state.products||[]).map(p=>({Prodotto:p.name,Codici:(p.codes||[]).join(', '),Disponibili:normalizeLots(p.lots).filter(l=>!l.ordered&&(l.expiry==='__unknown__'||l.expiry>=todayISO())).reduce((n,l)=>n+l.qty,0),Ordinati:normalizeLots(p.lots).filter(l=>l.ordered).reduce((n,l)=>n+l.qty,0),Posizione:p.position||'',Discontinued:!!p.discontinued}));
  const lots=(state.products||[]).flatMap(p=>normalizeLots(p.lots).map(l=>({Prodotto:p.name,Scadenza:l.expiry,Quantita:l.qty,Ordinato:l.ordered,Stato:l.ordered?'Ordinato':lotStatus(l.expiry)})));
  const shipments=normalizeShipmentRecords(state.shipments).flatMap(s=>s.items.map(i=>({Data:s.date,Campionatura:s.campionatura,Destinazione:s.destination,Destinatario:s.recipient,Prodotto:i.productName,Unita:i.unitsQty,Lotto:i.lotExpiry})));
  for(const [name,rows] of [['Prodotti',products],['Lotti',lots],['Spedizioni',shipments]])XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),name);
  XLSX.writeFile(wb,'Campionature_report_'+todayISO()+'.xlsx');
}

function renderOperationalDashboard() {
  let panel = document.getElementById('operationalDashboard');
  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'operationalDashboard';
    panel.className = 'operational-dashboard';
    document.querySelector('.layout')?.before(panel);
  }
  panel.hidden = !isAdmin() || !state;
  if (panel.hidden) return;
  const products = (state.products || []).filter(p => !p.discontinued);
  const usable = p => normalizeLots(p.lots).filter(l => !l.ordered && l.qty > 0 && (l.expiry === '__unknown__' || l.expiry >= todayISO())).reduce((sum,l) => sum+l.qty,0);
  const expiring = products.filter(p => normalizeLots(p.lots).some(l => !l.ordered && l.qty > 0 && l.expiry !== '__unknown__' && ['expired','expiring'].includes(lotStatus(l.expiry)))).length;
  const metrics = [
    ['Prodotti attivi',products.length,'__all__'],
    ['Con disponibilità',products.filter(p=>usable(p)>0).length,'__in__'],
    ['Senza stock utilizzabile',products.filter(p=>usable(p)===0).length,'__out__'],
    ['In scadenza / scaduti',expiring,'__exp__'],
    ['Spedizioni',(state.shipments || []).length,'shipments']
  ];
  panel.replaceChildren();
  const heading = document.createElement('div');
  heading.className = 'dashboard-heading';
  heading.textContent = 'Dashboard operativa';
  panel.append(heading);
  const grid = document.createElement('div');
  grid.className = 'dashboard-metrics';
  panel.append(grid);
  for (const [label,value,filter] of metrics) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'dashboard-metric';
    const title = document.createElement('span'); title.textContent = label;
    const number = document.createElement('strong'); number.textContent = String(value);
    button.append(title,number);
    button.addEventListener('click',()=> { if(filter==='shipments') openShipmentHistoryDlg(); else { ui.selectedCategoryId=filter; render(); } });
    grid.append(button);
  }
  const requests = document.createElement('button');
  requests.type='button'; requests.className='dashboard-metric';
  const label = document.createElement('span'); label.textContent='Richieste commerciali';
  const value = document.createElement('strong'); value.textContent='Apri';
  requests.append(label,value); requests.addEventListener('click',openCommRequestsDlg); grid.append(requests);
  grid.append(operationButton('Rubrica clienti',openAddressBook),operationButton('Report Excel',exportOperationsReport));
}

function render() {
  renderOperationalDashboard();
  renderCategories();
  renderFilterLine();
  renderProducts();
  renderShipmentCart();
  updateCartUIForRole();
}

function renderCategories() {
  els.categoryList.innerHTML = "";
  const specials = [
    { id: "__all__", name: "All products", icon: "🏪" },
    { id: "__in__", name: "✅ In stock (Usable)", icon: "" },
    { id: "__low__", name: "⚠️ Low stock (<10)", icon: "" },
    { id: "__out__", name: "❌ Out of stock (0)", icon: "" },
    { id: "__exp__", name: "⏳ Expiring / Expired", icon: "" },
    { id: "__disc__", name: "🚫 Discontinued", icon: "" }
  ];
  for (const s of specials) els.categoryList.appendChild(catRow(s, true));

  const cats = (state.categories || [])
    .slice().sort((a, b) => a.name.localeCompare(b.name))
    .filter(c => c.name.toLowerCase().includes(ui.catSearch));

  if (cats.length > 0) {
    const hr = document.createElement("div"); hr.className = "catSeparator";
    els.categoryList.appendChild(hr);
  }
  for (const c of cats) els.categoryList.appendChild(catRow(c, false));
  if (ui.catSearch && cats.length === 0) {
    const note = document.createElement("div"); note.className = "smallNote";
    note.style.textAlign = "center"; note.textContent = "No matches";
    els.categoryList.appendChild(note);
  }
}

function catRow(cat, pseudo) {
  const row = document.createElement("div");
  row.className = "cat" + (ui.selectedCategoryId === cat.id ? " active" : "");
  const name = document.createElement("div");
  name.className = "catName"; name.textContent = cat.name;
  const btns = document.createElement("div"); btns.className = "catBtns";
  if (!pseudo) {
    const edit = document.createElement("button");
    edit.className = "btn small ghost"; edit.textContent = "Edit";
    edit.addEventListener("click", (e) => { e.stopPropagation(); openCategoryDlg(cat.id); });
    const del = document.createElement("button");
    del.className = "btn small ghost danger"; del.textContent = "Del";
    del.addEventListener("click", (e) => { e.stopPropagation(); deleteCategory(cat.id); });
    btns.append(edit, del);
  }
  row.append(name, btns);
  row.addEventListener("click", () => { ui.selectedCategoryId = cat.id; render(); });
  return row;
}

function renderFilterLine() {
  let label = "";
  if (ui.selectedCategoryId === "__all__") label = "All products";
  else if (ui.selectedCategoryId === "__in__") label = "In stock (Usable)";
  else if (ui.selectedCategoryId === "__low__") label = "Low stock (1–10)";
  else if (ui.selectedCategoryId === "__out__") label = "Out of stock";
  else if (ui.selectedCategoryId === "__exp__") label = "Expiring / Expired";
  else if (ui.selectedCategoryId === "__disc__") label = "Discontinued";
  else label = state.categories.find(c => c.id === ui.selectedCategoryId)?.name || "Uncategorized";

  if (els.filterLine) els.filterLine.innerHTML = `Filter: <strong>${label}</strong>${ui.search ? ` &nbsp;·&nbsp; Search: "<em>${ui.search}</em>"` : ""}`;
}

function renderProducts() {
  const list = filteredProducts();
  els.productGrid.innerHTML = "";
  els.empty.hidden = list.length !== 0;

  const countEl = document.getElementById("resultsCount");
  if (countEl) countEl.textContent = `${list.length} product${list.length !== 1 ? "s" : ""}`;

  for (const p of list) els.productGrid.appendChild(productCard(p));
}

function filteredProducts() {
  const q = ui.search.toLowerCase();
  let list = state.products
    .filter(p => {
      if (ui.selectedCategoryId === "__all__") return true;
      const t = totalStock(p);
      if (ui.selectedCategoryId === "__in__") {
        if (totalStock(p) <= 0) return false;
        return normalizeLots(p.lots).filter(l => {
          if (l.qty <= 0) return false;
          const s = lotStatus(l.expiry);
          return s !== "expired" && s !== "expiring";
        }).length > 0;
      }
      if (ui.selectedCategoryId === "__low__") return t > 0 && t < 10;
      if (ui.selectedCategoryId === "__out__") return t === 0;
      if (ui.selectedCategoryId === "__exp__") {
        return normalizeLots(p.lots).filter(l => l.qty > 0).some(l => {
          const s = lotStatus(l.expiry);
          return s === "expiring" || s === "expired" || s === "risky";
        });
      }
      if (ui.selectedCategoryId === "__disc__") return !!p.discontinued;
      if (state.categories.some(c => c.id === ui.selectedCategoryId)) {
        return (p.categoryIds || []).includes(ui.selectedCategoryId);
      }
      return true;
    })
    .filter(p => {
      if (!q) return true;
      const hay = [p.name, ...(p.wordings || []), ...(p.codes || [])].join(" ").toLowerCase();
      return hay.includes(q);
    });

  if (ui.lotSort === "none") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // Compute earliest real (non-ordered) lot expiry for each product
    const nearestExpiry = (p) => {
      const realLots = normalizeLots(p.lots).filter(l => !l.ordered && l.qty > 0 && l.expiry && l.expiry !== "__unknown__");
      if (!realLots.length) return ui.lotSort === "asc" ? "9999-12-31" : "0000-01-01";
      const sorted = realLots.map(l => l.expiry).sort();
      return ui.lotSort === "asc" ? sorted[0] : sorted[sorted.length - 1];
    };
    list.sort((a, b) => {
      const ea = nearestExpiry(a), eb = nearestExpiry(b);
      if (ea === eb) return a.name.localeCompare(b.name);
      return ui.lotSort === "asc" ? ea.localeCompare(eb) : eb.localeCompare(ea);
    });
  }
  return list;
}

/* MUST stay sync — returns DOM node */ function productCard(p) {
  const node = els.cardTpl.content.cloneNode(true);
  const cardEl = node.querySelector(".card");

  const img = node.querySelector(".thumbImg");
  const empty = node.querySelector(".thumbEmpty");
  const imgPath = p.imageFileName
    ? (p.imageFileName.startsWith("http") ? p.imageFileName : `media/${p.imageFileName}`)
    : "";
  if (imgPath) {
    img.src = imgPath; img.alt = p.name; img.style.display = "block"; empty.style.display = "none";
    img.onerror = () => { img.style.display = "none"; empty.style.display = "flex"; empty.textContent = "Image missing"; };
  } else {
    img.style.display = "none"; empty.style.display = "flex"; empty.textContent = "";
  }

  node.querySelector(".pName").textContent = p.name;
  if (p.discontinued) {
    const discBadge = document.createElement('span');
    discBadge.className = 'disc-badge';
    discBadge.textContent = '🚫 Discontinued';
    node.querySelector(".pName").appendChild(discBadge);
    cardEl.classList.add('cardDiscontinued');
  }
  const names = (p.categoryIds || []).map(id => state.categories.find(c => c.id === id)?.name).filter(Boolean);
  const pCatEl = node.querySelector(".pCat");
  pCatEl.textContent = names.length ? names.join(", ") : "Uncategorized";
  if (p.position) {
    const pos = document.createElement("div");
    pos.className = "pPosition";
    pos.textContent = `📍 Posizione: ${p.position}`;
    pCatEl.insertAdjacentElement("afterend", pos);
  }

  const total = totalStock(p);
  const stockTotalEl = node.querySelector(".stockTotal");
  let dotsContainer = null;
  if (stockTotalEl) {
    stockTotalEl.textContent = total > 0 ? `In stock: ${total}` : "Out of stock";
    stockTotalEl.className = "stockTotal" + (total === 0 ? " stock-zero" : total < 10 ? " stock-low" : "");
    dotsContainer = document.createElement("div"); dotsContainer.className = "statusDots";
    stockTotalEl.style.display = "flex"; stockTotalEl.style.alignItems = "center";
    stockTotalEl.appendChild(dotsContainer);
  }

  const ctContainer = node.querySelector("#ctPillContainer");
  if (ctContainer) {
    ctContainer.innerHTML = "";
    if (total > 0 && p.ctSize && p.ctSize > 0) {
      const cts = calculateCTs(p);
      if (cts.full > 0) ctContainer.appendChild(createCtPill(cts.full, "full"));
      if (cts.partial > 0) ctContainer.appendChild(createCtPill(cts.partial, "partial"));
    }
  }

  // Card coloring
  cardEl.classList.remove("cardLow","cardExpiring","cardExpired","cardRisky","cardOut","cardOrdered","cardAllExpired");
  const realLots = (p.lots || []).filter(l => !l.ordered && l.qty > 0);
  const orderedLotsOnly = (p.lots || []).filter(l => l.ordered && l.qty > 0);
  const statusesReal = realLots.map(l => lotStatus(l.expiry));
  const totalReal = realLots.reduce((s, l) => s + l.qty, 0);
  const totalOrdered = orderedLotsOnly.reduce((s, l) => s + l.qty, 0);
  const hasOrdered = totalOrdered > 0;

  // Check if ALL real lots with stock are expired (bordo rosso)
  const allExpired = totalReal > 0 && statusesReal.length > 0 && statusesReal.every(s => s === "expired");
  if (allExpired) cardEl.classList.add("cardAllExpired");

  if (hasOrdered && totalReal === 0) cardEl.classList.add("cardOrdered");
  else if (totalReal > 0) {
    const hasExpired = statusesReal.includes("expired"), hasExpiring = statusesReal.includes("expiring"),
          hasRisky = statusesReal.includes("risky"), hasOk = statusesReal.includes("ok");
    if (hasOk) { if (totalReal < 10) cardEl.classList.add("cardLow"); }
    else {
      if (hasExpired) cardEl.classList.add("cardExpired");
      else if (hasExpiring) cardEl.classList.add("cardExpiring");
      else if (hasRisky) cardEl.classList.add("cardRisky");
      else if (totalReal < 10) cardEl.classList.add("cardLow");
    }
  } else cardEl.classList.add("cardOut");

  // Status dots
  if (dotsContainer) {
    dotsContainer.innerHTML = "";
    const isOut = cardEl.classList.contains("cardOut");
    const isExpired = cardEl.classList.contains("cardExpired");
    const isExpiring = cardEl.classList.contains("cardExpiring");
    const isOrderedOnly = cardEl.classList.contains("cardOrdered");
    const isRiskyCard = cardEl.classList.contains("cardRisky");
    const hasExpiredReal = statusesReal.includes("expired"), hasExpiringReal = statusesReal.includes("expiring"),
          hasRiskyReal = statusesReal.includes("risky");

    if (!isOut && !isExpired && !isExpiring && !isOrderedOnly) {
      if (isRiskyCard) { if (hasExpiringReal) addDot(dotsContainer, "expiring", "Has expiring lots"); }
      else {
        if (hasExpiredReal) addDot(dotsContainer, "expired", "Has expired lots");
        if (hasExpiringReal) addDot(dotsContainer, "expiring", "Has expiring lots");
        if (hasRiskyReal) addDot(dotsContainer, "risky", "Has risky lots");
      }
      if (totalReal > 0 && hasOrdered) addDot(dotsContainer, "ordered", "Ordered stock pending");
    }
  }

  node.querySelector('[data-act="info"]').addEventListener("click", () => openInfoDlg(p.id));
  node.querySelector('[data-act="stock"]').addEventListener("click", () => openStockDlg(p.id));
  node.querySelector('[data-act="ship"]').addEventListener("click", () => addProductToShipmentCart(p.id));
  node.querySelector('[data-act="edit"]').addEventListener("click", () => openProductDlg(p.id));

  if (isCommerciale()) {
    // Commerciale can only add to cart (info button visible)
    node.querySelector('[data-act="stock"]').style.display = "none";
    node.querySelector('[data-act="edit"]').style.display = "none";
    node.querySelector('[data-act="del"]').style.display = "none";
    // If out of stock, change cart button to "Backorder"
    const cartBtn = node.querySelector('[data-act="ship"]');
    if (cartBtn && totalStock(p) === 0) {
      cartBtn.textContent = "⏳ Backorder";
      cartBtn.classList.add("btn-backorder");
    }
  } else if (!isAdmin()) {
    // Viewer: hide buttons and stock info entirely
    node.querySelector('[data-act="edit"]').style.display = "none";
    node.querySelector('[data-act="del"]').style.display = "none";
    node.querySelector('[data-act="stock"]').style.display = "none";
    node.querySelector('[data-act="ship"]').style.display = "none";
    node.querySelector('[data-act="info"]').style.display = "none";
    // Hide stock line
    const stockLine = node.querySelector('.stockLine');
    if (stockLine) stockLine.style.display = "none";
  }
  node.querySelector('[data-act="del"]').addEventListener("click", async () => {
    if (!await showConfirm(`Delete "${p.name}"?`)) return;
    state.products = state.products.filter(x => x.id !== p.id);
    setDirty(true); render();
  });

  return node;
}

function addDot(container, cls, title) {
  const d = document.createElement("span");
  d.className = `dot ${cls}`; d.title = title;
  container.appendChild(d);
}

/* Dialogs */
function openCategoryDlg(id) {
  ui.editingCategoryId = id;
  if (id) {
    const c = state.categories.find(x => x.id === id);
    if (!c) return;
    els.catTitle.textContent = "Edit category"; els.catName.value = c.name;
  } else { els.catTitle.textContent = "Add category"; els.catName.value = ""; }
  els.catDlg.showModal(); setTimeout(() => els.catName.focus(), 50);
}

async function deleteCategory(id) {
  const c = state.categories.find(x => x.id === id);
  if (!c) return;
  const used = state.products.some(p => (p.categoryIds || []).includes(id));
  const msg = used ? `Delete category "${c.name}"? Products in it will become Uncategorized.` : `Delete category "${c.name}"?`;
  if (!await showConfirm(msg)) return;
  state.categories = state.categories.filter(x => x.id !== id);
  for (const p of state.products) p.categoryIds = (p.categoryIds || []).filter(cid => cid !== id);
  if (ui.selectedCategoryId === id) ui.selectedCategoryId = "__all__";
  setDirty(true); render();
}

function openProductDlg(id) {
  ui.editingProductId = id;
  els.prodCategoriesBox.innerHTML = "";
  const cats = state.categories.slice().sort((a,b) => a.name.localeCompare(b.name));
  for (const c of cats) {
    const label = document.createElement("label"); label.className = "checkItem";
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.value = c.id; cb.style.width = "auto";
    const text = document.createElement("span"); text.textContent = c.name;
    label.append(cb, text); els.prodCategoriesBox.appendChild(label);
  }
  if (id) {
    const p = state.products.find(x => x.id === id);
    if (!p) return;
    els.prodTitle.textContent = "✏ Edit product";
    els.prodName.value = p.name;
    $("#prodCtSize").value = p.ctSize || "";
    if (els.prodCustomsCode) els.prodCustomsCode.value = p.customsCode || "";
    if (els.prodUnitWeightKg) els.prodUnitWeightKg.value = p.unitWeightKg || "";
    if (els.prodPosition) els.prodPosition.value = p.position || "";
    const selectedIds = Array.isArray(p.categoryIds) ? p.categoryIds : (p.categoryId ? [p.categoryId] : []);
    for (const cb of els.prodCategoriesBox.querySelectorAll('input[type="checkbox"]')) cb.checked = selectedIds.includes(cb.value);
    els.prodWordings.value = (p.wordings || []).join("\n"); els.prodCodes.value = (p.codes || []).join("\n");
    els.prodNotes.value = p.notes || ""; els.prodImageFileName.value = p.imageFileName || "";
    const prodDisc = document.getElementById('prodDiscontinued');
    if (prodDisc) prodDisc.checked = !!p.discontinued;
    renderProductPreview(p);
  } else {
    els.prodTitle.textContent = "+ Add product";
    els.prodName.value = ""; $("#prodCtSize").value = "";
    if (els.prodCustomsCode) els.prodCustomsCode.value = "";
    if (els.prodUnitWeightKg) els.prodUnitWeightKg.value = "";
    if (els.prodPosition) els.prodPosition.value = "";
    if (state.categories.some(c => c.id === ui.selectedCategoryId)) {
      const cb = els.prodCategoriesBox.querySelector(`input[value="${ui.selectedCategoryId}"]`);
      if (cb) cb.checked = true;
    }
    els.prodWordings.value = ""; els.prodCodes.value = ""; els.prodNotes.value = ""; els.prodImageFileName.value = "";
    const prodDisc2 = document.getElementById('prodDiscontinued');
    if (prodDisc2) prodDisc2.checked = false;
    renderProductPreview(null);
  }
  els.prodDlg.showModal(); setTimeout(() => els.prodName.focus(), 50);
}

function renderProductPreview(p) {
  els.imgPreview.innerHTML = "";
  const fileName = (p?.imageFileName || "").trim();
  if (!fileName) { els.imgPreview.textContent = "No image"; return; }
  const img = document.createElement("img");
  img.src = fileName.startsWith("http") ? fileName : `media/${fileName}`;
  img.alt = "Image";
  img.onerror = () => { els.imgPreview.textContent = "Image missing"; };
  els.imgPreview.appendChild(img);
}

/* Stock */
async function openStockDlg(productId) {
  if (!isAdmin()) { await showAlert("Login come admin richiesto per modificare lo stock."); return; }
  ui.stockProductId = productId;
  const p = state.products.find(x => x.id === productId);
  if (!p) return;
  els.stockMsg.textContent = ""; els.stockExpiry.value = ""; els.stockQty.value = "1";
  const sel = $("#stockUnitSelector");
  if (sel) sel.style.display = p.ctSize && p.ctSize > 0 ? "" : "none";
  if (sel && !(p.ctSize && p.ctSize > 0)) sel.value = "units";
  attachDMYMask(els.stockExpiry);
  renderLots(p);
  els.stockDlg.showModal();
}

function renderLots(p) {
  els.lotList.innerHTML = "";
  const total = totalStock(p);
  let stockText = `${p.name} — Total: ${total}`;
  if (total > 0 && p.ctSize) {
    const cts = calculateCTs(p);
    stockText += ` (${cts.full} Full CT, ${cts.partial} Partial CT)`;
  }
  els.stockHeader.textContent = stockText;
  const lots = normalizeLots(p.lots).sort((a, b) => a.expiry.localeCompare(b.expiry)).filter(l => l.qty > 0);
  if (!lots.length) {
    const d = document.createElement("div"); d.className = "smallNote";
    d.textContent = "No stock yet. Add with an expiry date."; els.lotList.appendChild(d); return;
  }
  for (const l of lots) {
    const isOrdered = !!l.ordered;
    const st = lotStatus(l.expiry);
    const row = document.createElement("div");
    let rowClass = "lotRow";
    if (isOrdered) rowClass += " lotOrdered";
    else if (st === "expired") rowClass += " lotExpired";
    else if (st === "expiring") rowClass += " lotExpiring";
    else if (st === "risky") rowClass += " lotRisky";
    row.className = rowClass;

    const meta = document.createElement("div"); meta.className = "lotMeta";
    const main = document.createElement("div"); main.className = "lotMain";
    const qtyLine = document.createElement("div"); qtyLine.className = "lotQtyBig";
    qtyLine.textContent = `Qty: ${l.qty}`;
    if (p.ctSize) {
      const full = Math.floor(l.qty / p.ctSize), rem = l.qty % p.ctSize;
      if (full > 0) qtyLine.appendChild(createCtPill(full, "full"));
      if (rem > 0) qtyLine.appendChild(createCtPill(1, "partial"));
    }
    const dateLine = document.createElement("div"); dateLine.className = "lotDateSmall";
    dateLine.textContent = formatDateDMY(l.expiry);
    const tag = document.createElement("span"); tag.className = "lotTag";
    tag.textContent = isOrdered ? "ORDERED" : st.toUpperCase();
    dateLine.appendChild(tag);
    main.append(qtyLine, dateLine); meta.appendChild(main);

    const btns = document.createElement("div"); btns.style.cssText = "display:flex;gap:5px;flex-wrap:wrap;";
    const del = document.createElement("button"); del.className = "btn small danger"; del.textContent = "DEL";
    del.onclick = (e) => {
      e.preventDefault();
      p.lots = (p.lots || []).filter(x => !(x.expiry === l.expiry && !!x.ordered === isOrdered));
      setDirty(true); render(); openStockDlg(p.id);
    };
    if (isOrdered) {
      const received = document.createElement("button"); received.className = "btn small received"; received.textContent = "✓ Received";
      received.onclick = (e) => { e.preventDefault(); receiveOrderedLot(p, l); };
      btns.append(received, del);
    } else {
      const plus = document.createElement("button"); plus.className = "btn small"; plus.textContent = "+";
      plus.onclick = (e) => {
        e.preventDefault(); els.stockExpiry.value = formatDateDMY(l.expiry); els.stockQty.value = "1"; adjustStock(+1);
      };
      const minus = document.createElement("button"); minus.className = "btn small danger"; minus.textContent = "−";
      minus.onclick = (e) => {
        e.preventDefault(); els.stockExpiry.value = formatDateDMY(l.expiry); els.stockQty.value = "1"; adjustStock(-1);
      };
      btns.append(plus, minus, del);
    }
    row.append(meta, btns); els.lotList.appendChild(row);
  }
}

function receiveOrderedLot(p, lot) {
  if (!p || !lot) return;
  const expiryISO = lot.expiry; const qty = Number(lot.qty || 0);
  p.lots = (p.lots || []).filter(l => !(l.ordered && l.expiry === expiryISO));
  els.stockExpiry.value = formatDateDMY(expiryISO); els.stockQty.value = String(qty);
  const unitSel = $("#stockUnitSelector");
  if (unitSel) unitSel.value = "units";
  adjustStock(+1);
  els.stockMsg.textContent = `Received ${qty} for ${formatDateDMY(expiryISO)}.`;
}

async function adjustStock(dir) {
  if (!isAdmin()) { await showAlert("Login come admin richiesto per modificare lo stock."); return; }
  const p = state.products.find(x => x.id === ui.stockProductId);
  if (!p) return;
  const expiryText = (els.stockExpiry.value || "").trim();
  let qty = Number(els.stockQty.value);
  const unitMode = $("#stockUnitSelector").value;
  if (unitMode === "ct") {
    if (!p.ctSize || p.ctSize <= 0) { els.stockMsg.textContent = "This product has no CT size defined."; return; }
    qty = qty * p.ctSize;
  }
  let expiryISO;
  if (els.stockUnknownExpiry.checked) expiryISO = "__unknown__";
  else {
    expiryISO = parseDMYToISO(expiryText);
    if (!expiryISO) { els.stockMsg.textContent = "Enter a valid date as DD/MM/YYYY (e.g. 08/02/2026)."; return; }
  }
  if (!Number.isInteger(qty) || qty <= 0) { els.stockMsg.textContent = "Quantity must be a whole number ≥ 1."; return; }
  p.lots = normalizeLots(p.lots);
  let lot = p.lots.find(l => l.expiry === expiryISO && !l.ordered);
  if (dir > 0) {
    if (lot) lot.qty += qty; else p.lots.push({ expiry: expiryISO, qty });
    els.stockMsg.textContent = `✅ Added ${qty} to ${formatDateDMY(expiryISO)}.`;
  } else {
    if (!lot) { els.stockMsg.textContent = `No lot for ${formatDateDMY(expiryISO)}.`; return; }
    if (lot.qty < qty) { els.stockMsg.textContent = `Cannot withdraw ${qty}. Only ${lot.qty} available.`; return; }
    lot.qty -= qty; els.stockMsg.textContent = `Withdrew ${qty} from ${formatDateDMY(expiryISO)}.`;
  }
  p.lots = normalizeLots(p.lots).filter(l => l.qty > 0);
  setDirty(true); els.stockHeader.textContent = `${p.name} — Total: ${totalStock(p)}`;
  renderLots(p); render();
}

/* More info */
function openInfoDlg(productId) {
  const p = state.products.find(x => x.id === productId);
  if (!p) return;
  els.infoTitle.textContent = `${p.name}`;
  const catNames = (Array.isArray(p.categoryIds) ? p.categoryIds : []).map(id => state.categories.find(c => c.id === id)?.name).filter(Boolean);
  let ctInfo = ""; if (p.ctSize && p.ctSize > 0) ctInfo = ` • CT Size: ${p.ctSize} units`;
  const posInfo = p.position ? ` • Position: ${p.position}` : "";
  els.infoSub.textContent = `Category: ${catNames.length ? catNames.join(", ") : "Uncategorized"}${ctInfo}${posInfo}`;
  els.infoWordings.textContent = (p.wordings?.length ? p.wordings.join("\n") : "—");
  els.infoCodes.textContent = (p.codes?.length ? p.codes.join("\n") : "—");
  els.infoLots.innerHTML = "";
  const lots = normalizeLots(p.lots).filter(l => l.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry));
  if (!lots.length) { els.infoLots.textContent = "No lots."; }
  else {
    for (const l of lots) {
      const st = lotStatus(l.expiry);
      const row = document.createElement("div"); row.className = "lotItem";
      if (st === "expired") row.classList.add("lotExpired");
      else if (st === "expiring") row.classList.add("lotExpiring");
      else if (st === "risky") row.classList.add("lotRisky");
      const left = document.createElement("div"); left.className = "lotMain";
      const qtyLine = document.createElement("div"); qtyLine.className = "lotQtyBig";
      qtyLine.style.cssText = "display:flex;align-items:center;gap:6px;";
      qtyLine.textContent = `Qty: ${l.qty}`;
      if (p.ctSize && p.ctSize > 0) {
        const full = Math.floor(l.qty / p.ctSize), rem = l.qty % p.ctSize;
        if (full > 0) qtyLine.appendChild(createCtPill(full, "full"));
        if (rem > 0) qtyLine.appendChild(createCtPill(1, "partial"));
      }
      const dateLine = document.createElement("div"); dateLine.className = "lotDateSmall";
      const dateText = document.createElement("span"); dateText.textContent = formatDateDMY(l.expiry);
      const tag = document.createElement("span"); tag.className = "lotTag";
      if (st === "expired") tag.textContent = "EXPIRED";
      else if (st === "expiring") tag.textContent = "EXPIRING";
      else if (st === "risky") tag.textContent = "RISKY";
      else tag.textContent = "OK";
      dateLine.append(dateText, tag); left.append(qtyLine, dateLine);
      row.append(left, document.createElement("div")); els.infoLots.appendChild(row);
    }
  }
  els.infoDlg.showModal();
}

async function openShipmentHistoryDlg() {
  if (!isAdmin()) { await showAlert("Login come admin richiesto per visualizzare lo storico."); return; }
  if (!state) return;
  renderShipmentHistory();
  els.shipHistDlg.showModal();
}

/* Helpers */
function uid(prefix) { return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`; }
function splitLines(text) { return (text || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean); }

function normalizeLots(lots) {
  const map = new Map();
  for (const l of (lots || [])) {
    const expiry = String(l.expiry || "").trim(); if (!expiry) continue;
    const qty = Math.max(0, Math.trunc(Number(l.qty) || 0));
    const ordered = !!l.ordered;
    const key = `${expiry}|${ordered ? 1 : 0}`;
    const prev = map.get(key);
    map.set(key, { expiry, qty: (prev?.qty || 0) + qty, ordered });
  }
  return [...map.values()];
}

function totalStock(p) { return normalizeLots(p.lots).reduce((s, l) => s + l.qty, 0); }

async function resetAllStock() {
  if (!isOmaggiAccount()) { await showAlert("Funzione disponibile solo per l\'account omaggi."); return; }
  if (!state?.products?.length) return;
  const ok = await showConfirm("Vuoi azzerare lo stock di tutti i prodotti? L’operazione rimuoverà tutti i lotti presenti e ordinati.");
  if (!ok) return;
  for (const p of state.products) p.lots = [];
  setDirty(true);
  render();
  await showAlert("Stock di tutti i prodotti resettato ✅");
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function lotStatus(expiryISO) {
  if (!expiryISO || expiryISO === "__unknown__") return "ok";
  const now = new Date(); const exp = new Date(expiryISO);
  if (exp < now) return "expired";
  const diff = (exp.getFullYear() - now.getFullYear()) * 12 + (exp.getMonth() - now.getMonth());
  if (diff <= 3) return "expiring"; if (diff <= 4) return "risky"; return "ok";
}

async function duplicateProductFromDialog() {
  if (!state) return;
  const name = (els.prodName.value || "").trim();
  if (!name) { await showAlert("Give the product a name first (then duplicate)."); return; }
  const selectedCategoryIds = els.prodCategoriesBox
    ? Array.from(els.prodCategoriesBox.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value) : [];
  const newProduct = {
    id: uid("prod"), name, categoryIds: selectedCategoryIds,
    wordings: splitLines(els.prodWordings.value), codes: splitLines(els.prodCodes.value),
    notes: (els.prodNotes?.value || "").trim(), imageFileName: (els.prodImageFileName.value || "").trim(), position: (els.prodPosition?.value || "").trim(), lots: [],
  };
  state.products ||= []; state.products.push(newProduct);
  setDirty(true); ui.editingProductId = null; els.prodDlg.close();
  openProductDlg(newProduct.id);
}

function parseDMYToISO(dmy) {
  const s = (dmy || "").trim();
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(s);
  if (!m) return null;
  const dd = Number(m[1]), mm = Number(m[2]), yyyy = m[3] ? Number(m[3]) : new Date().getFullYear();
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const iso = `${String(yyyy).padStart(4,"0")}-${String(mm).padStart(2,"0")}-${String(dd).padStart(2,"0")}`;
  const test = new Date(`${iso}T00:00:00`);
  if (isNaN(test.getTime()) || test.getFullYear() !== yyyy || test.getMonth()+1 !== mm || test.getDate() !== dd) return null;
  return iso;
}

function formatDateDMY(iso) {
  if (iso === "__unknown__") return "Unknown";
  if (!iso || typeof iso !== "string" || iso.length < 10) return iso || "";
  const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`;
}

function attachDMYMask(input) {
  input.addEventListener("input", () => {
    const start = input.selectionStart; const old = input.value;
    let digits = old.replace(/\D/g, "").slice(0, 8);
    let f = "";
    if (digits.length <= 2) f = digits;
    else if (digits.length <= 4) f = digits.slice(0,2) + "/" + digits.slice(2);
    else f = digits.slice(0,2) + "/" + digits.slice(2,4) + "/" + digits.slice(4);
    const diff = f.length - old.length;
    input.value = f; input.setSelectionRange(start + diff, start + diff);
  });
}

async function downloadJSON(obj, filename) {
  const clean = JSON.parse(JSON.stringify(obj)); delete clean._dirty;
  const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  setDirty(false);
  await showAlert("Saved as download.\n\nReplace data/catalogue.json with the downloaded file.");
}

function createOrder() {
  const p = state.products.find(x => x.id === ui.stockProductId);
  if (!p) return;
  const expiryText = (els.stockExpiry.value || "").trim();
  const qtyRaw = Number(els.stockQty.value);
  let expiryISO;
  if (els.stockUnknownExpiry.checked) expiryISO = "__unknown__";
  else { expiryISO = parseDMYToISO(expiryText); if (!expiryISO) { els.stockMsg.textContent = "Enter a valid date (DD/MM/YYYY)."; return; } }
  if (!Number.isInteger(qtyRaw) || qtyRaw <= 0) { els.stockMsg.textContent = "Quantity must be whole number ≥ 1."; return; }
  let qty = qtyRaw;
  const mode = $("#stockUnitSelector")?.value;
  if (mode === "ct") { if (!p.ctSize || p.ctSize <= 0) { els.stockMsg.textContent = "CT mode not available."; return; } qty = qty * p.ctSize; }
  p.lots.push({ expiry: expiryISO, qty, ordered: true });
  els.stockMsg.textContent = `📋 Ordered ${qty} for ${formatDateDMY(expiryISO)}.`;
  setDirty(true); renderLots(p); render();
}

function availableStock(p) { return normalizeLots((p?.lots || []).filter(l => !l.ordered)).reduce((s, l) => s + l.qty, 0); }

function sortedRealLotsForShipping(p) {
  return normalizeLots((p?.lots || []).filter(l => !l.ordered && l.qty > 0)).sort((a, b) => {
    const av = a.expiry === "__unknown__" ? "9999-12-31" : a.expiry;
    const bv = b.expiry === "__unknown__" ? "9999-12-31" : b.expiry;
    return av.localeCompare(bv);
  });
}

function withdrawFromLots(p, qtyNeeded) {
  let remaining = Math.max(0, Math.trunc(Number(qtyNeeded) || 0));
  if (!remaining) return true;
  const lots = (p.lots || []).filter(l => !l.ordered && l.qty > 0).sort((a,b) => {
    const av = a.expiry === "__unknown__" ? "9999-12-31" : a.expiry;
    const bv = b.expiry === "__unknown__" ? "9999-12-31" : b.expiry;
    return av.localeCompare(bv);
  });
  for (const lot of lots) {
    if (remaining <= 0) break;
    const take = Math.min(lot.qty, remaining); lot.qty -= take; remaining -= take;
  }
  p.lots = normalizeLots((p.lots || []).filter(l => l.qty > 0 || l.ordered));
  return remaining === 0;
}

async function onShipSubmit(e) {
  e.preventDefault();
  const p = state.products.find(x => x.id === ui.shipProductId);
  if (!p) return;
  const dateISO = parseDMYToISO(els.shipDate.value || '') || todayISO();
  const qty = Math.max(0, Math.trunc(Number(els.shipQty.value) || 0));
  if (qty < 1) { await showAlert('Quantity must be at least 1.'); return; }
  const available = availableStock(p);
  if (qty > available) { await showAlert(`Available stock is ${available}.`); return; }
  const ok = withdrawFromLots(p, qty);
  if (!ok) { await showAlert('Could not register shipment.'); return; }
  state.shipments.unshift({
    id: uid('ship'), date: dateISO, productId: p.id, productName: p.name, qty,
    destination: (els.shipDestination.value || '').trim(), recipient: (els.shipRecipient.value || '').trim(),
    reference: (els.shipReference.value || '').trim(), notes: (els.shipNotes.value || '').trim(),
    createdAt: new Date().toISOString()
  });
  els.shipDlg.close(); setDirty(true); render(); renderShipmentHistory();
}

/* =================== SHIPMENT CART =================== */
function getLotKey(expiry) { return String(expiry || "__unknown__"); }

function isCustomRequestProduct(p) { return p?.id === 'prod_9291561588c448_19cf5ae0c5b' || String(p?.name || '').trim().toLowerCase() === 'custom request'; }
function customRequestText(item) { return String(item?.customRequest || '').trim().slice(0,2000); }
function writeCustomRequestPDF(doc,item,y) {
  const description = customRequestText(item);
  if (!description) return y;
  doc.setFontSize(9);
  for (const line of doc.splitTextToSize('Richiesta: '+description,165)) {
    if (y > 275) { doc.addPage(); y=16; }
    doc.text(line,24,y+1); y+=5;
  }
  doc.setFontSize(10);
  return y+3;
}
function requestItemLabel(item) { return item.productName + (customRequestText(item) ? ' — ' + customRequestText(item) : ''); }
async function addProductToShipmentCart(productId) {
  const p = state.products.find(x => x.id === productId);
  if (!p) return;
  if (isCustomRequestProduct(p)) {
    const lot = sortedRealLotsForShipping(p).find(l => l.qty > 0);
    if (!lot && !isCommerciale()) { await showAlert("No available stock lots for this product."); return; }
    const id = uid("cart");
    shipmentCart.push({id,productId:p.id,productName:p.name,lotExpiry:lot?.expiry || "__backorder__",unitMode:"units",qty:1,isBackorder:!lot,customRequest:""});
    renderShipmentCart();
    document.getElementById("custom-request-"+id)?.focus();
    return;
  }

  // Commerciale: allow backorder if out of stock (but not discontinued - handled by mod 5)
  if (isCommerciale()) {
    // Modifica 5: Block order of discontinued products with no stock
    if (p.discontinued && totalStock(p) === 0) {
      await showAlert(`Il prodotto "${p.name}" è Discontinued e non è disponibile a stock. Non è possibile ordinarlo.`);
      return;
    }
    const firstLot = sortedRealLotsForShipping(p).find(l => l.qty > 0);
    if (!firstLot) {
      // Out of stock: add as backorder
      const existing = shipmentCart.find(it => it.productId === productId && it.isBackorder);
      if (existing) { existing.qty += 1; }
      else { shipmentCart.push({ id: uid("cart"), productId: p.id, productName: p.name, lotExpiry: "__backorder__", unitMode: "units", qty: 1, isBackorder: true }); }
      renderShipmentCart(); return;
    }
    const existing = shipmentCart.find(it => it.productId === productId && getLotKey(it.lotExpiry) === getLotKey(firstLot.expiry) && it.unitMode === "units");
    if (existing) existing.qty += 1;
    else shipmentCart.push({ id: uid("cart"), productId: p.id, productName: p.name, lotExpiry: firstLot.expiry, unitMode: "units", qty: 1 });
    renderShipmentCart(); return;
  }

  const firstLot = sortedRealLotsForShipping(p).find(l => l.qty > 0);
  if (!firstLot) { await showAlert("No available stock lots for this product."); return; }
  const existing = shipmentCart.find(it => it.productId === productId && getLotKey(it.lotExpiry) === getLotKey(firstLot.expiry) && it.unitMode === "units");
  if (existing) existing.qty += 1;
  else shipmentCart.push({ id: uid("cart"), productId: p.id, productName: p.name, lotExpiry: firstLot.expiry, unitMode: "units", qty: 1 });
  renderShipmentCart();
}

async function clearShipmentCart() { shipmentCart = []; renderShipmentCart(); }

function shipmentItemAvailableUnits(item) {
  const p = state.products.find(x => x.id === item.productId);
  if (!p) return 0;
  const lot = normalizeLots((p.lots || []).filter(l => !l.ordered)).find(l => getLotKey(l.expiry) === getLotKey(item.lotExpiry));
  return Math.max(0, Math.trunc(Number(lot?.qty) || 0));
}

function shipmentItemAvailableDisplay(item) {
  const p = state.products.find(x => x.id === item.productId);
  const units = shipmentItemAvailableUnits(item);
  if (!p) return `${units} units`;
  if (item.unitMode === "ct" && p.ctSize > 0) return `${Math.floor(units / p.ctSize)} CT (${units} units)`;
  return `${units} units`;
}

function cartItemRequestedUnits(item) {
  const p = state.products.find(x => x.id === item.productId);
  const qty = Math.max(1, Math.trunc(Number(item.qty) || 1));
  if (item.unitMode === "ct") { if (!p?.ctSize) return 0; return qty * p.ctSize; }
  return qty;
}

function buildLotOptionsHtml(p, selectedExpiry) {
  const lots = sortedRealLotsForShipping(p).filter(l => l.qty > 0);
  return lots.map(l => {
    // Show MM/YY date format (shorter) to avoid truncation in narrow select
    let dateLabel;
    if (l.expiry === '__unknown__') {
      dateLabel = 'N/D';
    } else {
      // Try to extract MM/YY from ISO date YYYY-MM-DD
      const parts = (l.expiry || '').split('-');
      if (parts.length >= 2) {
        const yy = parts[0].slice(-2);
        dateLabel = `${parts[1]}/${yy}`;
      } else {
        dateLabel = formatDateDMY(l.expiry);
      }
    }
    const label = `${dateLabel} — ${l.qty}u${p.ctSize ? ` (${Math.floor(l.qty / p.ctSize)}CT)` : ''}`;
    const sel = getLotKey(l.expiry) === getLotKey(selectedExpiry) ? 'selected' : '';
    return `<option value="${escapeHtml(getLotKey(l.expiry))}" ${sel}>${escapeHtml(label)}</option>`;
  }).join('');
}

function renderShipmentCart() {
  if (!els.shipmentCartList) return;
  const box = els.shipmentCartList;
  box.innerHTML = "";

  // Update badge
  const badge = document.getElementById("cartBadge");
  if (badge) badge.textContent = shipmentCart.length;

  if (!shipmentCart.length) {
    box.innerHTML = `<div class="cart-empty"><span class="cart-empty-icon">🛒</span>Cart empty.<br>Use <b>Add to cart</b> on a product card.</div>`;
    if (els.shipmentCartSummary) els.shipmentCartSummary.textContent = "No products in cart.";
    updateCartOverview(0, 0);
    return;
  }

  let totalUnits = 0, totalCt = 0, totalKg = 0;

  for (const item of shipmentCart) {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) continue;
    const row = document.createElement("div"); row.className = "cart-item shipmentCartItem";
    const unitOptions = [`<option value="units" ${item.unitMode !== "ct" ? 'selected' : ''}>Units</option>`];
    if (p.ctSize && p.ctSize > 0) unitOptions.push(`<option value="ct" ${item.unitMode === "ct" ? 'selected' : ''}>Boxes / CT</option>`);
    const fileName = (p.imageFileName || '').trim();
    const imgSrc = fileName ? (fileName.startsWith("http") ? fileName : `media/${escapeHtml(fileName)}`) : "";
    const imgHtml = imgSrc ? `<img class="shipmentCartThumbImg" src="${imgSrc}" alt="${escapeHtml(item.productName)}" onerror="this.closest('.shipmentCartThumb').classList.add('is-empty');this.remove()">` : '';
    const thumbClass = fileName ? 'shipmentCartThumb' : 'shipmentCartThumb is-empty';

    row.innerHTML = `
      <div class="shipmentCartItemTop">
        <div class="${thumbClass}">${imgHtml}<span>${fileName ? '' : '📦'}</span></div>
        <div class="shipmentCartMain">
          <div class="shipmentCartItemHead">
            <div>
              <div class="shipmentCartItemName">${escapeHtml(item.productName)}${item.isBackorder ? ' <span style="background:#f0ad4e;color:#fff;border-radius:3px;padding:1px 6px;font-size:10px;font-weight:700;margin-left:4px">BACKORDER</span>' : ''}</div>
              <div class="shipmentCartItemSub">${p.ctSize ? `CT: ${p.ctSize}` : 'No CT'}${item.isBackorder ? ' · backorder' : (item.unitMode === 'ct' ? ' · boxes mode' : ' · units mode')}</div>
            </div>
            <button class="btn small ghost danger" type="button" data-cart-act="remove">✕</button>
          </div>
          <div class="shipmentCartGrid">
            ${item.isBackorder
              ? `<label class="row"><span>Lot</span><select data-cart-act="lot" disabled><option value="__backorder__">Backorder Available</option></select></label>
                 <label class="row"><span>Mode</span><select data-cart-act="mode" disabled><option value="units">Units</option></select></label>`
              : `<label class="row"><span>Lot</span><select data-cart-act="lot">${buildLotOptionsHtml(p, item.lotExpiry)}</select></label>
                 <label class="row"><span>Mode</span><select data-cart-act="mode">${unitOptions.join('')}</select></label>`
            }
            <label class="row"><span>Qty</span><input data-cart-act="qty" type="number" min="1" step="1" value="${Math.max(1,Math.trunc(Number(item.qty)||1))}"></label>
            <div class="cartMiniBtns">
              <button class="btn small ghost" type="button" data-cart-act="minus">−</button>
              <button class="btn small" type="button" data-cart-act="plus">+</button>
            </div>
          </div>
          <div class="shipmentCartMeta" data-cart-meta></div>
        </div>
      </div>`;

    if (isCustomRequestProduct(p)) {
      const field = document.createElement('label');
      field.className = 'row custom-request-field';
      const label = document.createElement('span');
      label.textContent = 'Descrizione richiesta *';
      const input = document.createElement('textarea');
      input.id = 'custom-request-' + item.id;
      input.rows = 3; input.maxLength = 2000; input.required = true;
      input.placeholder = 'Descrivi cosa ti serve (prodotto, formato, quantità, dettagli...)';
      input.value = customRequestText(item);
      input.addEventListener('input', () => { item.customRequest = input.value; });
      field.append(label,input);
      row.querySelector('.shipmentCartMain').append(field);
    }
    const lotSel = row.querySelector('[data-cart-act="lot"]');
    const modeSel = row.querySelector('[data-cart-act="mode"]');
    const qtyInp = row.querySelector('[data-cart-act="qty"]');
    const meta = row.querySelector('[data-cart-meta]');

    function syncMeta() {
      if (item.isBackorder) {
        meta.textContent = `⏳ Backorder Available — verrà evaso appena disponibile`;
        meta.classList.remove('is-error');
        return;
      }
      const availableUnits = shipmentItemAvailableUnits(item);
      const requestedUnits = cartItemRequestedUnits(item);
      const status = requestedUnits > availableUnits ? '⚠ Not enough stock.' : '✓ Ready';
      let extra = `Avail: ${shipmentItemAvailableDisplay(item)} · Req: ${requestedUnits} units`;
      if (p.ctSize) { const ct = requestedUnits / p.ctSize; extra += ` · ${ct % 1 === 0 ? ct.toFixed(0) : ct.toFixed(2)} CT`; }
      meta.textContent = `${extra} · ${status}`;
      meta.classList.toggle('is-error', requestedUnits > availableUnits);
    }

    lotSel.addEventListener("change", () => {
      item.lotExpiry = lotSel.value;
      if (item.unitMode === "ct" && p.ctSize > 0) {
        const maxCt = Math.max(1, Math.floor(shipmentItemAvailableUnits(item) / p.ctSize) || 1);
        if ((Number(item.qty) || 1) > maxCt) item.qty = maxCt;
      }
      renderShipmentCart();
    });
    modeSel.addEventListener("change", () => {
      item.unitMode = modeSel.value === "ct" ? "ct" : "units";
      if (item.unitMode === "ct" && p.ctSize > 0) {
        const maxCt = Math.max(1, Math.floor(shipmentItemAvailableUnits(item) / p.ctSize) || 1);
        item.qty = Math.min(Math.max(1, Math.trunc(Number(item.qty) || 1)), maxCt);
      }
      renderShipmentCart();
    });
    qtyInp.addEventListener("input", () => { item.qty = Math.max(1, Math.trunc(Number(qtyInp.value) || 1)); syncMeta(); updateCartOverview(); });
    row.querySelector('[data-cart-act="plus"]').addEventListener("click", () => { item.qty = Math.max(1, Math.trunc(Number(item.qty)||1)) + 1; renderShipmentCart(); });
    row.querySelector('[data-cart-act="minus"]').addEventListener("click", () => { item.qty = Math.max(1, Math.trunc(Number(item.qty)||1) - 1); renderShipmentCart(); });
    row.querySelector('[data-cart-act="remove"]').addEventListener("click", () => { shipmentCart = shipmentCart.filter(x => x.id !== item.id); renderShipmentCart(); });

    syncMeta();
    const requestedUnits = cartItemRequestedUnits(item);
    totalUnits += requestedUnits;
    if (p.ctSize) totalCt += requestedUnits / p.ctSize;
    if (p.unitWeightKg) totalKg += requestedUnits * Number(p.unitWeightKg);
    box.appendChild(row);
  }

  if (els.shipmentCartSummary) els.shipmentCartSummary.textContent = `${shipmentCart.length} line${shipmentCart.length !== 1 ? 's' : ''} · ${totalUnits} units total`;
  updateCartOverview(totalUnits, totalCt, totalKg);
}

function updateCartOverview(totalUnits, totalCt, totalKg) {
  if (totalUnits == null) {
    totalUnits = 0; totalCt = 0; totalKg = 0;
    for (const item of shipmentCart) {
      const p = state.products.find(x => x.id === item.productId); if (!p) continue;
      const units = cartItemRequestedUnits(item); totalUnits += units;
      if (p.ctSize) totalCt += units / p.ctSize;
      if (p.unitWeightKg) totalKg += units * Number(p.unitWeightKg);
    }
  }
  const lines = shipmentCart.length;
  const ctLabel = Number.isFinite(totalCt) ? (Math.round(totalCt * 100) / 100).toString() : '0';
  const kgLabel = Number.isFinite(totalKg) && totalKg > 0 ? (Math.round(totalKg * 100) / 100).toString() : '0';
  const sL = document.getElementById("statLines"), sU = document.getElementById("statUnits"), sC = document.getElementById("statCT"), sK = document.getElementById("statKg");
  if (sL) sL.textContent = lines; if (sU) sU.textContent = totalUnits; if (sC) sC.textContent = ctLabel; if (sK) sK.textContent = kgLabel;
  const badge = document.getElementById("cartBadge"); if (badge) badge.textContent = lines;
}

function buildShipmentDraftFromCart(requireValidation = true) {
  const dateISO = parseDMYToISO(els.cartShipDate?.value || '') || todayISO();
  const destination = (els.cartDestination?.value || '').trim();
  const recipient = (els.cartRecipient?.value || '').trim();
  const reference = (els.cartReference?.value || '').trim();
  const notes = (els.cartNotes?.value || '').trim();
  const campionatura = (els.cartCampionatura?.value || '').trim().replace(/\D/g, '') || '';
  const extraUE = false; // removed field — kept for data compat
  const items = []; const errors = [];
  for (const item of shipmentCart) {
    const p = state.products.find(x => x.id === item.productId); if (!p) continue;
    if (requireValidation && isCustomRequestProduct(p) && !customRequestText(item)) errors.push("Custom Request: inserire la descrizione.");
    if (item.isBackorder) {
      items.push({ productId: p.id, productName: p.name, customRequest: customRequestText(item), lotExpiry: '__backorder__',
        unitMode: 'units', qty: Math.max(1, Math.trunc(Number(item.qty) || 1)),
        unitsQty: Math.max(1, Math.trunc(Number(item.qty) || 1)),
        customsCode: p.customsCode || '', unitWeightKg: Number(p.unitWeightKg || 0) || 0,
        isBackorder: true });
      continue;
    }
    const lot = normalizeLots((p.lots || []).filter(l => !l.ordered)).find(l => getLotKey(l.expiry) === getLotKey(item.lotExpiry));
    const availableUnits = Math.max(0, Math.trunc(Number(lot?.qty) || 0));
    const requestedUnits = cartItemRequestedUnits(item);
    if (requireValidation) {
      if (!lot) errors.push(`${p.name}: selected lot not found.`);
      else if (requestedUnits > availableUnits) errors.push(`${p.name}: requested ${requestedUnits}, available ${availableUnits}.`);
      if (item.unitMode === "ct" && (!p.ctSize || p.ctSize <= 0)) errors.push(`${p.name}: CT size missing.`);
    }
    items.push({
      productId: p.id, productName: p.name, customRequest: customRequestText(item), lotExpiry: item.lotExpiry,
      unitMode: item.unitMode === "ct" ? "ct" : "units",
      qty: Math.max(1, Math.trunc(Number(item.qty) || 1)), unitsQty: requestedUnits,
      customsCode: p.customsCode || "", unitWeightKg: Number(p.unitWeightKg || 0) || 0
    });
  }
  return { id: formatShipmentFileName(dateISO, campionatura), date: dateISO, destination, recipient, reference, notes, campionatura, extraUE: false, createdAt: new Date().toISOString(), items, errors };
}

function getNextShipmentNumber() {
  const all = normalizeShipmentRecords(state.shipments || []);
  // Count how many shipments share the same date as today
  const todayStr = todayISO();
  const todayShipments = all.filter(s => s.date === todayStr);
  return todayShipments.length + 1;
}

function formatShipmentFileName(dateISO, campionatura) {
  // Format: GGMMAA-N[-campionatura] (e.g. 100326-1 or 100326-1-42)
  const d = new Date(dateISO + 'T00:00:00');
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yy = String(d.getFullYear()).slice(-2);
  const n = getNextShipmentNumber();
  const base = `${dd}${mm}${yy}-${n}`;
  const camp = campionatura ? `-${campionatura}` : '';
  return `${base}${camp}`;
}


function withdrawFromSpecificLot(p, expiry, qtyNeeded) {
  let remaining = Math.max(0, Math.trunc(Number(qtyNeeded) || 0)); if (!remaining) return true;
  const lot = (p.lots || []).find(l => !l.ordered && getLotKey(l.expiry) === getLotKey(expiry));
  if (!lot || lot.qty < remaining) return false;
  lot.qty -= remaining;
  p.lots = normalizeLots((p.lots || []).filter(l => l.qty > 0 || l.ordered));
  return true;
}

async function createShipmentFromCart() {
  if (!isAdmin()) { await showAlert("Admin login required."); return; }
  if (!shipmentCart.length) { await showAlert("Cart is empty."); return; }
  const draft = buildShipmentDraftFromCart(true);
  if (draft.errors.length) { await showAlert(draft.errors.join("\n")); return; }
  // Stage all withdrawals before touching live inventory.
  const stagedProducts = new Map();
  for (const item of draft.items) {
    if (item.isBackorder) continue;
    const original = state.products.find(x => x.id === item.productId);
    if (!original) { await showAlert(`Product not found: ${item.productName}.`); return; }
    if (!stagedProducts.has(original.id)) {
      stagedProducts.set(original.id, { ...original, lots: (original.lots || []).map(lot => ({ ...lot })) });
    }
    const staged = stagedProducts.get(original.id);
    if (!withdrawFromSpecificLot(staged, item.lotExpiry, item.unitsQty)) {
      await showAlert(`Could not withdraw stock for ${item.productName}. No stock was changed.`); return;
    }
  }
  for (const [id, staged] of stagedProducts) {
    state.products.find(p => p.id === id).lots = staged.lots;
  }
  state.shipments.unshift({ id: draft.id, date: draft.date, destination: draft.destination, recipient: draft.recipient, reference: draft.reference, notes: draft.notes, campionatura: draft.campionatura || '', extraUE: false, createdAt: draft.createdAt, items: draft.items });
  setDirty(true);
  exportShipmentDraftPDF(draft);
  shipmentCart = []; render(); renderShipmentHistory();
}

/* Shipment history */
function normalizeShipmentRecords(rows) {
  const arr = Array.isArray(rows) ? rows : [];
  return arr.map(s => {
    const items = Array.isArray(s.items) && s.items.length
      ? s.items.map(it => ({ productId: it.productId || s.productId || "", productName: it.productName || s.productName || "", customRequest: customRequestText(it), lotExpiry: it.lotExpiry || "__unknown__", unitMode: it.unitMode === "ct" ? "ct" : "units", qty: Math.max(1, Math.trunc(Number(it.qty) || Number(s.qty) || 1)), unitsQty: Math.max(1, Math.trunc(Number(it.unitsQty) || Number(it.qty) || Number(s.qty) || 1)) }))
      : [{ productId: s.productId || "", productName: s.productName || "", lotExpiry: s.lotExpiry || "__unknown__", unitMode: s.unitMode === "ct" ? "ct" : "units", qty: Math.max(1, Math.trunc(Number(s.qty) || 1)), unitsQty: Math.max(1, Math.trunc(Number(s.unitsQty) || Number(s.qty) || 1)) }];
    return { id: s.id || uid("ship"), date: s.date || todayISO(), destination: s.destination || "", recipient: s.recipient || "", reference: s.reference || "", notes: s.notes || "", campionatura: s.campionatura || "", extraUE: !!s.extraUE, createdAt: s.createdAt || new Date().toISOString(), items };
  });
}

function shipmentItemsText(s) {
  return (Array.isArray(s.items) ? s.items : []).map(it => {
    const lotTxt = formatDateDMY(it.lotExpiry || "__unknown__");
    const modeTxt = it.unitMode === "ct" ? `${it.qty} CT` : `${it.qty} u`;
    return `${requestItemLabel(it)} • ${modeTxt} • Lot ${lotTxt}`;
  }).join(" | ");
}

function filteredShipments() {
  const q = (els.shipHistSearch?.value || '').trim().toLowerCase();
  const arr = normalizeShipmentRecords(state?.shipments);
  arr.sort((a,b) => `${b.date}|${b.createdAt || ''}`.localeCompare(`${a.date}|${a.createdAt || ''}`));
  if (!q) return arr;
  return arr.filter(s => [shipmentItemsText(s), s.destination, s.recipient, s.reference, s.notes, s.id, s.campionatura || ''].join(' ').toLowerCase().includes(q));
}

function renderShipmentHistory() {
  if (!els.shipHistBody) return;
  state.shipments = normalizeShipmentRecords(state.shipments);
  const rows = filteredShipments();
  els.shipHistBody.innerHTML = '';
  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="8" class="shipEmpty">No shipments registered yet.</td>';
    els.shipHistBody.appendChild(tr);
  } else {
    for (const s of rows) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${formatDateDMY(s.date)}</td>
        <td>${escapeHtml(shipmentItemsText(s))}</td>
        <td>${escapeHtml(s.destination || '')}</td>
        <td>${escapeHtml(s.recipient || '')}</td>
        <td>${escapeHtml(s.reference || '')}</td>
        <td>${escapeHtml(s.notes || '')}</td>
        <td><span style="font-family:monospace;font-size:12px">${escapeHtml(s.id || '')}</span></td>
        <td class="shipDel">
          <div class="shipRowActions">
            <button class="btn small ghost" type="button" data-act="pdf">📄 PDF</button>
            ${isAdmin() ? '<button class="btn small ghost" type="button" data-act="tracking">Tracking</button>' : ''}
            <button class="btn small ghost" type="button" data-act="edit">✏ Edit</button>
            ${isAdmin() ? '<button class="btn small ghost danger" type="button" data-act="del">🗑 Del</button>' : ''}
          </div>
        </td>`;
      tr.querySelector('[data-act="pdf"]')?.addEventListener('click', () => exportShipmentFromHistory(s.id, 'pdf'));
      tr.querySelector('[data-act="tracking"]')?.addEventListener('click',()=>openTrackingEditor(s.id));
      tr.querySelector('[data-act="edit"]')?.addEventListener('click', async () => {
        els.shipHistDlg?.close();
        await new Promise(r => setTimeout(r, 80));
        editShipment(s.id);
      });
      tr.querySelector('[data-act="del"]')?.addEventListener('click', async () => {
        els.shipHistDlg?.close();
        await new Promise(r => setTimeout(r, 80));
        deleteShipment(s.id);
      });
      els.shipHistBody.appendChild(tr);
    }
  }
  if (els.shipHistCount) els.shipHistCount.textContent = `${rows.length} shipment${rows.length === 1 ? '' : 's'}`;
}

/* =================== RICHIESTE COMMERCIALI =================== */
let secureRequests = [];
async function openCommRequestsDlg() {
  if (!isAdmin() && !isCommerciale()) return;
  const dlg = document.getElementById('commRequestsDlg');
  if (!dlg) return;
  const { data, error } = await supabaseClient.from('sampling_requests_v2')
    .select('id,request_number,created_at,status,payload').order('request_number', { ascending: false });
  if (error) { await showAlert("Impossibile leggere le richieste: " + error.message); return; }
  secureRequests = data.map(row => ({ ...row.payload, id: row.id, requestNumber: row.request_number, createdAt: row.created_at, status: row.status, secure: true }));
  renderCommRequests();
  dlg.showModal();
}

function renderCommRequests() {
  const tbody = document.getElementById('commReqBody');
  const countEl = document.getElementById('commReqCount');
  if (!tbody) return;
  tbody.innerHTML = '';

  const q = (document.getElementById('commReqSearch')?.value || '').toLowerCase();
  const all = [...secureRequests, ...(isAdmin() && Array.isArray(state?.commercialeRequests) ? state.commercialeRequests : [])];
  const rows = all.filter(r => {
    if (!q) return true;
    return [r.name, r.email, r.reference, r.destination, String(r.requestNumber||'')].join(' ').toLowerCase().includes(q);
  });

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#888;padding:20px">Nessuna richiesta trovata.</td></tr>`;
    if (countEl) countEl.textContent = '0 richieste';
    return;
  }

  for (const r of rows) {
    const date = r.createdAt ? new Date(r.createdAt).toLocaleDateString('it-IT') : '—';
    const products = (r.items || []).map(it => `${requestItemLabel(it)} ×${it.qty} ${it.unitMode === 'ct' ? 'CT' : 'u.'}`).join(', ');
    const isConfirmed = r.status === 'confirmed';
    const statusBadge = r.status === 'cancelled' ? '<span>Annullata</span>' : isConfirmed
      ? `<span style="background:#d4edda;color:#155724;border:1px solid #c3e6cb;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:700">✅ Confermata</span>`
      : `<span style="background:#fff3cd;color:#856404;border:1px solid #ffeeba;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:700">⏳ In attesa</span>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight:700;color:var(--accent)">N°${escapeHtml(String(r.requestNumber || '—'))}</td>
      <td style="white-space:nowrap">${date}</td>
      <td><b>${escapeHtml(r.name || '—')}</b></td>
      <td style="font-size:12px">${escapeHtml(r.email || '—')}</td>
      <td>${escapeHtml(r.reference || '—')}</td>
      <td>${escapeHtml(r.destination || '—')}</td>
      <td style="white-space:nowrap">${escapeHtml(r.deliveryDate || '—')}</td>
      <td style="font-size:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escapeHtml(products)}">${escapeHtml(products)}</td>
      <td>${statusBadge}</td>
      <td>
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${r.pdfBase64 ? `<button class="btn small primary" type="button" data-act="pdf-dl">📄 PDF</button>` : ''}
          ${isAdmin() && r.status === 'pending' ? `<button class="btn small" style="background:linear-gradient(to bottom,#d4edda,#c3e6cb);border-color:#28a745;color:#155724" type="button" data-act="confirm">✅ Conferma</button>` : ''}
          <button class="btn small ghost" type="button" data-act="email">📧 Email</button>
          ${!r.secure && isAdmin() ? `<button class="btn small ghost danger" type="button" data-act="delete" title="Elimina richiesta">🗑</button>` : ""}
        </div>
      </td>`;

    // PDF download
    if (r.pdfBase64) {
      tr.querySelector('[data-act="pdf-dl"]').addEventListener('click', () => {
        const link = document.createElement('a');
        link.href = 'data:application/pdf;base64,' + r.pdfBase64;
        link.download = r.pdfFileName || `campionatura_N${r.requestNumber || ''}_${r.name || 'richiesta'}.pdf`;
        link.click();
      });
    }

    // Confirm: scale stock
    if (!isConfirmed) {
      tr.querySelector('[data-act="confirm"]')?.addEventListener('click', () => r.secure ? confirmSecureRequest(r.id) : confirmCommRequest(r.id));
    }

    // Delete request
    tr.querySelector('[data-act="delete"]')?.addEventListener('click', () => deleteCommRequest(r.id));

    // Email precompilata al commerciale
    tr.querySelector('[data-act="email"]').addEventListener('click', () => {
      const productList = (r.items || []).map((it, i) => `  ${i+1}. ${requestItemLabel(it)} — ${it.qty} ${it.unitMode === 'ct' ? 'CT' : 'unità'}`).join('\n');
      const subject = encodeURIComponent(`Re: Richiesta campionatura N°${r.requestNumber || ''} — ${r.reference || ''}`);
      const body = encodeURIComponent(
        `Gentile ${r.name || ''},\n\n` +
        `In riferimento alla tua richiesta di campionatura N°${r.requestNumber || ''} del ${date}:\n\n` +
        `Riferimento / Cliente: ${r.reference || '—'}\n` +
        `Destinazione: ${r.destination || '—'}\n` +
        `Indirizzo: ${r.address || '—'}\n` +
        `Consegna richiesta per il: ${r.deliveryDate || '—'}\n\n` +
        `Prodotti richiesti:\n${productList}\n\n` +
        `[Inserire qui il messaggio di risposta]\n\n` +
        `Cordiali saluti,\nBalconi Dolciaria`
      );
      window.open(`mailto:${encodeURIComponent(r.email || '')}?subject=${subject}&body=${body}`, '_blank');
    });

    tbody.appendChild(tr);
  }
  if (countEl) countEl.textContent = `${rows.length} richiesta${rows.length === 1 ? '' : 'e'}`;
}

async function confirmSecureRequest(requestId) {
  if (!isAdmin()) return;
  const r = secureRequests.find(x => x.id === requestId);
  if (!r || r.status !== 'pending') return;
  if (state?._dirty) { await showAlert("Salva prima le modifiche al catalogo."); return; }
  if (!await showConfirm("Confermare la richiesta N°" + r.requestNumber + "? Lo stock disponibile verrà scalato.")) return;
  try {
    await catalogueSaveQueue;
    if (state?._dirty) throw new Error("Modifiche non salvate.");
    const { error } = await supabaseClient.rpc('confirm_sampling_v2', {p_request_id: requestId});
    if (error) throw error;
  } catch (error) { await showAlert("Conferma non riuscita: " + error.message); return; }
  const ok = await loadCatalogueOnline();
  const dlg = document.getElementById('commRequestsDlg');
  if (dlg?.open) dlg.close();
  await openCommRequestsDlg();
  await showAlert(ok ? "Richiesta confermata e stock aggiornato." : "Richiesta confermata. Ricaricare il catalogo prima di continuare.");
}

async function confirmCommRequest(requestId) {
  if (!isAdmin()) return;
  const requests = Array.isArray(state?.commercialeRequests) ? state.commercialeRequests : [];
  const r = requests.find(x => x.id === requestId);
  if (!r) return;
  if (r.status === 'confirmed') { await showAlert('Richiesta già confermata.'); return; }

  const productList = (r.items || []).map(it => `${requestItemLabel(it)} ×${it.qty}`).join(', ');
  if (!await showConfirm(`Confermare la richiesta N°${r.requestNumber} di ${r.name}?\n\n${productList}\n\nLo stock verrà scalato automaticamente.`)) return;

  const errors = [];
  for (const item of (r.items || [])) {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) { errors.push(`Prodotto non trovato: ${item.productName}`); continue; }
    const requestedUnits = item.unitMode === 'ct' ? (item.qty * (p.ctSize || 1)) : item.qty;
    const availableLots = normalizeLots((p.lots || []).filter(l => !l.ordered)).sort((a,b) => a.expiry.localeCompare(b.expiry));
    const totalAvail = availableLots.reduce((s,l) => s + l.qty, 0);
    if (totalAvail < requestedUnits) {
      errors.push(`${p.name}: richiesti ${requestedUnits}, disponibili ${totalAvail}`);
    }
  }
  if (errors.length) {
    await showAlert('⚠ Stock insufficiente per confermare:\n\n' + errors.join('\n') + '\n\nLa richiesta non è stata confermata.');
    return;
  }

  // Scale stock FIFO — opera direttamente sui lotti originali in p.lots
  // Registra anche i lotti prelevati per includerli nel PDF
  const itemsWithLots = [];
  for (const item of (r.items || [])) {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) continue;
    let remaining = item.unitMode === 'ct' ? (item.qty * (p.ctSize || 1)) : item.qty;
    const availLotKeys = normalizeLots((p.lots || []).filter(l => !l.ordered))
      .sort((a, b) => a.expiry.localeCompare(b.expiry))
      .map(l => l.expiry);
    const lotsUsed = [];
    for (const expiry of availLotKeys) {
      if (remaining <= 0) break;
      const lot = p.lots.find(l => !l.ordered && l.expiry === expiry);
      if (!lot) continue;
      const take = Math.min(lot.qty, remaining);
      lotsUsed.push({ expiry, units: take });
      lot.qty -= take;
      remaining -= take;
    }
    p.lots = (p.lots || []).filter(l => l.qty > 0 || l.ordered);
    itemsWithLots.push({ ...item, lotsUsed });
  }

  // Mark as confirmed
  r.status = 'confirmed';
  r.confirmedAt = new Date().toISOString();

  // Genera nuovo PDF con i lotti assegnati
  try {
    const jspdfNs = window.jspdf;
    if (jspdfNs?.jsPDF) {
      const doc = new jspdfNs.jsPDF();
      let y = 18;

      // Header
      doc.setFillColor(19, 25, 33);
      doc.rect(0, 0, 210, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16); doc.setFont(undefined, 'bold');
      doc.text('Richiesta Campionatura — Balconi Dolciaria', 14, 12);
      doc.setFontSize(10); doc.setFont(undefined, 'normal');
      doc.text(`N° ${r.requestNumber}  |  Confermata il: ${new Date().toLocaleDateString('it-IT')}`, 14, 21);
      doc.setTextColor(0, 0, 0); y = 38;

      // Dettagli
      doc.setFontSize(12); doc.setFont(undefined, 'bold');
      doc.text('Dettagli Richiesta', 14, y); y += 6;
      doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;
      doc.setFontSize(10); doc.setFont(undefined, 'normal');
      for (const [label, val] of [
        ['Nome Commerciale',         r.name        || '—'],
        ['Email',                    r.email       || '—'],
        ['Riferimento / Cliente',    r.reference   || '—'],
        ['Destinazione',             r.destination || '—'],
        ['Indirizzo',                r.address     || '—'],
        ['Campionatura richiesta per il', r.deliveryDate || '—'],
        ...(r.notes ? [['Note', r.notes]] : []),
      ]) {
        doc.setFont(undefined, 'bold'); doc.text(`${label}:`, 14, y);
        doc.setFont(undefined, 'normal');
        const lines = doc.splitTextToSize(String(val), 110);
        doc.text(lines, 75, y);
        y += 6 * lines.length;
      }
      y += 4;

      // Tabella prodotti con lotti
      doc.setFontSize(12); doc.setFont(undefined, 'bold');
      doc.text('Prodotti Assegnati', 14, y); y += 6;
      doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;

      // Header tabella
      doc.setFillColor(240, 242, 242); doc.rect(14, y - 3, 182, 8, 'F');
      doc.setFontSize(10); doc.setFont(undefined, 'bold');
      doc.text('#',        16,  y + 3);
      doc.text('Prodotto', 24,  y + 3);
      doc.text('Lotto',    110, y + 3);
      doc.text('Qty',      152, y + 3);
      doc.text('Modalità', 165, y + 3);
      y += 10;

      doc.setFont(undefined, 'normal');
      let rowIdx = 0;
      for (const item of itemsWithLots) {
        const lots = item.lotsUsed || [];
        const lotStr = lots.length
          ? lots.map(l => `${l.expiry} (${l.units} u.)`).join(', ')
          : '—';
        if (y > 275) { doc.addPage(); y = 16; }
        const bg = rowIdx % 2 === 0 ? [255, 255, 255] : [248, 250, 250];
        doc.setFillColor(...bg); doc.rect(14, y - 4, 182, 8, 'F');
        doc.text(String(rowIdx + 1),                       16,  y + 1);
        doc.text(item.productName.substring(0, 38),        24,  y + 1);
        const lotLines = doc.splitTextToSize(lotStr, 38);
        doc.text(lotLines,                                 110, y + 1);
        doc.text(String(item.qty),                         154, y + 1);
        doc.text(item.unitMode === 'ct' ? 'CT' : 'unità', 165, y + 1);
        y += 8 * lotLines.length;
        rowIdx++;
      }

      const newPdfFileName = `campionatura_N${r.requestNumber}_confermata_${new Date().toISOString().slice(0,10)}.pdf`;
      r.pdfBase64   = doc.output('datauristring').split(',')[1];
      r.pdfFileName = newPdfFileName;
      doc.save(newPdfFileName); // scarica automaticamente il PDF con i lotti
    }
  } catch(pdfErr) { console.warn('PDF generation failed:', pdfErr); }

  setDirty(true);
  render();
  // Persist to Supabase
  try {
    catalogueEditVersion++;
    await persistCatalogue();
  } catch (error) {
    showSaveFailure(error);
    await showAlert("Save failed: " + error.message);
    renderCommRequests();
    return;
  }

  await showAlert(`✅ Richiesta N°${r.requestNumber} confermata!\nLo stock è stato scalato.`);
  renderCommRequests();
}

async function deleteCommRequest(requestId) {
  if (!isAdmin()) return;
  const requests = Array.isArray(state?.commercialeRequests) ? state.commercialeRequests : [];
  const r = requests.find(x => x.id === requestId);
  if (!r) return;
  if (!await showConfirm(`Eliminare la richiesta N°${r.requestNumber} di ${r.name}?\n\nQuesta azione è irreversibile.`)) return;

  state.commercialeRequests = state.commercialeRequests.filter(x => x.id !== requestId);

  try {
    catalogueEditVersion++;
    await persistCatalogue();
  } catch (error) {
    showSaveFailure(error);
    await showAlert("Save failed: " + error.message);
    renderCommRequests();
    return;
  }

  renderCommRequests();
}
/* ============================================================ */

async function deleteShipment(id) {
  if (!isAdmin()) return;
  if (!await showConfirm('Delete this shipment record?')) return;
  const shipment = normalizeShipmentRecords(state.shipments).find(x => x.id === id);
  if (shipment) {
    const restoreStock = await showConfirm('Vuoi aggiornare lo stock?\n\nSì = i prodotti della spedizione vengono rimessi in stock.\nNo = la spedizione viene cancellata senza modifiche allo stock.');
    if (restoreStock) restoreShipmentToStock(shipment);
  }
  state.shipments = normalizeShipmentRecords(state.shipments).filter(x => x.id !== id);
  setDirty(true); renderShipmentHistory();
}

function restoreShipmentToStock(shipment) {
  for (const item of (shipment?.items || [])) {
    const p = state.products.find(x => x.id === item.productId); if (!p) continue;
    p.lots = normalizeLots(p.lots || []);
    let lot = p.lots.find(l => !l.ordered && getLotKey(l.expiry) === getLotKey(item.lotExpiry));
    if (!lot) { lot = { expiry: item.lotExpiry || '', qty: 0, ordered: false }; p.lots.push(lot); }
    lot.qty = Math.max(0, Math.trunc(Number(lot.qty)||0)) + Math.max(0, Math.trunc(Number(item.unitsQty)||0));
    p.lots = normalizeLots(p.lots);
  }
}

function loadShipmentIntoCart(shipment) {
  shipmentCart = (shipment?.items || []).map(it => ({ id: uid("cart"), productId: it.productId, productName: it.productName, customRequest: customRequestText(it), lotExpiry: it.lotExpiry || '', unitMode: it.unitMode === "ct" ? "ct" : "units", qty: Math.max(1, Math.trunc(Number(it.qty)||1)) }));
  if (els.cartShipDate) els.cartShipDate.value = formatDateDMY(shipment?.date || todayISO());
  if (els.cartDestination) els.cartDestination.value = shipment?.destination || '';
  if (els.cartRecipient) els.cartRecipient.value = shipment?.recipient || '';
  if (els.cartReference) els.cartReference.value = shipment?.reference || '';
  if (els.cartNotes) els.cartNotes.value = shipment?.notes || '';
  if (els.cartCampionatura) els.cartCampionatura.value = shipment?.campionatura || '';
  renderShipmentCart();
}

async function editShipment(id) {
  if (!isAdmin()) return;
  const shipment = normalizeShipmentRecords(state.shipments).find(x => x.id === id);
  if (!shipment) return;
  if (!await showConfirm('Load this shipment back into the cart for editing?')) return;
  const restoreStock = await showConfirm('Vuoi aggiornare lo stock?\n\nSì = i prodotti della spedizione vengono rimessi in stock.\nNo = la spedizione viene caricata nel carrello senza modifiche allo stock.');
  if (restoreStock) restoreShipmentToStock(shipment);
  state.shipments = normalizeShipmentRecords(state.shipments).filter(x => x.id !== id);
  loadShipmentIntoCart(shipment);
  setDirty(true); render(); renderShipmentHistory();
  els.shipHistDlg?.close();
  document.querySelector('.cart-sidebar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function exportShipmentFromHistory(id, kind = 'pdf') {
  const shipment = normalizeShipmentRecords(state.shipments).find(x => x.id === id);
  if (!shipment) return;
  if (kind === 'pdf') exportShipmentDraftPDF(shipment);
  else if (kind === 'excel') exportShipmentDraftExcel(shipment);
  else if (kind === 'dhl') exportDHLList(shipment);
}

/* Import catalogue from Excel */
async function importCatalogueFromExcel(file) {
  if (!isAdmin()) { await showAlert("Admin login required to import."); return; }
  if (typeof XLSX === 'undefined') { await showAlert('Excel library not loaded.'); return; }
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const wb = XLSX.read(e.target.result, { type: 'binary' });

      // ---- Products sheet ----
      const prodSheet = wb.Sheets['Products'];
      if (!prodSheet) { await showAlert('Sheet "Products" not found.\nUpload the file exported by "Export Excel".'); return; }
      const prodRows = XLSX.utils.sheet_to_json(prodSheet);
      if (!prodRows.length) { await showAlert('No product rows found in sheet "Products".'); return; }

      let imported = 0, updated = 0;
      for (const row of prodRows) {
        const name = (row['Product'] || '').trim();
        if (!name) continue;
        const catNames = (row['Categories'] || '').split(',').map(s => s.trim()).filter(Boolean);
        const categoryIds = catNames.map(n => {
          let cat = state.categories.find(c => c.name === n);
          if (!cat) { cat = { id: uid('cat'), name: n }; state.categories.push(cat); }
          return cat.id;
        });
        let p = state.products.find(x => x.name === name);
        if (p) {
          if (categoryIds.length) p.categoryIds = categoryIds;
          if (row['CTSize'] !== undefined && row['CTSize'] !== '') p.ctSize = parseInt(row['CTSize']) || null;
          if (row['CustomsCode']) p.customsCode = String(row['CustomsCode']).trim();
          if (row['UnitWeightKg'] !== undefined && row['UnitWeightKg'] !== '') p.unitWeightKg = Number(row['UnitWeightKg']) || '';
          if (row['Position'] !== undefined) p.position = String(row['Position'] || '').trim();
          if (row['Image']) p.imageFileName = String(row['Image']).trim();
          if (row['Wordings'] !== undefined) p.wordings = row['Wordings'] ? String(row['Wordings']).split('|').map(s=>s.trim()).filter(Boolean) : p.wordings;
          if (row['Codes'] !== undefined) p.codes = row['Codes'] ? String(row['Codes']).split('|').map(s=>s.trim()).filter(Boolean) : p.codes;
          if (row['Notes'] !== undefined) p.notes = String(row['Notes'] || '').trim();
          updated++;
        } else {
          state.products.push({
            id: uid('prod'), name, categoryIds,
            ctSize: parseInt(row['CTSize']) || null,
            customsCode: String(row['CustomsCode'] || '').trim(),
            unitWeightKg: Number(row['UnitWeightKg'] || 0) || '',
            position: String(row['Position'] || '').trim(),
            imageFileName: String(row['Image'] || '').trim(),
            wordings: row['Wordings'] ? String(row['Wordings']).split('|').map(s=>s.trim()).filter(Boolean) : [],
            codes: row['Codes'] ? String(row['Codes']).split('|').map(s=>s.trim()).filter(Boolean) : [],
            notes: String(row['Notes'] || '').trim(),
            lots: []
          });
          imported++;
        }
      }

      // ---- Lots sheet: replace stock lots from Excel ----
      const lotsSheet = wb.Sheets['Lots'];
      let lotsUpdated = 0;
      if (lotsSheet) {
        const lotRows = XLSX.utils.sheet_to_json(lotsSheet);
        // Group lot rows by product name
        const lotsByProduct = {};
        for (const row of lotRows) {
          const pname = (row['Product'] || '').trim();
          if (!pname) continue;
          if (!lotsByProduct[pname]) lotsByProduct[pname] = [];
          lotsByProduct[pname].push(row);
        }
        for (const [pname, lots] of Object.entries(lotsByProduct)) {
          const p = state.products.find(x => x.name === pname);
          if (!p) continue;
          // Replace non-ordered lots with those from the sheet; keep ordered lots
          const orderedLots = (p.lots || []).filter(l => l.ordered);
          const newLots = lots.map(row => {
            const expiryRaw = String(row['Expiry'] || '').trim();
            const expiry = expiryRaw === 'Unknown' ? '__unknown__' : expiryRaw;
            const qty = Math.max(0, Math.trunc(Number(row['Qty']) || 0));
            const ordered = String(row['Ordered'] || '').trim().toLowerCase() === 'yes';
            return { expiry, qty, ordered };
          }).filter(l => l.qty > 0 && !l.ordered); // only real stock lots
          p.lots = normalizeLots([...orderedLots, ...newLots]);
          lotsUpdated++;
        }
      }

      setDirty(true); render();
      const lotsMsg = lotsSheet ? `, stock aggiornato per ${lotsUpdated} prodotti` : ' (foglio Lots non trovato, stock non modificato)';
      await showAlert(`✅ Import completato!\n${imported} prodotti aggiunti, ${updated} prodotti aggiornati${lotsMsg}.`);
    } catch(err) {
      await showAlert('Errore durante l\'import: ' + (err ? (err.message || String(err)) : 'errore sconosciuto'));
    }
  };
  reader.readAsBinaryString(file);
}


/* Excel export */
async function exportCatalogueExcel() {
  if (!isAdmin()) { await showAlert("Login come admin richiesto per esportare."); return; }
  if (!state) return;
  if (typeof XLSX === 'undefined') { await showAlert('Excel library not loaded.'); return; }
  const wb = XLSX.utils.book_new();
  const products = (state.products || []).slice().sort((a,b) => a.name.localeCompare(b.name)).map(p => ({
    Product: p.name, Categories: (p.categoryIds || []).map(id => state.categories.find(c => c.id === id)?.name).filter(Boolean).join(', '),
    Stock: totalStock(p), AvailableStock: availableStock(p), CTSize: p.ctSize || '', CustomsCode: p.customsCode || '',
    UnitWeightKg: p.unitWeightKg || '', Position: p.position || '', Image: p.imageFileName || '', Wordings: (p.wordings || []).join(' | '), Codes: (p.codes || []).join(' | '), Notes: p.notes || ''
  }));
  const lots = [];
  for (const p of (state.products || [])) for (const l of normalizeLots(p.lots || [])) lots.push({ Product: p.name, Expiry: l.expiry === '__unknown__' ? 'Unknown' : l.expiry, Qty: l.qty, Ordered: l.ordered ? 'Yes' : 'No', Status: l.ordered ? 'Ordered' : lotStatus(l.expiry) });
  const shipments = [];
  for (const s of normalizeShipmentRecords(state.shipments)) for (const it of s.items) shipments.push({ Date: s.date, ShipmentID: s.id, Product: it.productName, CustomRequest: customRequestText(it), Lot: it.lotExpiry === '__unknown__' ? 'Unknown' : it.lotExpiry, Mode: it.unitMode, Qty: it.qty, UnitsQty: it.unitsQty, Destination: s.destination, Recipient: s.recipient, Reference: s.reference, Notes: s.notes, Campionatura: s.campionatura || '' });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(products.length ? products : [{Info:'No products'}]), 'Products');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lots.length ? lots : [{Info:'No lots'}]), 'Lots');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(shipments.length ? shipments : [{Info:'No shipments'}]), 'Shipments');
  XLSX.writeFile(wb, `campionature_${todayISO()}.xlsx`);
}

async function exportShipmentDraftExcel(draft) {
  if (!draft || !draft.items?.length) { await showAlert("Cart is empty."); return; }
  if (typeof XLSX === 'undefined') { await showAlert('Excel library not loaded.'); return; }
  const wb = XLSX.utils.book_new();
  const rows = draft.items.map(it => ({ ShipmentID: draft.id, Date: draft.date, Product: it.productName, CustomRequest: customRequestText(it), Lot: it.lotExpiry === '__unknown__' ? 'Unknown' : it.lotExpiry, Mode: it.unitMode, Qty: it.qty, UnitsQty: it.unitsQty, Destination: draft.destination, Recipient: draft.recipient, Reference: draft.reference, Notes: draft.notes, Campionatura: draft.campionatura || '' }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Shipment');
  XLSX.writeFile(wb, `${draft.id}.xlsx`);
}

async function exportShipmentDraftPDF(draft) {
  if (!draft || !draft.items?.length) { await showAlert("Cart is empty."); return; }
  const jspdfNs = window.jspdf;
  if (!jspdfNs?.jsPDF) { await showAlert("PDF library not loaded."); return; }
  const doc = new jspdfNs.jsPDF();
  let y = 18;

  // Header bar
  doc.setFillColor(19, 25, 33);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16); doc.setFont(undefined, 'bold');
  doc.text('Campionatura — Balconi Dolciaria', 14, 12);
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  doc.text(`ID: ${draft.id}  |  Data: ${draft.date || new Date().toLocaleDateString('it-IT')}`, 14, 21);
  doc.setTextColor(0, 0, 0); y = 38;

  // Details section
  doc.setFontSize(12); doc.setFont(undefined, 'bold');
  doc.text('Dettagli Spedizione', 14, y); y += 6;
  doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  const details = [
    ['Destinazione',    draft.destination || '—'],
    ['Destinatario',    draft.recipient   || '—'],
    ['Riferimento',     draft.reference   || '—'],
    ['Note',            draft.notes       || '—'],
    ['N° campionatura', draft.campionatura || '—'],
  ];
  for (const [label, val] of details) {
    doc.setFont(undefined, 'bold'); doc.text(`${label}:`, 14, y);
    doc.setFont(undefined, 'normal'); doc.text(String(val), 62, y);
    y += 6;
  }
  y += 4;

  // Products table
  doc.setFontSize(12); doc.setFont(undefined, 'bold');
  doc.text('Prodotti', 14, y); y += 6;
  doc.setDrawColor(200, 200, 200); doc.line(14, y, 196, y); y += 5;

  // Table header
  doc.setFillColor(240, 242, 242); doc.rect(14, y - 3, 182, 8, 'F');
  doc.setFontSize(10); doc.setFont(undefined, 'bold');
  doc.text('#',        16,  y + 3);
  doc.text('Prodotto', 24,  y + 3);
  doc.text('Lotto',    112, y + 3);
  doc.text('Qty',      148, y + 3);
  doc.text('Modalità', 163, y + 3);
  doc.text('Unità',    185, y + 3);
  y += 10;

  doc.setFont(undefined, 'normal');
  draft.items.forEach((it, i) => {
    if (y > 275) { doc.addPage(); y = 16; }
    const bg = i % 2 === 0 ? [255, 255, 255] : [248, 250, 250];
    doc.setFillColor(...bg); doc.rect(14, y - 4, 182, 8, 'F');
    const lot = it.lotExpiry === '__unknown__' ? 'N/D' : (it.lotExpiry || '—');
    doc.text(String(i + 1),                     16,  y + 1);
    doc.text(it.productName.substring(0, 40),   24,  y + 1);
    doc.text(lot,                               112, y + 1);
    doc.text(String(it.qty),                    150, y + 1);
    doc.text(it.unitMode === 'ct' ? 'CT' : 'u.',163, y + 1);
    doc.text(String(it.unitsQty || '—'),        185, y + 1);
    y += 8;
    y = writeCustomRequestPDF(doc,it,y);
  });

  doc.save(`${draft.id}.pdf`);
}

async function exportDHLList(draft) {
  if (!draft || !draft.items?.length) { await showAlert("Cart is empty."); return; }
  const text = draft.items.map(it => [`${it.customsCode || 'missing'}`, `BALCONI [${it.productName}]`, `[${it.unitWeightKg || 'missing'}]`].join('\n')).join('\n\n');
  const blob = new Blob([text], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = `${draft.id}_DHL_List.txt`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

/* Misc helpers */
function escapeHtml(s) { return String(s || '').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }

function calculateCTs(p) {
  let full = 0, partial = 0;
  if (!p.ctSize || p.ctSize <= 0) return { full, partial };
  (p.lots || []).forEach(l => { const q = parseInt(l.qty) || 0; if (q <= 0) return; full += Math.floor(q / p.ctSize); if (q % p.ctSize > 0) partial += 1; });
  return { full, partial };
}

function createCtPill(count, type) {
  const span = document.createElement("span");
  span.className = `ct-pill ${type === 'full' ? 'ct-pill-full' : 'ct-pill-partial'}`;
  span.textContent = `${count} CT`; return span;
}

function inferCustomsCodeForProduct(p, categories = []) {
  const names = [p?.name || '', ...(Array.isArray(p?.categoryIds) ? p.categoryIds.map(id => categories.find(c => c.id === id)?.name || '') : [])].join(' ').toLowerCase();
  if (names.includes('wafer')) return '19053219';
  if (names.includes('biscotti') || names.includes('biscuit')) return '19053119';
  if (names.includes('savoiardi')) return '19059080';
  return '19059070';
}

function sanitizeFileName(name) { return (name || "").trim().replace(/[\\/:*?\"<>|]+/g, "_") || "image"; }
function splitBaseExt(name) { const n = name || ""; const i = n.lastIndexOf("."); if (i <= 0) return { base: n, ext: "" }; return { base: n.slice(0, i), ext: n.slice(i) }; }

/* ===================== SUPABASE STORAGE IMAGE UPLOAD ===================== */
// Il bucket si chiama "media" — crealo su Supabase Dashboard → Storage → New bucket
// Imposta il bucket come PUBLIC e aggiungi questa policy RLS per l'upload:
//   INSERT: (auth.role() = 'authenticated')

async function uploadImageToSupabase(file) {
  if (!supabaseClient) throw new Error("Supabase non inizializzato.");

  const sanitized = sanitizeFileName(file.name || "image");
  const { base, ext } = splitBaseExt(sanitized);

  // Aggiunge timestamp per evitare collisioni senza chiedere nulla all'utente
  const fileName = `${base}_${Date.now()}${ext}`;

  const { data, error } = await supabaseClient
    .storage
    .from("media")
    .upload(fileName, file, { upsert: false, contentType: file.type || "image/jpeg" });

  if (error) throw new Error(error.message || "Upload Supabase fallito.");

  // Restituisce l'URL pubblico completo
  const { data: urlData } = supabaseClient.storage.from("media").getPublicUrl(fileName);
  return { fileName, publicUrl: urlData.publicUrl };
}
/* ======================================================================== */

async function copyPickedImageToMedia(file) {
  if (!fs.folderHandle) throw new Error("Folder mode not enabled.");
  const mediaDir = await fs.folderHandle.getDirectoryHandle("media", { create: true });
  const original = sanitizeFileName(file.name || "image");
  const { base, ext } = splitBaseExt(original);
  let candidate = `${base}${ext}`;
  for (let n = 1; n < 500; n++) {
    try { await mediaDir.getFileHandle(candidate, { create: false }); candidate = `${base}_${n}${ext}`; } catch { break; }
  }
  const outHandle = await mediaDir.getFileHandle(candidate, { create: true });
  const writable = await outHandle.createWritable();
  await writable.write(await file.arrayBuffer()); await writable.close();
  return candidate;
}

/* ===================== BOOTSTRAP ===================== */
(async function bootstrap() {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire, {once:true});
  else wire();
  await initSupabase();
  refreshAuthUI();
  const ok = await loadCatalogueOnline();
  if (!ok) {
    try {
      const res = await fetch('catalogue.json');
      if (!res.ok) throw new Error('catalogue.json not found');
      const obj = await res.json();
      validateAndNormalize(obj); state = obj; loadedFileName = 'catalogue.json';
      setEnabled(true); setDirty(false); render(); refreshAuthUI();
      if (els.fileNote) els.fileNote.textContent = "📂 catalogue.json (local)";
    } catch (e) { console.warn('Fallback catalogue load failed', e); if (els.fileNote) els.fileNote.textContent = "⚠ No catalogue loaded"; }
  }
  window.sb = supabaseClient;
})();
