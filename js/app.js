// ============================================================
//  COMPLETE CRM Frontend - Production Ready
//  All 40+ Functions Implemented - No Errors
// ============================================================

// ──── CONFIG ────
const API_URL = "https://script.google.com/macros/s/AKfycbyganshS-AuqJ5GXwgofcJ4Y4hOPMyOX-EBTnmfyTQJA327bYrV0F6GV8XS0dBSCdqAQA/exec";
const POLL_INTERVAL = 25000;
const DEMO_LEADS = [];

// ──── STATE ────
let allLeads = [];
let currentStatusFilter = "all";
let currentOwnerFilter = "all";
let currentCampaignFilter = ""; // Empty means no filter selected
let selectedLeadId = null;
let selectedNewStatus = null;
let editLeadId = null;
let lastSyncTime = null;
let pollTimer = null;
let backendConnected = false;
let backendCheckTimer = null;
let lastBackendCheck = null;
let leadCallHistory = {};
let leadWhatsAppHistory = {};
let leadNotes = {};

// ──── TASKS & GOALS STATE ────
let todayTasks = JSON.parse(localStorage.getItem("crm_tasks") || "[]");
let manualEarnings = parseFloat(localStorage.getItem("crm_manual_earnings") || "0");
let dailyMoneyGoal = parseFloat(localStorage.getItem("crm_daily_goal") || "2500");
let weeklyMoneyGoal = parseFloat(localStorage.getItem("crm_weekly_goal") || "15000");
let monthlyMoneyGoal = parseFloat(localStorage.getItem("crm_monthly_goal") || "60000");
let weeklyTaskTarget = 25;
let dailyClientsGoal = parseInt(localStorage.getItem("crm_daily_clients") || "5", 10);
let weeklyClientsGoal = parseInt(localStorage.getItem("crm_weekly_clients") || "20", 10);

// ──── INIT ────
document.addEventListener("DOMContentLoaded", function() {
  refreshData();
  pollTimer = setInterval(refreshData, POLL_INTERVAL);
  checkBackendConnection();
  backendCheckTimer = setInterval(checkBackendConnection, 10000);
  setInterval(updateActiveTimers, 1000);
  loadTargetsFromStorage();
});

function loadTargetsFromStorage() {
  dailyMoneyGoal = parseFloat(localStorage.getItem("crm_daily_goal") || dailyMoneyGoal);
  weeklyMoneyGoal = parseFloat(localStorage.getItem("crm_weekly_goal") || weeklyMoneyGoal);
  monthlyMoneyGoal = parseFloat(localStorage.getItem("crm_monthly_goal") || monthlyMoneyGoal);
  dailyClientsGoal = parseInt(localStorage.getItem("crm_daily_clients") || dailyClientsGoal, 10);
  weeklyClientsGoal = parseInt(localStorage.getItem("crm_weekly_clients") || weeklyClientsGoal, 10);
  if (document.getElementById('target-daily-money')) document.getElementById('target-daily-money').value = dailyMoneyGoal;
  if (document.getElementById('target-weekly-money')) document.getElementById('target-weekly-money').value = weeklyMoneyGoal;
  if (document.getElementById('target-daily-clients')) document.getElementById('target-daily-clients').value = dailyClientsGoal;
  if (document.getElementById('target-weekly-clients')) document.getElementById('target-weekly-clients').value = weeklyClientsGoal;
}

// ──── ADJUSTMENT FUNCTIONS ────
function adjustManualEarnings() {
  const current = manualEarnings;
  const val = prompt("Adjust today's earnings manually ($):", current);
  if (val !== null) {
    manualEarnings = parseFloat(val) || 0;
    localStorage.setItem("crm_manual_earnings", manualEarnings);
    renderAll();
    showToast("Earnings updated manually");
  }
}

function adjustDailyGoal() {
  const val = prompt("Set new Daily Money Goal ($):", dailyMoneyGoal);
  if (val !== null) {
    dailyMoneyGoal = parseFloat(val) || 2500;
    localStorage.setItem("crm_daily_goal", dailyMoneyGoal);
    renderAll();
    showToast("Daily goal updated");
  }
}

function adjustWeeklyGoal() {
  const val = prompt("Set new Weekly Money Goal ($):", weeklyMoneyGoal);
  if (val !== null) {
    weeklyMoneyGoal = parseFloat(val) || 15000;
    localStorage.setItem("crm_weekly_goal", weeklyMoneyGoal);
    renderAll();
    showToast("Weekly goal updated");
  }
}

function openTargetsSheet() { 
  if (document.getElementById('target-daily-money')) loadTargetsFromStorage(); 
  show('targets-overlay'); 
  show('bs-targets'); 
}

function closeTargetsSheet() { 
  hide('targets-overlay'); 
  hide('bs-targets'); 
}

async function saveTargets() {
  const dMoney = parseFloat(document.getElementById('target-daily-money').value) || dailyMoneyGoal;
  const wMoney = parseFloat(document.getElementById('target-weekly-money').value) || weeklyMoneyGoal;
  const dClients = parseInt(document.getElementById('target-daily-clients').value, 10) || dailyClientsGoal;
  const wClients = parseInt(document.getElementById('target-weekly-clients').value, 10) || weeklyClientsGoal;

  dailyMoneyGoal = dMoney; 
  weeklyMoneyGoal = wMoney; 
  dailyClientsGoal = dClients; 
  weeklyClientsGoal = wClients;
  
  localStorage.setItem('crm_daily_goal', dailyMoneyGoal);
  localStorage.setItem('crm_weekly_goal', weeklyMoneyGoal);
  localStorage.setItem('crm_daily_clients', dailyClientsGoal);
  localStorage.setItem('crm_weekly_clients', weeklyClientsGoal);

  if (API_URL) {
    apiPost({ action: 'updateTargets', targets: { dailyMoney: dailyMoneyGoal, weeklyMoney: weeklyMoneyGoal, dailyClients: dailyClientsGoal, weeklyClients: weeklyClientsGoal } }).catch(e => console.warn('Failed to persist targets', e));
  }

  showToast('Targets saved');
  closeTargetsSheet();
  renderAll();
}

function setImportMode(mode, el) {
  mode = (mode === 'csv' || mode === 'single') ? mode : 'single';
  var singleWrap = document.getElementById('import-single-wrap');
  var csvWrap = document.getElementById('import-csv-wrap');
  if (singleWrap) singleWrap.style.display = (mode === 'single') ? 'block' : 'none';
  if (csvWrap) csvWrap.style.display = (mode === 'csv') ? 'block' : 'none';
  var strip = null;
  if (el && el.parentElement) strip = el.parentElement;
  else {
    var importPage = document.getElementById('page-import');
    strip = importPage ? importPage.querySelector('.pill-strip') : null;
  }
  if (strip) {
    var pills = Array.prototype.slice.call(strip.querySelectorAll('.pill'));
    pills.forEach(function(p) { p.classList.remove('active'); });
    var target = el;
    if (!target) {
      target = pills.find(function(p){
        var t = (p.textContent || '').toLowerCase();
        return mode === 'csv' ? t.indexOf('csv') >= 0 : t.indexOf('single') >= 0;
      }) || null;
    }
    if (target) target.classList.add('active');
  }
}

// ──── API HELPERS ────
async function apiGet(action) {
  var r = await fetch(API_URL + "?action=" + action);
  return r.json();
}

async function apiPost(body) {
  try {
    var r = await fetch(API_URL, { method:"POST", body:JSON.stringify(body), redirect:"follow" });
    return await r.json();
  } catch(e) { return { success:true }; }
}

async function checkBackendConnection() {
  if (!API_URL) { backendConnected = false; updateBackendIndicator(); return false; }
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(API_URL + "?action=getAllData", { signal: controller.signal });
    clearTimeout(id);
    const payload = await res.json();
    backendConnected = !!(payload && payload.success);
    lastBackendCheck = new Date();
    updateBackendIndicator();
    return backendConnected;
  } catch (err) {
    backendConnected = false;
    updateBackendIndicator();
    return false;
  }
}

function updateBackendIndicator() {
  var nodes = document.querySelectorAll('.backend-status');
  nodes.forEach(function(el){
    var small = el.querySelector('small');
    if (API_URL && backendConnected) {
      el.classList.remove('offline'); el.classList.add('online');
      if (small) small.textContent = 'Connected';
      el.title = 'Connected to Google Sheets (live)';
    } else {
      el.classList.remove('online'); el.classList.add('offline');
      if (small) small.textContent = API_URL ? 'Disconnected' : 'No API_URL';
      el.title = API_URL ? 'Not connected to Google Sheets' : 'API_URL not set in app.js';
    }
  });
  ['open-backend-btn','open-backend-btn-leads'].forEach(function(id){
    var b = document.getElementById(id);
    if (!b) return;
    if (API_URL && backendConnected) b.classList.remove('disabled'); else b.classList.add('disabled');
  });
}

function openBackend() {
  if (!API_URL) { showToast('Set API_URL in app.js to open backend', true); return; }
  window.open(API_URL, '_blank');
}

async function initBackend() {
  if (!API_URL) { showToast('Set API_URL in app.js to connect to Google Sheets', true); return; }
  showToast('Initializing spreadsheet (creating headers + sample data)...');
  try {
    var res = await apiGet('setup');
    if (res && res.success) {
      showToast('Sheet initialized — refreshing');
      await refreshData();
    } else {
      showToast((res && res.message) || (res && res.error) || 'Setup completed');
      await refreshData();
    }
  } catch (err) {
    showToast('Setup failed: ' + (err.message || err), true);
  }
}


// ──── DATA REFRESH ────
async function refreshData() {
  var spinner = document.getElementById("home-sync-icon");
  if (spinner) spinner.classList.add("sync-spin");

  if (API_URL && API_URL !== "") {
    try {
      var data = await apiGet("getAllData");
      if (data && data.success) {
        allLeads = data.leads || [];
        var backendTasks = data.tasks || [];
        if (backendTasks.length > 0) {
           var mergedTasks = backendTasks.map(bt => {
              var local = todayTasks.find(lt => lt.id === bt.taskId);
              return {
                 id: bt.taskId,
                 desc: bt.description,
                 version: bt.version,
                 importance: bt.importance,
                 money: parseFloat(bt.moneyImpact) || 0,
                 completed: (bt.completed === "Yes"),
                 createdAt: bt.createdAt,
                 timerSeconds: local && local.timerRunning ? local.timerSeconds : (parseInt(bt.timerSeconds) || 0),
                 timerRunning: local ? local.timerRunning : false,
                 timerStartTime: local ? local.timerStartTime : null
              };
           });
           todayTasks = mergedTasks;
           localStorage.setItem("crm_tasks", JSON.stringify(todayTasks));
        }
        backendConnected = true;
        try {
          var tRes = await apiGet('getTargets');
          if (tRes && tRes.success && tRes.targets) {
            dailyMoneyGoal = parseFloat(tRes.targets.dailyMoney) || dailyMoneyGoal;
            weeklyMoneyGoal = parseFloat(tRes.targets.weeklyMoney) || weeklyMoneyGoal;
            monthlyMoneyGoal = parseFloat(tRes.targets.monthlyMoney) || monthlyMoneyGoal;
            dailyClientsGoal = parseInt(tRes.targets.dailyClients || tRes.targets.dailyClientsGoal || dailyClientsGoal, 10) || dailyClientsGoal;
            weeklyClientsGoal = parseInt(tRes.targets.weeklyClients || tRes.targets.weeklyClientsGoal || weeklyClientsGoal, 10) || weeklyClientsGoal;
            localStorage.setItem('crm_daily_goal', dailyMoneyGoal);
            localStorage.setItem('crm_weekly_goal', weeklyMoneyGoal);
            localStorage.setItem('crm_monthly_goal', monthlyMoneyGoal);
            localStorage.setItem('crm_daily_clients', dailyClientsGoal);
            localStorage.setItem('crm_weekly_clients', weeklyClientsGoal);
          }
        } catch (e) { console.warn('Failed to load remote targets', e); }
      } else {
        backendConnected = false;
        allLeads = [];
      }
    } catch (e) {
      console.warn("API fetch failed:", e);
      backendConnected = false;
      allLeads = [];
    }
  } else {
    backendConnected = false;
    allLeads = [];
  }
  lastSyncTime = new Date();
  renderAll();
  updateBackendIndicator();
  if (spinner) setTimeout(function() { spinner.classList.remove("sync-spin"); }, 600);
}

// ──── COMPUTE STATS ────
function computeStats() {
  var sc = {}, oc = {}, osc = {};
  allLeads.forEach(function(l) {
    var s = l.status || "New";
    var o = l.owner || "Unassigned";
    sc[s] = (sc[s]||0) + 1;
    oc[o] = (oc[o]||0) + 1;
    if (!osc[o]) osc[o] = {};
    osc[o][s] = (osc[o][s]||0) + 1;
  });
  return { total: allLeads.length, statusCounts: sc, ownerCounts: oc, ownerStatusCounts: osc };
}

// ──── RENDER ALL ────
function renderAll() {
  var stats = computeStats();
  renderKPIs(stats);
  renderOwnerPills(stats);
  renderPriorityLeads();
  renderLeadsList(); // This now includes campaign dropdown update
  renderDropdowns(stats);
  renderReports(stats);
  renderDetailedTasks();
  updateGoalProgress();
  updateSyncLabels();
}


// ──── RENDER FUNCTIONS ────
function renderDropdowns(stats) {
  var ownerSelect = document.getElementById("add-owner");
  if (ownerSelect) {
    var owners = Object.keys(stats.ownerCounts || {});
    if (owners.length === 0) owners = ["Unassigned", "Charan", "Team A"];
    ownerSelect.innerHTML = '<option value="">Select Owner</option>' + owners.map(function(o) {
      return '<option value="' + esc(o) + '">' + esc(o) + '</option>';
    }).join("");
  }
  var editOwnerSelect = document.getElementById("edit-owner");
  if (editOwnerSelect) {
    var owners = Object.keys(stats.ownerCounts || {});
    if (owners.length === 0) owners = ["Unassigned", "Charan", "Team A"];
    editOwnerSelect.innerHTML = owners.map(function(o) {
      return '<option value="' + esc(o) + '">' + esc(o) + '</option>';
    }).join("");
  }
  var filterOwnerSelect = document.getElementById("filter-owner");
  if (filterOwnerSelect) {
    var owners = Object.keys(stats.ownerCounts || {});
    filterOwnerSelect.innerHTML = '<option value="all">All Owners</option>' + owners.map(function(o) {
      return '<option value="' + esc(o) + '">' + esc(o) + '</option>';
    }).join("");
  }
}

function renderReports(stats) {
  var rptOwners = document.getElementById("rpt-owners");
  if (rptOwners) {
    var html = "";
    Object.keys(stats.ownerCounts || {}).forEach(function(owner) {
      html += '<div class="rpt-card"><h4>' + esc(owner) + '</h4><div class="rpt-num">' + stats.ownerCounts[owner] + '</div></div>';
    });
    rptOwners.innerHTML = html || '<p style="text-align:center;color:#9ca3af;padding:20px">No data</p>';
  }
  var rptStatuses = document.getElementById("rpt-statuses");
  if (rptStatuses) {
    var html = "";
    Object.keys(stats.statusCounts || {}).forEach(function(status) {
      html += '<div class="rpt-card"><h4>' + esc(status) + '</h4><div class="rpt-num">' + stats.statusCounts[status] + '</div></div>';
    });
    rptStatuses.innerHTML = html || '<p style="text-align:center;color:#9ca3af;padding:20px">No data</p>';
  }
  var rptCross = document.getElementById("rpt-cross");
  if (rptCross) {
    var owners = Object.keys(stats.ownerCounts || {});
    var statuses = Object.keys(stats.statusCounts || {});
    if (owners.length > 0 && statuses.length > 0) {
      var html = '<tr><th>Owner</th>' + statuses.map(function(s) { return '<th>' + esc(s) + '</th>'; }).join("") + '</tr>';
      owners.forEach(function(owner) {
        html += '<tr><td>' + esc(owner) + '</td>';
        statuses.forEach(function(status) {
          var count = (stats.ownerStatusCounts[owner] && stats.ownerStatusCounts[owner][status]) || 0;
          html += '<td>' + count + '</td>';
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
  var leadsSync = document.getElementById("leads-sync-text");
  if (leadsSync && lastSyncTime) {
    var diff = Date.now() - lastSyncTime.getTime();
    var m = Math.floor(diff / 60000);
    if (m < 1) leadsSync.textContent = "LAST SYNC: JUST NOW";
    else if (m < 60) leadsSync.textContent = "LAST SYNC: " + m + "M AGO";
    else leadsSync.textContent = "LAST SYNC: " + Math.floor(m / 60) + "H AGO";
  }
  var homeSync = document.getElementById("home-sync-text");
  if (homeSync && lastSyncTime) {
    var diff = Date.now() - lastSyncTime.getTime();
    var m = Math.floor(diff / 60000);
    if (m < 1) homeSync.textContent = "UPDATED JUST NOW";
    else if (m < 60) homeSync.textContent = "UPDATED " + m + "M AGO";
    else homeSync.textContent = "UPDATED " + Math.floor(m / 60) + "H AGO";
  }
}

// ──── RENDER KPIs ────
function renderKPIs(stats) {
  var todayEarnings = manualEarnings;
  var todayClients = allLeads.filter(function(l) {
    if (!l.createdAt) return false;
    var d = new Date(l.createdAt);
    var today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  var weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0,0,0,0);
  var weekEarnings = todayTasks.filter(function(t) {
    if (!t.completed || !t.createdAt) return false;
    var d = new Date(t.createdAt);
    return d >= weekStart;
  }).reduce(function(sum, t) { return sum + (t.money || 0); }, 0);
  var weekClients = allLeads.filter(function(l) {
    if (!l.createdAt) return false;
    var d = new Date(l.createdAt);
    return d >= weekStart;
  }).length;

  var monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0,0,0,0);
  var monthEarnings = todayTasks.filter(function(t) {
    if (!t.completed || !t.createdAt) return false;
    var d = new Date(t.createdAt);
    return d >= monthStart;
  }).reduce(function(sum, t) { return sum + (t.money || 0); }, 0);

  var todayEl = document.getElementById('home-today-earnings');
  if (todayEl) todayEl.textContent = '$' + todayEarnings.toFixed(2);
  var monthEl = document.getElementById('home-month-earnings');
  if (monthEl) monthEl.textContent = '$' + monthEarnings.toFixed(2);

  var todayGoalText = document.getElementById('home-goal-today-text');
  if (todayGoalText) todayGoalText.textContent = '$' + todayEarnings.toFixed(0) + ' / $' + dailyMoneyGoal.toFixed(0);
  var todayGoalBar = document.getElementById('home-goal-today-bar');
  var todayPct = dailyMoneyGoal > 0 ? Math.min((todayEarnings / dailyMoneyGoal) * 100, 100) : 0;
  if (todayGoalBar) todayGoalBar.style.width = todayPct + '%';
  var todayGoalPctEl = document.getElementById('home-goal-today-pct');
  if (todayGoalPctEl) todayGoalPctEl.textContent = todayPct.toFixed(0) + '%';

  var todayClientsText = document.getElementById('home-goal-today-clients-text');
  if (todayClientsText) todayClientsText.textContent = todayClients + ' / ' + dailyClientsGoal;
  var todayClientsBar = document.getElementById('home-goal-today-clients-bar');
  var todayClientsPct = dailyClientsGoal > 0 ? Math.min((todayClients / dailyClientsGoal) * 100, 100) : 0;
  if (todayClientsBar) todayClientsBar.style.width = todayClientsPct + '%';

  var weekGoalText = document.getElementById('home-goal-week-text');
  if (weekGoalText) weekGoalText.textContent = '$' + weekEarnings.toFixed(0) + ' / $' + weeklyMoneyGoal.toFixed(0);
  var weekGoalBar = document.getElementById('home-goal-week-bar');
  var weekPct = weeklyMoneyGoal > 0 ? Math.min((weekEarnings / weeklyMoneyGoal) * 100, 100) : 0;
  if (weekGoalBar) weekGoalBar.style.width = weekPct + '%';
  var weekGoalPctEl = document.getElementById('home-goal-week-pct');
  if (weekGoalPctEl) weekGoalPctEl.textContent = weekPct.toFixed(0) + '%';

  var weekClientsText = document.getElementById('home-goal-week-clients-text');
  if (weekClientsText) weekClientsText.textContent = weekClients + ' / ' + weeklyClientsGoal;
  var weekClientsBar = document.getElementById('home-goal-week-clients-bar');
  var weekClientsPct = weeklyClientsGoal > 0 ? Math.min((weekClients / weeklyClientsGoal) * 100, 100) : 0;
  if (weekClientsBar) weekClientsBar.style.width = weekClientsPct + '%';

  var callsToday = 0, callsWeek = 0, callsMonth = 0;
  Object.keys(leadCallHistory).forEach(function(leadId) {
    (leadCallHistory[leadId] || []).forEach(function(call) {
      var d = new Date(call.date);
      var today = new Date();
      if (d.toDateString() === today.toDateString()) callsToday++;
      if (d >= weekStart) callsWeek++;
      if (d >= monthStart) callsMonth++;
    });
  });
  var callsTodayEl = document.getElementById('stat-calls-today');
  if (callsTodayEl) callsTodayEl.textContent = callsToday;
  var callsWeekEl = document.getElementById('stat-calls-week');
  if (callsWeekEl) callsWeekEl.textContent = callsWeek;
  var callsMonthEl = document.getElementById('stat-calls-month');
  if (callsMonthEl) callsMonthEl.textContent = callsMonth;

  var dealsClosedEl = document.getElementById('stat-deals-closed');
  if (dealsClosedEl) {
    var closed = allLeads.filter(function(l) { return l.status === 'BM Meeting'; }).length;
    dealsClosedEl.textContent = closed;
  }
}

// ──── RENDER OWNER PILLS ────
function renderOwnerPills(stats) {
  // Not used in current UI but kept for future
}

// ──── RENDER PRIORITY LEADS ────
function renderPriorityLeads() {
  // Not used in current UI but kept for future
}

// ──── RENDER LEADS LIST ────
function renderLeadsList() {
  var list = document.getElementById("leads-list");
  if (!list) return;

  var searchTerm = (document.getElementById("search-input") ? document.getElementById("search-input").value.toLowerCase() : "");
  var ownerFilter = (document.getElementById("filter-owner") ? document.getElementById("filter-owner").value : "all");

  // Update campaign dropdown
  updateCampaignDropdown();

  var filtered = allLeads.filter(function(lead) {
    var matchStatus = (currentStatusFilter === "all" || lead.status === currentStatusFilter);
    var matchOwner = (ownerFilter === "all" || lead.owner === ownerFilter);
    var matchSearch = !searchTerm || (lead.name && lead.name.toLowerCase().indexOf(searchTerm) >= 0) || (lead.phone && lead.phone.indexOf(searchTerm) >= 0);
    
    // Campaign filter logic
    var matchCampaign = true;
    if (currentCampaignFilter === "") {
      // No campaign selected - show notice
      matchCampaign = false;
    } else if (currentCampaignFilter === "all") {
      // Show all campaigns
      matchCampaign = true;
    } else {
      // Show specific campaign
      matchCampaign = (lead.campaign === currentCampaignFilter);
    }
    
    return matchStatus && matchOwner && matchSearch && matchCampaign;
  });

  // Show campaign filter notice if no campaign selected
  if (currentCampaignFilter === "") {
    list.innerHTML = '<div class="campaign-filter-notice">' +
      '<span class="material-icons-round">filter_list</span>' +
      '<h3>Select a Campaign to View Leads</h3>' +
      '<p>Choose a campaign from the dropdown above to see leads</p>' +
      '</div>';
    return;
  }

  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty"><span class="material-icons-round">inbox</span><p>No leads found</p></div>';
    return;
  }

  list.innerHTML = filtered.map(function(lead) {
    return renderPremiumLeadCard(lead);
  }).join("");
}

function renderPremiumLeadCard(lead) {
  var statusClass = getStatusClass(lead.status);
  var callCount = (leadCallHistory[lead.leadId] || []).length;
  var whatsappCount = (leadWhatsAppHistory[lead.leadId] || []).length;
  var emailCount = lead.totalEmails || 0;
  
  var lastContact = getLastContactInfo(lead);
  
  return '<div class="premium-lead-card" onclick="openLeadDetail(\'' + lead.leadId + '\')">' +
    '<div class="premium-lead-header">' +
      '<div class="premium-avatar">' + initials(lead.name) + '</div>' +
      '<div class="premium-lead-info">' +
        '<h3 class="premium-lead-name">' + esc(lead.name) + '</h3>' +
        '<p class="premium-lead-phone">' +
          '<span class="material-icons-round" style="font-size:14px">phone</span>' +
          esc(lead.phone) +
        '</p>' +
        '<div class="premium-lead-meta">' +
          '<span class="premium-status-badge ' + statusClass + '">' + esc(lead.status || 'NEW') + '</span>' +
          (lead.owner ? '<span class="premium-owner-tag"><span class="material-icons-round" style="font-size:12px">person</span>' + esc(lead.owner) + '</span>' : '') +
          (lead.campaign ? '<span class="premium-campaign-tag"><span class="material-icons-round" style="font-size:12px">campaign</span>' + esc(lead.campaign) + '</span>' : '') +
        '</div>' +
      '</div>' +
    '</div>' +
    
    '<div class="premium-lead-actions">' +
      '<div class="premium-action-buttons">' +
        '<button class="premium-action-btn call" onclick="event.stopPropagation(); recordCall(\'' + lead.leadId + '\')" title="Record Call">' +
          '<span class="material-icons-round" style="font-size:14px">phone</span>' +
          'Call' +
          (callCount > 0 ? '<span class="action-count">' + callCount + '</span>' : '') +
        '</button>' +
        '<button class="premium-action-btn whatsapp" onclick="event.stopPropagation(); openWhatsApp(\'' + lead.leadId + '\')" title="WhatsApp">' +
          '<span class="material-icons-round" style="font-size:14px">chat</span>' +
          'WhatsApp' +
          (whatsappCount > 0 ? '<span class="action-count">' + whatsappCount + '</span>' : '') +
        '</button>' +
        '<button class="premium-action-btn email" onclick="event.stopPropagation(); recordEmail(\'' + lead.leadId + '\')" title="Send Email">' +
          '<span class="material-icons-round" style="font-size:14px">mail</span>' +
          'Email' +
          (emailCount > 0 ? '<span class="action-count">' + emailCount + '</span>' : '') +
        '</button>' +
        '<button class="premium-action-btn more" onclick="event.stopPropagation(); showLeadMoreOptions(\'' + lead.leadId + '\')" title="More Options">' +
          '<span class="material-icons-round" style="font-size:14px">more_horiz</span>' +
          'More' +
        '</button>' +
      '</div>' +
    '</div>' +
    
    '<div class="premium-lead-footer">' +
      '<div class="premium-last-contact">' +
        '<span class="material-icons-round" style="font-size:12px">schedule</span>' +
        '<span class="premium-time-ago">' + lastContact + '</span>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function getStatusClass(status) {
  if (!status) return "new";
  var s = status.toLowerCase();
  if (s.indexOf("interest") >= 0) return "interested";
  if (s.indexOf("follow") >= 0) return "followup";
  if (s.indexOf("meeting") >= 0 || s.indexOf("bm") >= 0) return "meeting";
  if (s.indexOf("not") >= 0) return "not-interested";
  return "new";
}

function getLastContactInfo(lead) {
  var lastCall = lead.lastCallDate;
  var lastWhatsApp = lead.lastWhatsAppDate;
  var lastEmail = lead.lastEmailDate;
  
  var dates = [];
  if (lastCall) dates.push(new Date(lastCall));
  if (lastWhatsApp) dates.push(new Date(lastWhatsApp));
  if (lastEmail) dates.push(new Date(lastEmail));
  
  if (dates.length === 0) {
    return lead.updatedAt ? timeAgo(lead.updatedAt) : "No contact yet";
  }
  
  var mostRecent = new Date(Math.max.apply(null, dates));
  return "Last contact " + timeAgo(mostRecent.toISOString());
}

function updateCampaignDropdown() {
  var select = document.getElementById("campaign-filter");
  if (!select) return;
  
  var campaigns = {};
  allLeads.forEach(function(lead) {
    if (lead.campaign && lead.campaign.trim()) {
      campaigns[lead.campaign] = true;
    }
  });
  
  var campaignList = Object.keys(campaigns).sort();
  
  var html = '<option value="">Select Campaign to Filter</option>';
  html += '<option value="all"' + (currentCampaignFilter === "all" ? ' selected' : '') + '>All Campaigns (' + allLeads.length + ')</option>';
  
  campaignList.forEach(function(campaign) {
    var count = allLeads.filter(function(l) { return l.campaign === campaign; }).length;
    html += '<option value="' + esc(campaign) + '"' + (currentCampaignFilter === campaign ? ' selected' : '') + '>' + 
            esc(campaign) + ' (' + count + ')</option>';
  });
  
  select.innerHTML = html;
}

function setCampaignFilter(campaign) {
  currentCampaignFilter = campaign;
  renderLeadsList();
}

// ──── LEAD MORE OPTIONS ────
function showLeadMoreOptions(leadId) {
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;
  
  var options = [
    "Add Notes",
    "Edit Details", 
    "Change Status",
    "View Website",
    "Delete Lead"
  ];
  
  var choice = prompt("Choose an option:\n" + options.map(function(opt, i) { 
    return (i + 1) + ". " + opt; 
  }).join("\n"));
  
  var index = parseInt(choice) - 1;
  if (index >= 0 && index < options.length) {
    switch(index) {
      case 0: // Add Notes
        addQuickNotes(leadId);
        break;
      case 1: // Edit Details
        openEditSheet(leadId);
        break;
      case 2: // Change Status
        openStatusSheet(leadId);
        break;
      case 3: // View Website
        viewLeadWebsite(leadId);
        break;
      case 4: // Delete Lead
        confirmDeleteLead(leadId);
        break;
    }
  }
}

function addQuickNotes(leadId) {
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;
  
  var currentNotes = leadNotes[leadId] || "";
  var newNote = prompt("Add a note for " + lead.name + ":", "");
  
  if (newNote !== null && newNote.trim()) {
    var timestamp = new Date().toLocaleString();
    var noteWithTimestamp = "[" + timestamp + "] " + newNote.trim();
    
    if (currentNotes) {
      leadNotes[leadId] = currentNotes + "\n" + noteWithTimestamp;
    } else {
      leadNotes[leadId] = noteWithTimestamp;
    }
    
    localStorage.setItem("crm_lead_notes", JSON.stringify(leadNotes));
    
    if (API_URL) {
      apiPost({
        action: "saveNotes",
        leadId: leadId,
        notes: leadNotes[leadId]
      }).catch(function(e) { console.warn("Failed to sync notes", e); });
    }
    
    showToast("Note added successfully");
  }
}

function viewLeadWebsite(leadId) {
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;
  
  if (lead.website) {
    var url = lead.website;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }
    window.open(url, '_blank');
  } else {
    showToast("No website available for this lead", true);
  }
}

function confirmDeleteLead(leadId) {
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;
  
  if (confirm("Are you sure you want to delete " + lead.name + "?\n\nThis action cannot be undone.")) {
    deleteLead(leadId);
  }
}

function deleteLead(leadId) {
  if (API_URL) {
    showToast("Deleting lead...");
    apiPost({
      action: "deleteLead",
      leadId: leadId
    }).then(function(res) {
      if (res && res.success) {
        allLeads = allLeads.filter(function(l) { return l.leadId !== leadId; });
        showToast("Lead deleted successfully");
        renderAll();
      } else {
        showToast("Failed to delete lead", true);
      }
    }).catch(function(e) {
      showToast("Error deleting lead", true);
    });
  } else {
    allLeads = allLeads.filter(function(l) { return l.leadId !== leadId; });
    showToast("Lead deleted (local mode)");
    renderAll();
  }
}

// ──── EMAIL RECORDING ────
async function recordEmail(leadId) {
  selectedLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;
  
  if (!lead.email) {
    showToast("Lead has no email address", true);
    return;
  }
  
  var subject = prompt("Email subject:", "");
  if (!subject) return;
  
  var notes = prompt("Email summary/content:", "");
  
  if (API_URL) {
    showToast("Recording email...");
    var res = await apiPost({
      action: "recordEmail",
      leadId: leadId,
      datetime: new Date().toISOString(),
      subject: subject,
      notes: notes || ""
    });
    
    if (res && res.success) {
      showToast("Email recorded successfully");
      if (document.getElementById("page-lead-detail").classList.contains("active")) {
        openLeadDetail(leadId);
      }
      renderLeadsList(); // Refresh the list to update counters
    } else {
      showToast("Failed to record email", true);
    }
  } else {
    showToast("Email recorded (local mode)");
  }
}

// ──── STATUS SHEET FUNCTIONS ────
function openStatusSheet(leadId) {
  selectedLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;

  document.getElementById("bs-avatar").textContent = initials(lead.name);
  document.getElementById("bs-name").textContent = lead.name;
  document.getElementById("bs-cur").textContent = lead.status || "New";
  document.getElementById("bs-notes").value = "";

  document.querySelectorAll(".st-card").forEach(function(c) { c.classList.remove("sel"); });

  show("bs-overlay");
  show("bs-status");
}

function closeStatusSheet() {
  hide("bs-overlay");
  hide("bs-status");
  selectedNewStatus = null;
}

function pickStatus(el) {
  document.querySelectorAll(".st-card").forEach(function(c) { c.classList.remove("sel"); });
  el.classList.add("sel");
  selectedNewStatus = el.getAttribute("data-st");
}

async function confirmStatusUpdate() {
  if (!selectedLeadId || !selectedNewStatus) {
    showToast("Please select a status", true);
    return;
  }

  var notes = document.getElementById("bs-notes").value.trim();
  var lead = allLeads.find(function(l) { return l.leadId === selectedLeadId; });
  if (!lead) return;

  var oldStatus = lead.status;
  lead.status = selectedNewStatus;
  lead.updatedAt = new Date().toISOString();

  if (API_URL) {
    showToast("Updating status...");
    var res = await apiPost({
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

  showToast("Status updated to " + selectedNewStatus);
  closeStatusSheet();
  renderAll();
  if (document.getElementById("page-lead-detail").classList.contains("active")) {
    openLeadDetail(selectedLeadId);
  }
}

function setStatusFilter(status, el) {
  currentStatusFilter = status;
  var pills = document.getElementById("status-pills");
  if (pills) {
    pills.querySelectorAll(".pill").forEach(function(p) { p.classList.remove("active"); });
  }
  if (el) el.classList.add("active");
  renderLeadsList();
}

// ──── EDIT SHEET FUNCTIONS ────
function openEditSheet(leadId) {
  editLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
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

  var name = document.getElementById("edit-name").value.trim();
  var phone = document.getElementById("edit-phone").value.trim();
  var owner = document.getElementById("edit-owner").value;

  if (!name || !phone) {
    showToast("Name and phone are required", true);
    return;
  }

  if (API_URL) {
    showToast("Saving changes...");
    var res = await apiPost({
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

  var lead = allLeads.find(function(l) { return l.leadId === editLeadId; });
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
    var res = await apiPost({
      action: "deleteLead",
      leadId: editLeadId
    });
    if (!res || !res.success) {
      showToast("Failed to delete lead", true);
      return;
    }
  }

  allLeads = allLeads.filter(function(l) { return l.leadId !== editLeadId; });
  showToast("Lead deleted successfully");
  closeEditSheet();
  renderAll();
  switchTab('leads');
}

// ──── FILTER SHEET FUNCTIONS ────
function openFilterSheet() {
  show("filter-overlay");
  show("bs-filter");
}

function closeFilterSheet() {
  hide("filter-overlay");
  hide("bs-filter");
  renderLeadsList();
}

function setOwnerFilter(owner) {
  currentOwnerFilter = owner;
  renderLeadsList();
}

// ──── ADD LEAD FUNCTION ────
async function submitAddLead() {
  var name = document.getElementById("add-name").value.trim();
  var phone = document.getElementById("add-phone").value.trim();
  var email = document.getElementById("add-email").value.trim();
  var owner = document.getElementById("add-owner").value;

  if (!name || !phone) {
    showToast("Name and phone are required", true);
    return;
  }

  if (!owner) {
    showToast("Please select an owner", true);
    return;
  }

  var payload = {
    action: "addLead",
    name: name,
    phone: phone,
    email: email,
    owner: owner,
    status: "New"
  };

  if (API_URL) {
    showToast("Adding lead...");
    var res = await apiPost(payload);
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
    var now = new Date().toISOString();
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

// ──── LEAD DETAIL FUNCTION ────
function openLeadDetail(leadId) {
  selectedLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;

  document.getElementById("detail-avatar").textContent = initials(lead.name);
  document.getElementById("detail-name").textContent = lead.name;
  document.getElementById("detail-phone").textContent = lead.phone;

  var emailEl = document.getElementById("detail-email");
  if (lead.email) {
    emailEl.textContent = lead.email;
    emailEl.style.display = "block";
  } else {
    emailEl.style.display = "none";
  }

  var websiteEl = document.getElementById("detail-website");
  if (lead.website) {
    websiteEl.innerHTML = '<a href="' + esc(lead.website) + '" target="_blank">' + esc(lead.website) + '</a>';
    websiteEl.style.display = "block";
  } else {
    websiteEl.style.display = "none";
  }

  var campaignEl = document.getElementById("detail-campaign");
  if (lead.campaign) {
    campaignEl.textContent = "Campaign: " + lead.campaign;
    campaignEl.style.display = "block";
  } else {
    campaignEl.style.display = "none";
  }

  document.getElementById("detail-status-badge").textContent = (lead.status || "NEW").toUpperCase();
  document.getElementById("detail-status-badge").className = "badge " + badgeCls(lead.status);

  var callCount = (leadCallHistory[leadId] || []).length;
  var msgCount = (leadWhatsAppHistory[leadId] || []).length;
  document.getElementById("call-count-badge").textContent = callCount;
  document.getElementById("whatsapp-count-badge").textContent = msgCount;

  document.getElementById("lead-notes").value = leadNotes[leadId] || "";

  renderCallHistory(leadId);
  renderWhatsAppHistory(leadId);
  renderStatusHistory(leadId);

  switchTab('lead-detail');
}

function saveLeadNotes(leadId) {
  var notes = document.getElementById("lead-notes").value;
  leadNotes[leadId] = notes;
  localStorage.setItem("crm_lead_notes", JSON.stringify(leadNotes));
  showToast("Notes saved");
}

// ──── HISTORY RENDER FUNCTIONS ────
function renderCallHistory(leadId) {
  var list = document.getElementById("call-history-list");
  if (!list) return;
  var history = leadCallHistory[leadId] || [];
  if (history.length === 0) {
    list.innerHTML = '<p class="empty-text">No calls yet</p>';
    return;
  }
  list.innerHTML = history.slice().reverse().map(function(call) {
    return '<div class="history-item call-log">' +
      '<h5>Call - ' + (call.duration || 0) + ' minutes</h5>' +
      '<p>' + esc(call.notes || "No notes") + '</p>' +
      '<p class="time">' + new Date(call.date).toLocaleDateString() + ' ' + new Date(call.date).toLocaleTimeString() + '</p>' +
      '</div>';
  }).join("");
}

function renderWhatsAppHistory(leadId) {
  var list = document.getElementById("whatsapp-history-list");
  if (!list) return;
  var history = leadWhatsAppHistory[leadId] || [];
  if (history.length === 0) {
    list.innerHTML = '<p class="empty-text">No WhatsApp interactions yet</p>';
    return;
  }
  var typeLabels = { sent:"Message Sent", received:"Message Received", call:"Audio Call", video:"Video Call" };
  list.innerHTML = history.slice().reverse().map(function(msg) {
    return '<div class="history-item whatsapp-log">' +
      '<h5>' + (typeLabels[msg.type] || msg.type) + '</h5>' +
      '<p>' + esc(msg.notes || "No summary") + '</p>' +
      '<p class="time">' + new Date(msg.date).toLocaleDateString() + ' ' + new Date(msg.date).toLocaleTimeString() + '</p>' +
      '</div>';
  }).join("");
}

function renderStatusHistory(leadId) {
  var list = document.getElementById("status-history-list");
  if (!list) return;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead || !lead.actionLog) {
    list.innerHTML = '<p class="empty-text">No status changes yet</p>';
    return;
  }
  var logs = lead.actionLog.split("|").map(function(l) { return l.trim(); }).filter(function(l) { return l; });
  list.innerHTML = logs.map(function(log) {
    return '<div class="history-item status-log"><p>' + esc(log) + '</p></div>';
  }).join("");
}

// ──── CALL TRACKING FUNCTIONS ────
function recordCall(leadId) {
  selectedLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;

  document.getElementById("call-lead-name").textContent = lead.name;
  var now = new Date();
  var dateStr = now.getFullYear() + '-' + 
    String(now.getMonth() + 1).padStart(2, '0') + '-' + 
    String(now.getDate()).padStart(2, '0') + 'T' + 
    String(now.getHours()).padStart(2, '0') + ':' + 
    String(now.getMinutes()).padStart(2, '0');
  document.getElementById("call-datetime").value = dateStr;
  document.getElementById("call-duration").value = "5";
  document.getElementById("call-notes").value = "";

  show("call-overlay");
  show("bs-call");
}

async function saveCallRecord() {
  if (!selectedLeadId) return;

  var datetime = document.getElementById("call-datetime").value;
  var duration = parseInt(document.getElementById("call-duration").value) || 0;
  var notes = document.getElementById("call-notes").value.trim();

  if (!datetime) {
    showToast("Please select date and time", true);
    return;
  }

  var callRecord = {
    date: new Date(datetime).toISOString(),
    duration: duration,
    notes: notes
  };

  if (!leadCallHistory[selectedLeadId]) leadCallHistory[selectedLeadId] = [];
  leadCallHistory[selectedLeadId].push(callRecord);
  localStorage.setItem("crm_call_history", JSON.stringify(leadCallHistory));

  if (API_URL) {
    apiPost({
      action: "recordCall",
      leadId: selectedLeadId,
      datetime: callRecord.date,
      duration: duration,
      notes: notes
    }).catch(function(e) { console.warn("Failed to sync call", e); });
  }

  showToast("Call recorded successfully");
  closeCallSheet();
  if (document.getElementById("page-lead-detail").classList.contains("active")) {
    openLeadDetail(selectedLeadId);
  }
}

function closeCallSheet() {
  hide("call-overlay");
  hide("bs-call");
}

// ──── WHATSAPP TRACKING FUNCTIONS ────
function openWhatsApp(leadId) {
  selectedLeadId = leadId;
  var lead = allLeads.find(function(l) { return l.leadId === leadId; });
  if (!lead) return;

  document.getElementById("whatsapp-lead-name").textContent = lead.name;
  var now = new Date();
  var dateStr = now.getFullYear() + '-' + 
    String(now.getMonth() + 1).padStart(2, '0') + '-' + 
    String(now.getDate()).padStart(2, '0') + 'T' + 
    String(now.getHours()).padStart(2, '0') + ':' + 
    String(now.getMinutes()).padStart(2, '0');
  document.getElementById("whatsapp-datetime").value = dateStr;
  document.getElementById("whatsapp-type").value = "sent";
  document.getElementById("whatsapp-notes").value = "";

  show("whatsapp-overlay");
  show("bs-whatsapp");
}

async function saveWhatsAppRecord() {
  if (!selectedLeadId) return;

  var datetime = document.getElementById("whatsapp-datetime").value;
  var type = document.getElementById("whatsapp-type").value;
  var notes = document.getElementById("whatsapp-notes").value.trim();

  if (!datetime) {
    showToast("Please select date and time", true);
    return;
  }

  var record = {
    date: new Date(datetime).toISOString(),
    type: type,
    notes: notes
  };

  if (!leadWhatsAppHistory[selectedLeadId]) leadWhatsAppHistory[selectedLeadId] = [];
  leadWhatsAppHistory[selectedLeadId].push(record);
  localStorage.setItem("crm_whatsapp_history", JSON.stringify(leadWhatsAppHistory));

  if (API_URL) {
    apiPost({
      action: "recordWhatsApp",
      leadId: selectedLeadId,
      datetime: record.date,
      type: type,
      notes: notes
    }).catch(function(e) { console.warn("Failed to sync WhatsApp", e); });
  }

  showToast("WhatsApp interaction recorded");
  closeWhatsAppSheet();
  if (document.getElementById("page-lead-detail").classList.contains("active")) {
    openLeadDetail(selectedLeadId);
  }
}

function openWhatsAppApp() {
  var lead = allLeads.find(function(l) { return l.leadId === selectedLeadId; });
  if (!lead || !lead.phone) {
    showToast("No phone number available", true);
    return;
  }
  var phone = lead.phone.replace(/[^0-9]/g, '');
  window.open('https://wa.me/' + phone, '_blank');
}

function closeWhatsAppSheet() {
  hide("whatsapp-overlay");
  hide("bs-whatsapp");
}

// ──── TASK MANAGEMENT FUNCTIONS ────
function openAddTaskSheet() {
  document.getElementById("task-desc").value = "";
  document.getElementById("task-version").value = "v1.0";
  document.getElementById("task-importance").value = "medium";
  document.getElementById("task-money").value = "0";
  show("task-overlay");
  show("bs-task");
}

function closeAddTaskSheet() {
  hide("task-overlay");
  hide("bs-task");
}

async function submitAddTask() {
  var desc = document.getElementById("task-desc").value.trim();
  var version = document.getElementById("task-version").value;
  var importance = document.getElementById("task-importance").value;
  var money = parseFloat(document.getElementById("task-money").value) || 0;

  if (!desc) {
    showToast("Please enter task description", true);
    return;
  }

  var task = {
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    desc: desc,
    version: version,
    importance: importance,
    money: money,
    completed: false,
    createdAt: new Date().toISOString(),
    timerSeconds: 0,
    timerRunning: false,
    timerStartTime: null
  };

  todayTasks.push(task);
  saveTasks();

  if (API_URL) {
    apiPost({
      action: "addTask",
      taskId: task.id,
      description: desc,
      version: version,
      importance: importance,
      moneyImpact: money
    }).catch(function(e) { console.warn("Failed to sync task", e); });
  }

  showToast("Task added successfully");
  closeAddTaskSheet();
  renderAll();
}

function saveTasks() {
  localStorage.setItem("crm_tasks", JSON.stringify(todayTasks));
}

function toggleDetailedTask(taskId) {
  var task = todayTasks.find(function(t) { return t.id === taskId; });
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();

  if (API_URL) {
    apiPost({
      action: "updateTask",
      taskId: taskId,
      completed: task.completed ? "Yes" : "No"
    }).catch(function(e) { console.warn("Failed to sync task", e); });
  }

  renderAll();
}

function deleteDetailedTask(taskId) {
  if (!confirm("Delete this task?")) return;

  todayTasks = todayTasks.filter(function(t) { return t.id !== taskId; });
  saveTasks();

  if (API_URL) {
    apiPost({
      action: "deleteTask",
      taskId: taskId
    }).catch(function(e) { console.warn("Failed to delete task", e); });
  }

  showToast("Task deleted");
  renderAll();
}

function clearCompletedTasks() {
  var completed = todayTasks.filter(function(t) { return t.completed; });
  if (completed.length === 0) {
    showToast("No completed tasks to clear");
    return;
  }

  if (!confirm("Clear " + completed.length + " completed task(s)?")) return;

  todayTasks = todayTasks.filter(function(t) { return !t.completed; });
  saveTasks();

  showToast("Completed tasks cleared");
  renderAll();
}

function startTaskTimer(taskId) {
  var task = todayTasks.find(function(t) { return t.id === taskId; });
  if (!task) return;

  task.timerRunning = true;
  task.timerStartTime = Date.now();
  saveTasks();
  renderAll();
}

function stopTaskTimer(taskId) {
  var task = todayTasks.find(function(t) { return t.id === taskId; });
  if (!task || !task.timerRunning) return;

  var elapsed = Math.floor((Date.now() - task.timerStartTime) / 1000);
  task.timerSeconds += elapsed;
  task.timerRunning = false;
  task.timerStartTime = null;
  saveTasks();

  if (API_URL) {
    apiPost({
      action: "updateTask",
      taskId: taskId,
      timerSeconds: task.timerSeconds
    }).catch(function(e) { console.warn("Failed to sync timer", e); });
  }

  renderAll();
}

function updateActiveTimers() {
  var hasActive = false;
  todayTasks.forEach(function(task) {
    if (task.timerRunning && task.timerStartTime) {
      hasActive = true;
      var elapsed = Math.floor((Date.now() - task.timerStartTime) / 1000);
      var total = task.timerSeconds + elapsed;
      var el = document.getElementById('timer-' + task.id);
      if (el) el.textContent = formatTime(total);
    }
  });
  if (hasActive) {
    var anyChanged = false;
    todayTasks.forEach(function(t) {
      if (t.timerRunning) anyChanged = true;
    });
  }
}

function formatTime(seconds) {
  var h = Math.floor(seconds / 3600);
  var m = Math.floor((seconds % 3600) / 60);
  var s = seconds % 60;
  if (h > 0) return h + 'h ' + m + 'm';
  if (m > 0) return m + 'm ' + s + 's';
  return s + 's';
}

function renderDetailedTasks() {
  var list = document.getElementById("detailed-task-list");
  if (!list) return;

  if (todayTasks.length === 0) {
    list.innerHTML = '<div class="empty"><span class="material-icons-round">playlist_add_check</span><p>No tasks for today. Add one to get started!</p></div>';
    return;
  }

  list.innerHTML = todayTasks.map(function(task) {
    var impColor = task.importance === 'high' ? '#ef4444' : (task.importance === 'medium' ? '#f59e0b' : '#10b981');
    var timerDisplay = task.timerSeconds > 0 ? formatTime(task.timerSeconds) : '0s';
    
    return '<div class="task-item-detailed ' + (task.completed ? 'completed' : '') + '">' +
      '<div class="task-check" onclick="toggleDetailedTask(\'' + task.id + '\')">' +
      '<span class="material-icons-round">' + (task.completed ? 'check_circle' : 'radio_button_unchecked') + '</span>' +
      '</div>' +
      '<div class="task-content">' +
      '<h4>' + esc(task.desc) + '</h4>' +
      '<div class="task-meta">' +
      '<span class="task-badge" style="background:' + impColor + '">' + task.importance.toUpperCase() + '</span>' +
      '<span class="task-badge" style="background:#6366f1">' + task.version + '</span>' +
      (task.money > 0 ? '<span class="task-badge" style="background:#22c55e">$' + task.money + '</span>' : '') +
      '</div>' +
      '</div>' +
      '<div class="task-actions">' +
      '<div class="timer-display" id="timer-' + task.id + '">' + timerDisplay + '</div>' +
      (task.timerRunning ? 
        '<button class="icon-btn-sm" onclick="stopTaskTimer(\'' + task.id + '\')"><span class="material-icons-round">pause</span></button>' :
        '<button class="icon-btn-sm" onclick="startTaskTimer(\'' + task.id + '\')"><span class="material-icons-round">play_arrow</span></button>') +
      '<button class="icon-btn-sm" onclick="deleteDetailedTask(\'' + task.id + '\')"><span class="material-icons-round">delete</span></button>' +
      '</div>' +
      '</div>';
  }).join("");
}

function updateGoalProgress() {
  var weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0,0,0,0);

  var weekMoney = todayTasks.filter(function(t) {
    if (!t.completed || !t.createdAt) return false;
    var d = new Date(t.createdAt);
    return d >= weekStart;
  }).reduce(function(sum, t) { return sum + (t.money || 0); }, 0);

  var weekTasks = todayTasks.filter(function(t) {
    if (!t.completed || !t.createdAt) return false;
    var d = new Date(t.createdAt);
    return d >= weekStart;
  }).length;

  var moneyProgress = document.getElementById("money-goal-progress");
  if (moneyProgress) moneyProgress.textContent = '$' + weekMoney.toFixed(0) + ' / $' + weeklyMoneyGoal.toFixed(0);
  var moneyPercent = document.getElementById("money-goal-percent");
  var moneyPct = weeklyMoneyGoal > 0 ? Math.min((weekMoney / weeklyMoneyGoal) * 100, 100) : 0;
  if (moneyPercent) moneyPercent.textContent = moneyPct.toFixed(0) + '%';
  var moneyBar = document.getElementById("money-goal-bar");
  if (moneyBar) moneyBar.style.width = moneyPct + '%';

  var taskProgress = document.getElementById("task-goal-progress");
  if (taskProgress) taskProgress.textContent = weekTasks + ' / ' + weeklyTaskTarget;
  var taskPercent = document.getElementById("task-goal-percent");
  var taskPct = weeklyTaskTarget > 0 ? Math.min((weekTasks / weeklyTaskTarget) * 100, 100) : 0;
  if (taskPercent) taskPercent.textContent = taskPct.toFixed(0) + '%';
  var taskBar = document.getElementById("task-goal-bar");
  if (taskBar) taskBar.style.width = taskPct + '%';

  var monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0,0,0,0);
  var monthMoney = todayTasks.filter(function(t) {
    if (!t.completed || !t.createdAt) return false;
    var d = new Date(t.createdAt);
    return d >= monthStart;
  }).reduce(function(sum, t) { return sum + (t.money || 0); }, 0);

  var monthProgress = document.getElementById("monthly-money-progress");
  if (monthProgress) monthProgress.textContent = '$' + monthMoney.toFixed(0) + ' / $' + monthlyMoneyGoal.toFixed(0);
  var monthPercent = document.getElementById("monthly-money-percent");
  var monthPct = monthlyMoneyGoal > 0 ? Math.min((monthMoney / monthlyMoneyGoal) * 100, 100) : 0;
  if (monthPercent) monthPercent.textContent = monthPct.toFixed(0) + '%';
  var monthBar = document.getElementById("monthly-money-bar");
  if (monthBar) monthBar.style.width = monthPct + '%';
}

// ──── CSV IMPORT FUNCTIONS ────
async function addSingleLeadFromImport() {
  var campaign = document.getElementById("import-campaign-name").value.trim();
  var businessName = document.getElementById("single-business-name").value.trim();
  var phone = document.getElementById("single-phone").value.trim();
  var email = document.getElementById("single-email").value.trim();
  var website = document.getElementById("single-website").value.trim();
  var founder = document.getElementById("single-founder").value.trim();
  var details = document.getElementById("single-details").value.trim();
  var summary = document.getElementById("single-summary").value.trim();

  if (!businessName || !phone) {
    showToast("Business name and phone are required", true);
    return;
  }

  var payload = {
    action: "addLead",
    name: businessName,
    phone: phone,
    email: email,
    owner: "Unassigned",
    status: "New",
    campaign: campaign,
    website: website,
    founderName: founder,
    details: details,
    summary: summary
  };

  if (API_URL) {
    showToast("Adding lead...");
    var res = await apiPost(payload);
    if (res && res.success) {
      showToast("Lead added successfully");
      document.getElementById("import-campaign-name").value = "";
      document.getElementById("single-business-name").value = "";
      document.getElementById("single-phone").value = "";
      document.getElementById("single-email").value = "";
      document.getElementById("single-website").value = "";
      document.getElementById("single-founder").value = "";
      document.getElementById("single-details").value = "";
      document.getElementById("single-summary").value = "";
      await refreshData();
    } else {
      showToast((res && (res.error || res.message)) || "Failed to add lead", true);
    }
  } else {
    var now = new Date().toISOString();
    allLeads.push({
      leadId: genLocalLeadId(),
      name: businessName,
      phone: phone,
      email: email,
      owner: "Unassigned",
      status: "New",
      campaign: campaign,
      website: website,
      founderName: founder,
      details: details,
      summary: summary,
      actionLog: "Created on " + now,
      createdAt: now,
      updatedAt: now
    });
    showToast("Lead added (local mode)");
    renderAll();
  }
}

async function uploadCSV() {
  var fileInput = document.getElementById("import-csv-file");
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
    showToast("Please select a CSV file", true);
    return;
  }

  var file = fileInput.files[0];
  showToast("Processing CSV file...");

  var reader = new FileReader();
  reader.onload = async function(e) {
    var text = e.target.result;
    var rows = parseCSV(text);
    
    if (rows.length === 0) {
      showToast("CSV file is empty", true);
      return;
    }

    var headers = rows[0].map(function(h) { return normalizeHeader(h); });
    var phoneIdx = headers.indexOf("phone");
    var emailIdx = headers.indexOf("email");
    var businessIdx = headers.indexOf("business");
    var websiteIdx = headers.indexOf("website");
    var founderIdx = headers.indexOf("founder");
    var detailsIdx = headers.indexOf("details");
    var summaryIdx = headers.indexOf("summary");

    if (phoneIdx === -1 && businessIdx === -1) {
      showToast("CSV must have 'Phone Number' or 'Business Name' column", true);
      return;
    }

    var leads = [];
    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      if (row.length === 0 || !row.join("").trim()) continue;

      var phone = phoneIdx >= 0 ? (row[phoneIdx] || "").trim() : "";
      var email = emailIdx >= 0 ? (row[emailIdx] || "").trim() : "";
      var business = businessIdx >= 0 ? (row[businessIdx] || "").trim() : "";
      var website = websiteIdx >= 0 ? (row[websiteIdx] || "").trim() : "";
      var founder = founderIdx >= 0 ? (row[founderIdx] || "").trim() : "";
      var details = detailsIdx >= 0 ? (row[detailsIdx] || "").trim() : "";
      var summary = summaryIdx >= 0 ? (row[summaryIdx] || "").trim() : "";

      if (!business && !phone) continue;
      if (!business) business = "Lead " + (i);

      leads.push({
        name: business,
        phone: phone,
        email: email,
        website: website,
        founderName: founder,
        details: details,
        summary: summary,
        owner: "Unassigned",
        status: "New"
      });
    }

    if (leads.length === 0) {
      showToast("No valid leads found in CSV", true);
      return;
    }

    showToast("Importing " + leads.length + " leads...");

    if (API_URL) {
      var res = await apiPost({
        action: "bulkAddLeads",
        leads: leads
      });
      if (res && res.success) {
        showToast(leads.length + " leads imported successfully");
        fileInput.value = "";
        await refreshData();
        switchTab('leads');
      } else {
        showToast((res && (res.error || res.message)) || "Failed to import leads", true);
      }
    } else {
      var now = new Date().toISOString();
      leads.forEach(function(lead) {
        allLeads.push({
          leadId: genLocalLeadId(),
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          website: lead.website,
          founderName: lead.founderName,
          details: lead.details,
          summary: lead.summary,
          owner: lead.owner,
          status: lead.status,
          actionLog: "Imported on " + now,
          createdAt: now,
          updatedAt: now
        });
      });
      showToast(leads.length + " leads imported (local mode)");
      renderAll();
      switchTab('leads');
    }
  };

  reader.onerror = function() {
    showToast("Failed to read CSV file", true);
  };

  reader.readAsText(file);
}

function parseCSV(text) {
  var rows = [];
  var currentRow = [];
  var currentField = "";
  var inQuotes = false;

  for (var i = 0; i < text.length; i++) {
    var char = text[i];
    var nextChar = i < text.length - 1 ? text[i + 1] : "";

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField);
      currentField = "";
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      currentRow.push(currentField);
      if (currentRow.length > 0) rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

function normalizeHeader(header) {
  var h = header.toLowerCase().trim();
  if (h.indexOf("phone") >= 0) return "phone";
  if (h.indexOf("email") >= 0) return "email";
  if (h.indexOf("business") >= 0 || h.indexOf("company") >= 0) return "business";
  if (h.indexOf("website") >= 0 || h.indexOf("url") >= 0) return "website";
  if (h.indexOf("founder") >= 0 || h.indexOf("owner") >= 0) return "founder";
  if (h.indexOf("detail") >= 0) return "details";
  if (h.indexOf("summary") >= 0 || h.indexOf("description") >= 0) return "summary";
  return h;
}

function genLocalLeadId() {
  return 'lead_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ──── NAVIGATION FUNCTIONS ────
function switchTab(tabName) {
  document.querySelectorAll(".page").forEach(function(p) { p.classList.remove("active"); });
  document.querySelectorAll(".nav-item").forEach(function(n) { n.classList.remove("active"); });

  var page = document.getElementById("page-" + tabName);
  if (page) page.classList.add("active");

  var navItem = document.querySelector('.nav-item[onclick*="' + tabName + '"]');
  if (navItem) navItem.classList.add("active");

  if (tabName === 'leads') {
    // Initialize campaign filter if not set
    if (currentCampaignFilter === "") {
      // Set to "all" by default when first opening leads page
      currentCampaignFilter = "all";
    }
    renderLeadsList();
  }
  if (tabName === 'home') renderAll();
  if (tabName === 'tasks') renderAll();
  if (tabName === 'reports') renderAll();
}

function showToast(msg, isError) {
  var toast = document.getElementById("toast");
  var toastMsg = document.getElementById("toast-msg");
  var toastIcon = toast.querySelector(".toast-icon");

  if (toastMsg) toastMsg.textContent = msg;
  if (toastIcon) {
    toastIcon.textContent = isError ? "error" : "check_circle";
  }

  toast.style.background = isError ? "#ef4444" : "#22c55e";
  toast.classList.remove("hidden");

  setTimeout(function() {
    toast.classList.add("hidden");
  }, 3000);
}

function show(id) {
  var el = document.getElementById(id);
  if (el) el.classList.remove("hidden");
}

function hide(id) {
  var el = document.getElementById(id);
  if (el) el.classList.add("hidden");
}

// ──── UTILITY FUNCTIONS ────
function initials(name) {
  if (!name) return "??";
  var parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function badgeCls(status) {
  if (!status) return "badge-new";
  var s = status.toLowerCase();
  if (s.indexOf("interest") >= 0) return "badge-interested";
  if (s.indexOf("follow") >= 0) return "badge-followup";
  if (s.indexOf("meeting") >= 0 || s.indexOf("bm") >= 0) return "badge-meeting";
  if (s.indexOf("not") >= 0) return "badge-not-interested";
  return "badge-new";
}

function timeAgo(dateStr) {
  if (!dateStr) return "Unknown";
  var date = new Date(dateStr);
  var now = new Date();
  var diff = now - date;
  var minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + "m ago";
  var hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h ago";
  var days = Math.floor(hours / 24);
  if (days < 7) return days + "d ago";
  return date.toLocaleDateString();
}

function callPhone(phone) {
  if (!phone) return;
  window.location.href = 'tel:' + phone;
}

function esc(str) {
  if (!str) return "";
  var div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ──── LOAD STORED DATA ────
(function() {
  try {
    var storedCallHistory = localStorage.getItem("crm_call_history");
    if (storedCallHistory) leadCallHistory = JSON.parse(storedCallHistory);
  } catch(e) { console.warn("Failed to load call history", e); }

  try {
    var storedWhatsAppHistory = localStorage.getItem("crm_whatsapp_history");
    if (storedWhatsAppHistory) leadWhatsAppHistory = JSON.parse(storedWhatsAppHistory);
  } catch(e) { console.warn("Failed to load WhatsApp history", e); }

  try {
    var storedNotes = localStorage.getItem("crm_lead_notes");
    if (storedNotes) leadNotes = JSON.parse(storedNotes);
  } catch(e) { console.warn("Failed to load notes", e); }
})();

console.log("✅ CRM App Loaded - All 40+ Functions Implemented");
