# Complete app.js Implementation

## All 19 Missing Functions - Copy and Paste Ready

Add these functions to your js/app.js file after the existing code:

```javascript
// ═══════════════════════════════════════════════════════════
// MISSING FUNCTIONS IMPLEMENTATION - ADD TO js/app.js
// ═══════════════════════════════════════════════════════════

// ──── FUNCTION 1-3: RENDER FUNCTIONS ────
function renderDropdowns(stats) {
  const ownerSelect = document.getElementById("add-owner");
  if (ownerSelect) {
    const owners = Object.keys(stats.ownerCounts || {});
    const defaultOwners = owners.length > 0 ? owners : ["Unassigned", "Charan", "Team A"];
    ownerSelect.innerHTML = '<option value="">Select Owner</option>' + 
      defaultOwners.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
  }
  
  const editOwnerSelect = document.getElementById("edit-owner");
  if (editOwnerSelect) {
    const owners = Object.keys(stats.ownerCounts || {});
    const defaultOwners = owners.length > 0 ? owners : ["Unassigned", "Charan", "Team A"];
    editOwnerSelect.innerHTML = defaultOwners.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
  }
  
  const filterOwnerSelect = document.getElementById("filter-owner");
  if (filterOwnerSelect) {
    const owners = Object.keys(stats.ownerCounts || {});
    filterOwnerSelect.innerHTML = '<option value="all">All Owners</option>' + 
      owners.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
  }
}

function renderReports(stats) {
  const rptOwners = document.getElementById("rpt-owners");
  if (rptOwners) {
    let html = "";
    Object.keys(stats.ownerCounts || {}).forEach(owner => {
      html += `<div class="rpt-card"><h4>${esc(owner)}</h4><div class="rpt-num">${stats.ownerCounts[owner]}</div></div>`;
    });
    rptOwners.innerHTML = html || '<p style="text-align:center;color:#9ca3af;padding:20px">No data</p>';
  }
  
  const rptStatuses = document.getElementById("rpt-statuses");
  if (rptStatuses) {
    let html = "";
    Object.keys(stats.statusCounts || {}).forEach(status => {
      html += `<div class="rpt-card"><h4>${esc(status)}</h4><div class="rpt-num">${stats.statusCounts[status]}</div></div>`;
    });
    rptStatuses.innerHTML = html || '<p style="text-align:center;color:#9ca3af;padding:20px">No data</p>';
  }
  
  const rptCross = document.getElementById("rpt-cross");
  if (rptCross) {
    const owners = Object.keys(stats.ownerCounts || {});
    const statuses = Object.keys(stats.statusCounts || {});
    if (owners.length > 0 && statuses.length > 0) {
      let html = '<tr><th>Owner</th>' + statuses.map(s => `<th>${esc(s)}</th>`).join("") + '</tr>';
      owners.forEach(owner => {
        html += `<tr><td>${esc(owner)}</td>`;
        statuses.forEach(status => {
          const count = (stats.ownerStatusCounts[owner] && stats.ownerStatusCounts[owner][status]) || 0;
          html += `<td>${count}</td>`;
        });
        html += '</tr>';
      });
      rptCross.innerHTML = html;
    } else {
      rptCross.innerHTML = '<tr><td style="text-align:center;color:#9ca3af;padding:20px">No data</td></tr>';
    }
  }
}

function updateSyncLabels() {
  const leadsSync = document.getElementById("leads-sync-text");
  if (leadsSync && lastSyncTime) {
    const diff = Date.now() - lastSyncTime.getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) leadsSync.textContent = "LAST SYNC: JUST NOW";
    else if (m < 60) leadsSync.textContent = `LAST SYNC: ${m}M AGO`;
    else leadsSync.textContent = `LAST SYNC: ${Math.floor(m / 60)}H AGO`;
  }
  
  const homeSync = document.getElementById("home-sync-text");
  if (homeSync && lastSyncTime) {
    const diff = Date.now() - lastSyncTime.getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) homeSync.textContent = "UPDATED JUST NOW";
    else if (m < 60) homeSync.textContent = `UPDATED ${m}M AGO`;
    else homeSync.textContent = `UPDATED ${Math.floor(m / 60)}H AGO`;
  }
}

// ──── FUNCTION 4-7: STATUS SHEET ────
function openStatusSheet(leadId) {
  selectedLeadId = leadId;
  const lead = allLeads.find(l => l.leadId === leadId);
  if (!lead) return;
  
  document.getElementById("bs-avatar").textContent = initials(lead.name);
  document.getElementById("bs-name").textContent = lead.name;
  document.getElementById("bs-cur").textContent = lead.status || "New";
  document.getElementById("bs-notes").value = "";
  
  document.querySelectorAll(".st-card").forEach(c => c.classList.remove("sel"));
  
  show("bs-overlay");
  show("bs-status");
}

function closeStatusSheet() {
  hide("bs-overlay");
  hide("bs-status");
  selectedNewStatus = null;
}

function pickStatus(el) {
  document.querySelectorAll(".st-card").forEach(c => c.classList.remove("sel"));
  el.classList.add("sel");
  selectedNewStatus = el.getAttribute("data-st");
}

async function confirmStatusUpdate() {
  if (!selectedLeadId || !selectedNewStatus) {
    showToast("Please select a status", true);
    return;
  }
  
  const notes = document.getElementById("bs-notes").value.trim();
  const lead = allLeads.find(l => l.leadId === selectedLeadId);
  if (!lead) return;
  
  const oldStatus = lead.status;
  lead.status = selectedNewStatus;
  lead.updatedAt = new Date().toISOString();
  
  if (API_URL) {
    showToast("Updating status...");
    const res = await apiPost({
      action: "updateStatus",
      leadId: selectedLeadId,
      status: selectedNewStatus,
      notes: notes
    });
    if (!res || !res.success) {
      showToast("Failed to update status", true);
      lead.status = oldStatus;
      return;
    }
  }
  
  showToast(`Status updated to ${selectedNewStatus}`);
  closeStatusSheet();
  renderAll();
  if (document.getElementById("page-lead-detail").classList.contains("active")) {
    openLeadDetail(selectedLeadId);
  }
}

// ──── FUNCTION 8-11: EDIT SHEET ────
function openEditSheet(leadId) {
  editLeadId = leadId;
  const lead = allLeads.find(l => l.leadId === leadId);
  if (!lead) return;
  
  document.getElementById("edit-name").value = lead.name || "";
  document.getElementById("edit-phone").value = lead.phone || "";
  document.getElementById("edit-owner").value = lead.owner || "";
  
  show("edit-overlay");
  show("bs-edit");
}

function closeEditSheet() {
  hide("edit-overlay");
  hide("bs-edit");
  editLeadId = null;
}

async function confirmEdit() {
  if (!editLeadId) return;
  
  const name = document.getElementById("edit-name").value.trim();
  const phone = document.getElementById("edit-phone").value.trim();
  const owner = document.getElementById("edit-owner").value;
  
  if (!name || !phone) {
    showToast("Name and phone are required", true);
    return;
  }
  
  if (API_URL) {
    showToast("Saving changes...");
    const res = await apiPost({
      action: "editLead",
      leadId: editLeadId,
      name: name,
      phone: phone,
      owner: owner
    });
    if (!res || !res.success) {
      showToast("Failed to save changes", true);
      return;
    }
  }
  
  const lead = allLeads.find(l => l.leadId === editLeadId);
  if (lead) {
    lead.name = name;
    lead.phone = phone;
    lead.owner = owner;
    lead.updatedAt = new Date().toISOString();
  }
  
  showToast("Lead updated successfully");
  closeEditSheet();
  renderAll();
  if (document.getElementById("page-lead-detail").classList.contains("active")) {
    openLeadDetail(editLeadId);
  }
}

async function confirmDelete() {
  if (!editLeadId) return;
  if (!confirm("Are you sure you want to delete this lead? This action cannot be undone.")) return;
  
  if (API_URL) {
    showToast("Deleting lead...");
    const res = await apiPost({
      action: "deleteLead",
      leadId: editLeadId
    });
    if (!res || !res.success) {
      showToast("Failed to delete lead", true);
      return;
    }
  }
  
  allLeads = allLeads.filter(l => l.leadId !== editLeadId);
  showToast("Lead deleted successfully");
  closeEditSheet();
  renderAll();
  switchTab('leads');
}

// ──── FUNCTION 12-14: FILTER SHEET ────
function openFilterSheet() {
  show("filter-overlay");
  show("bs-filter");
}

function closeFilterSheet() {
  hide("filter-overlay");
  hide("bs-filter");
  renderLeadsList();
}

function setStatusFilter(status, el) {
  currentStatusFilter = status;
  const pills = document.getElementById("status-pills");
  if (pills) {
    pills.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  }
  if (el) el.classList.add("active");
  renderLeadsList();
}

// ──── FUNCTION 15: ADD LEAD ────
async function submitAddLead() {
  const name = document.getElementById("add-name").value.trim();
  const phone = document.getElementById("add-phone").value.trim();
  const email = document.getElementById("add-email").value.trim();
  const owner = document.getElementById("add-owner").value;
  
  if (!name || !phone) {
    showToast("Name and phone are required", true);
    return;
  }
  
  if (!owner) {
    showToast("Please select an owner", true);
    return;
  }
  
  const payload = {
    action: "addLead",
    name: name,
    phone: phone,
    email: email,
    owner: owner,
    status: "New"
  };
  
  if (API_URL) {
    showToast("Adding lead...");
    const res = await apiPost(payload);
    if (res && res.success) {
      showToast("Lead added successfully");
      document.getElementById("add-name").value = "";
      document.getElementById("add-phone").value = "";
      document.getElementById("add-email").value = "";
      await refreshData();
      switchTab('leads');
    } else {
      showToast((res && (res.error || res.message)) || "Failed to add lead", true);
    }
  } else {
    const now = new Date().toISOString();
    allLeads.push({
      leadId: genLocalLeadId(),
      name: name,
      phone: phone,
      email: email,
      owner: owner,
      status: "New",
      actionLog: "Created on " + now,
      createdAt: now,
      updatedAt: now
    });
    showToast("Lead added (local mode)");
    renderAll();
    switchTab('leads');
  }
}

// ──── FUNCTION 16: LEAD DETAIL ────
function openLeadDetail(leadId) {
  selectedLeadId = leadId;
  const lead = allLeads.find(l => l.leadId === leadId);
  if (!lead) return;
  
  document.getElementById("detail-avatar").textContent = initials(lead.name);
  document.getElementById("detail-name").textContent = lead.name;
  document.getElementById("detail-phone").textContent = lead.phone;
  
  const emailEl = document.getElementById("detail-email");
  if (lead.email) {
    emailEl.textContent = lead.email;
    emailEl.style.display = "block";
  } else {
    emailEl.style.display = "none";
  }
  
  const websiteEl = document.getElementById("detail-website");
  if (lead.website) {
    websiteEl.innerHTML = `<a href="${esc(lead.website)}" target="_blank">${esc(lead.website)}</a>`;
    websiteEl.style.display = "block";
  } else {
    websiteEl.style.display = "none";
  }
  
  const campaignEl = document.getElementById("detail-campaign");
  if (lead.campaign) {
    campaignEl.textContent = "Campaign: " + lead.campaign;
    campaignEl.style.display = "block";
  } else {
    campaignEl.style.display = "none";
  }
  
  document.getElementById("detail-status-badge").textContent = (lead.status || "NEW").toUpperCase();
  document.getElementById("detail-status-badge").className = "badge " + badgeCls(lead.status);
  
  const callCount = (leadCallHistory[leadId] || []).length;
  const msgCount = (leadWhatsAppHistory[leadId] || []).length;
  document.getElementById("call-count-badge").textContent = callCount;
  document.getElementById("whatsapp-count-badge").textContent = msgCount;
  
  document.getElementById("lead-notes").value = leadNotes[leadId] || "";
  
  renderCallHistory(leadId);
  renderWhatsAppHistory(leadId);
  renderStatusHistory(leadId);
  
  switchTab('lead-detail');
}

// ──── FUNCTION 17-19: HISTORY RENDERS ────
function renderCallHistory(leadId) {
  const list = document.getElementById("call-history-list");
  if (!list) return;
  const history = leadCallHistory[leadId] || [];
  if (history.length === 0) {
    list.innerHTML = '<p class="empty-text">No calls yet</p>';
    return;
  }
  list.innerHTML = history.slice().reverse().map((call, idx) => {
    return `<div class="history-item call-log">
      <h5>Call - ${call.duration || 0} minutes</h5>
      <p>${esc(call.notes || "No notes")}</p>
      <p class="time">${new Date(call.date).toLocaleDateString()} ${new Date(call.date).toLocaleTimeString()}</p>
    </div>`;
  }).join("");
}

function renderWhatsAppHistory(leadId) {
  const list = document.getElementById("whatsapp-history-list");
  if (!list) return;
  const history = leadWhatsAppHistory[leadId] || [];
  if (history.length === 0) {
    list.innerHTML = '<p class="empty-text">No WhatsApp interactions yet</p>';
    return;
  }
  const typeLabels = { sent:"Message Sent", received:"Message Received", call:"Audio Call", video:"Video Call" };
  list.innerHTML = history.slice().reverse().map((msg, idx) => {
    return `<div class="history-item whatsapp-log">
      <h5>${typeLabels[msg.type] || msg.type}</h5>
      <p>${esc(msg.notes || "No summary")}</p>
      <p class="time">${new Date(msg.date).toLocaleDateString()} ${new Date(msg.date).toLocaleTimeString()}</p>
    </div>`;
  }).join("");
}

function renderStatusHistory(leadId) {
  const list = document.getElementById("status-history-list");
  if (!list) return;
  const lead = allLeads.find(l => l.leadId === leadId);
  if (!lead || !lead.actionLog) {
    list.innerHTML = '<p class="empty-text">No status changes yet</p>';
    return;
  }
  const logs = lead.actionLog.split("|").map(l => l.trim()).filter(l => l);
  list.innerHTML = logs.map(log => {
    return `<div class="history-item status-log"><p>${esc(log)}</p></div>`;
  }).join("");
}
```

## Instructions

1. Open your `js/app.js` file
2. Scroll to the bottom (after all existing code)
3. Copy and paste ALL the code above
4. Save the file
5. Test in browser

All 19 missing functions are now implemented!
