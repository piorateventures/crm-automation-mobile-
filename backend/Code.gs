// ============================================================
// Automated CRM — High-Performance Google Apps Script Backend
// ============================================================

const SHEETS = {
  LEADS: "Leads",
  TASKS: "Tasks",
  DAILY: "Daily_Tracking"
};

const HEADERS = {
  LEADS: ["Lead_ID", "Name", "Phone", "Email", "Business_Name", "Website", "Details", "Summary", "Founder_Name", "Campaign", "Status", "Owner", "Notes", "Action_Log", "Created_At", "Updated_At"],
  TASKS: ["Task_ID", "Description", "Version", "Importance", "Money_Impact", "Completed", "Timer_Seconds", "Created_At", "Updated_At"],
  DAILY: ["Date", "New_Leads", "Tasks_Completed", "Money_Earned", "Calls_Made", "BM_Meetings", "Status_Changes"]
};

// ------------------------------------------------------------------
// Core Utilities
// ------------------------------------------------------------------

function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  
  var lastCol = sheet.getLastColumn();
  if (sheet.getLastRow() === 0 || lastCol === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    return sheet;
  }
  
  var existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var existingMap = {};
  for (var i = 0; i < existingHeaders.length; i++) {
    if (existingHeaders[i]) existingMap[String(existingHeaders[i]).trim()] = true;
  }
  
  var toAppend = [];
  for (var j = 0; j < headers.length; j++) {
    if (!existingMap[headers[j]]) toAppend.push(headers[j]);
  }
  
  if (toAppend.length > 0) {
    sheet.getRange(1, lastCol + 1, 1, toAppend.length).setValues([toAppend]);
    sheet.getRange(1, 1, 1, lastCol + toAppend.length).setFontWeight("bold");
  }
  return sheet;
}

function getHeaderMap(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) return {};
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    var h = String(headers[i] || "").trim();
    if (h) map[h] = i;
  }
  return map;
}

function generateId(sheet, prefix) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return prefix + "-001";
  var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var maxNum = 0;
  for (var i = 0; i < data.length; i++) {
    var m = String(data[i][0] || "").match(new RegExp(prefix + "-(\\d+)", "i"));
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return prefix + "-" + String(maxNum + 1).padStart(3, "0");
}

function now() {
  return new Date().toISOString();
}

function todayDateString() {
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, '0') + "-" + String(d.getDate()).padStart(2, '0');
}

// ------------------------------------------------------------------
// Routing
// ------------------------------------------------------------------

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "getAllData";
  var result;
  try {
    switch (action) {
      case "getAllData":
        result = getAllData();
        break;
      case "getTargets":
        result = getTargets();
        break;
      case "setup":
        result = setupAllSheets();
        break;
      default:
        result = { success: false, error: "Unknown GET action: " + action };
    }
  } catch (err) {
    result = { success: false, error: err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (ex) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: "Invalid JSON payload" })).setMimeType(ContentService.MimeType.JSON);
  }
  
  var action = body.action;
  var result;
  try {
    switch (action) {
      case "addLead": result = addLead(body); break;
      case "importLeads": result = importLeads(body); break;
      case "updateStatus": result = updateStatus(body); break;
      case "logCall": result = logCall(body); break;
      case "logWhatsApp": result = logWhatsApp(body); break;
      case "editLead": result = editLead(body); break;
      case "deleteLead": result = deleteLead(body); break;
      case "saveNotes": result = saveLeadNotes(body); break;
      
      // Tasks
      case "syncTasks": result = syncTasks(body); break;
      case "updateTargets": result = updateTargets(body); break;
      
      default:
        result = { success: false, error: "Unknown POST action: " + action };
    }
  } catch (err) {
    result = { success: false, error: err.message, stack: err.stack };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

// ------------------------------------------------------------------
// Setup
// ------------------------------------------------------------------

function setupAllSheets() {
  var ss = getSpreadsheet();
  ensureSheet(ss, SHEETS.LEADS, HEADERS.LEADS);
  ensureSheet(ss, SHEETS.TASKS, HEADERS.TASKS);
  ensureSheet(ss, SHEETS.DAILY, HEADERS.DAILY);
  return { success: true, message: "Sheets configured automatically." };
}

// ------------------------------------------------------------------
// Get All Data (Fast Load)
// ------------------------------------------------------------------

function getAllData() {
  var ss = getSpreadsheet();
  var leadsSheet = ss.getSheetByName(SHEETS.LEADS);
  var tasksSheet = ss.getSheetByName(SHEETS.TASKS);
  
  if (!leadsSheet || !tasksSheet) {
    setupAllSheets();
    leadsSheet = ss.getSheetByName(SHEETS.LEADS);
    tasksSheet = ss.getSheetByName(SHEETS.TASKS);
  }

  var leads = parseSheetData(leadsSheet, HEADERS.LEADS);
  var tasks = parseSheetData(tasksSheet, HEADERS.TASKS);
  
  return { success: true, leads: leads, tasks: tasks };
}

// ------------------------------------------------------------------
// Targets (stored in Script Properties for simplicity)
// ------------------------------------------------------------------
function getTargets() {
  try {
    var props = PropertiesService.getScriptProperties().getProperty('CRM_TARGETS');
    if (!props) {
      var defaults = { dailyMoney:2500, weeklyMoney:15000, monthlyMoney:60000, dailyClients:5, weeklyClients:20 };
      return { success: true, targets: defaults };
    }
    var parsed = JSON.parse(props);
    return { success: true, targets: parsed };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function updateTargets(body) {
  try {
    var t = (body && body.targets) ? body.targets : null;
    if (!t) return { success: false, error: 'No targets provided' };
    // sanitize numbers
    var out = {
      dailyMoney: parseFloat(t.dailyMoney) || 0,
      weeklyMoney: parseFloat(t.weeklyMoney) || 0,
      monthlyMoney: parseFloat(t.monthlyMoney) || 0,
      dailyClients: parseInt(t.dailyClients || t.dailyClientsGoal || 0, 10) || 0,
      weeklyClients: parseInt(t.weeklyClients || t.weeklyClientsGoal || 0, 10) || 0,
      updatedAt: now()
    };
    PropertiesService.getScriptProperties().setProperty('CRM_TARGETS', JSON.stringify(out));
    return { success: true, targets: out };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

function parseSheetData(sheet, expectedHeaders) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  
  var data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = data[0];
  var hm = {};
  for (var i = 0; i < headers.length; i++) {
    hm[String(headers[i]).trim()] = i;
  }
  
  var items = [];
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    if (!row[0]) continue;
    var item = {};
    for (var h = 0; h < expectedHeaders.length; h++) {
      var key = expectedHeaders[h];
      var camelKey = key.charAt(0).toLowerCase() + key.slice(1).replace(/_([a-z])/g, function(g) { return g[1].toUpperCase(); });
      item[camelKey] = hm[key] != null ? row[hm[key]] : "";
    }
    items.push(item);
  }
  return items;
}

// ------------------------------------------------------------------
// Leads Operations
// ------------------------------------------------------------------

function addLead(body) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.LEADS, HEADERS.LEADS);
  var hm = getHeaderMap(sheet);
  
  var phone = String(body.phone || "").trim();
  if (phone) {
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][hm["Phone"] || 2]).trim() === phone) {
        return { success: false, error: "Duplicate phone number" };
      }
    }
  }

  var leadId = generateId(sheet, "LEAD");
  var timestamp = now();
  var actionLog = "Created on " + timestamp;
  if (body.campaign) actionLog += " (" + body.campaign + ")";
  
  var row = new Array(sheet.getLastColumn()).fill("");
  row[hm["Lead_ID"] || 0] = leadId;
  row[hm["Name"] || 1] = body.name || "";
  row[hm["Phone"] || 2] = phone;
  row[hm["Email"] || 3] = body.email || "";
  row[hm["Business_Name"] || 4] = body.businessName || body.name || "";
  row[hm["Website"] || 5] = body.website || "";
  row[hm["Details"] || 6] = body.details || "";
  row[hm["Summary"] || 7] = body.summary || "";
  row[hm["Founder_Name"] || 8] = body.founderName || "";
  row[hm["Campaign"] || 9] = body.campaign || "";
  row[hm["Status"] || 10] = body.status || "New";
  row[hm["Owner"] || 11] = body.owner || "Unassigned";
  row[hm["Notes"] || 12] = body.notes || "";
  row[hm["Action_Log"] || 13] = actionLog;
  row[hm["Created_At"] || 14] = timestamp;
  row[hm["Updated_At"] || 15] = timestamp;

  sheet.appendRow(row);
  trackDaily("New_Leads", 1);
  return { success: true, leadId: leadId };
}

function importLeads(body) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.LEADS, HEADERS.LEADS);
  var hm = getHeaderMap(sheet);
  var leads = body.leads || [];
  if (!leads.length) return { success: false, error: "No leads provided" };

  var data = sheet.getDataRange().getValues();
  var phoneSet = {};
  for (var i = 1; i < data.length; i++) {
    var p = String(data[i][hm["Phone"] || 2]).trim();
    if (p) phoneSet[p] = true;
  }

  var nextNum = 1;
  if (data.length > 1) {
    var lastId = String(data[data.length - 1][0] || "");
    var m = lastId.match(/LEAD-(\d+)/i);
    if (m) nextNum = parseInt(m[1], 10) + 1;
  }

  var rows = [];
  var added = 0;
  for (var j = 0; j < leads.length; j++) {
    var l = leads[j];
    var phone = String(l.phone || "").trim();
    if (!phone && !l.businessName && !l.email) continue;
    if (phone && phoneSet[phone]) continue;

    var leadId = "LEAD-" + String(nextNum++).padStart(3, "0");
    var timestamp = now();
    
    var row = new Array(sheet.getLastColumn()).fill("");
    row[hm["Lead_ID"] || 0] = leadId;
    row[hm["Name"] || 1] = l.businessName || l.name || "";
    row[hm["Phone"] || 2] = phone;
    row[hm["Email"] || 3] = l.email || "";
    row[hm["Business_Name"] || 4] = l.businessName || l.name || "";
    row[hm["Website"] || 5] = l.website || "";
    row[hm["Details"] || 6] = l.details || "";
    row[hm["Summary"] || 7] = l.summary || "";
    row[hm["Founder_Name"] || 8] = l.founderName || "";
    row[hm["Campaign"] || 9] = body.campaign || l.campaign || "";
    row[hm["Status"] || 10] = "New";
    row[hm["Owner"] || 11] = "Unassigned";
    row[hm["Notes"] || 12] = "";
    row[hm["Action_Log"] || 13] = "Imported on " + timestamp;
    row[hm["Created_At"] || 14] = timestamp;
    row[hm["Updated_At"] || 15] = timestamp;

    rows.push(row);
    if (phone) phoneSet[phone] = true;
    added++;
  }

  if (rows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    trackDaily("New_Leads", rows.length);
  }
  return { success: true, imported: added };
}

function updateStatus(body) {
  return updateLeadField(body.leadId, function(row, hm) {
    var old = row[hm["Status"]];
    row[hm["Status"]] = body.status;
    row[hm["Action_Log"]] = (row[hm["Action_Log"]] || "") + " | " + now() + ": " + old + " → " + body.status + (body.notes ? " (" + body.notes + ")" : "");
    if (body.notes) row[hm["Notes"]] = (row[hm["Notes"]] || "") + "\n[" + now() + "] " + body.notes;
    
    if (body.status === "BM Meeting") trackDaily("BM_Meetings", 1);
    trackDaily("Status_Changes", 1);
  });
}

function saveLeadNotes(body) {
  return updateLeadField(body.leadId, function(row, hm) {
    row[hm["Notes"]] = body.notes;
  });
}

function logCall(body) {
  var res = updateLeadField(body.leadId, function(row, hm) {
    row[hm["Action_Log"]] = (row[hm["Action_Log"]] || "") + " | Call (" + (body.duration || 0) + "m): " + (body.notes || "");
  });
  if (res.success) trackDaily("Calls_Made", 1);
  return res;
}

function logWhatsApp(body) {
  return updateLeadField(body.leadId, function(row, hm) {
    row[hm["Action_Log"]] = (row[hm["Action_Log"]] || "") + " | WhatsApp (" + (body.type || "sent") + "): " + (body.notes || "");
  });
}

function editLead(body) {
  return updateLeadField(body.leadId, function(row, hm) {
    if (body.name != null) { row[hm["Name"]] = body.name; row[hm["Business_Name"]] = body.name; }
    if (body.phone != null) row[hm["Phone"]] = body.phone;
    if (body.owner != null) row[hm["Owner"]] = body.owner;
  });
}

function deleteLead(body) {
  var sheet = getSpreadsheet().getSheetByName(SHEETS.LEADS);
  if (!sheet) return { success: false };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === body.leadId) {
      sheet.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { success: false, error: "Not found" };
}

// Helper to update a lead's row efficiently
function updateLeadField(leadId, updateFn) {
  var sheet = getSpreadsheet().getSheetByName(SHEETS.LEADS);
  if (!sheet) return { success: false, error: "Sheet missing" };
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      var row = data[i];
      updateFn(row, hm);
      row[hm["Updated_At"]] = now();
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { success: true };
    }
  }
  return { success: false, error: "Lead missing" };
}

// ------------------------------------------------------------------
// Tasks Operations (Two-way full sync)
// ------------------------------------------------------------------

function syncTasks(body) {
  // Overwrites backend tasks with frontend state (frontend is master for timers)
  var tasks = body.tasks || [];
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.TASKS, HEADERS.TASKS);
  
  // To make it robust and fast, clear existing and rewrite
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
  }
  
  if (!tasks.length) return { success: true };
  
  var hm = getHeaderMap(sheet);
  var rows = [];
  var completedToday = 0;
  var moneyEarned = 0;
  
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var row = new Array(sheet.getLastColumn()).fill("");
    row[hm["Task_ID"]] = t.id || t.taskId || generateId(sheet, "TASK");
    row[hm["Description"]] = t.desc || t.description || "";
    row[hm["Version"]] = t.version || "";
    row[hm["Importance"]] = t.importance || "";
    row[hm["Money_Impact"]] = t.money || t.moneyImpact || 0;
    row[hm["Completed"]] = (t.completed === true || t.completed === "Yes") ? "Yes" : "No";
    row[hm["Timer_Seconds"]] = t.timerSeconds || 0;
    row[hm["Created_At"]] = t.createdAt || now();
    row[hm["Updated_At"]] = now();
    rows.push(row);
    
    // Quick tracking logic
    if (t.completed === true || t.completed === "Yes") {
      completedToday++;
      moneyEarned += (parseFloat(t.money || t.moneyImpact) || 0);
    }
  }
  
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
  
  // Track tasks completed & money earned today
  if (completedToday > 0) {
    trackDailyAbsolute("Tasks_Completed", completedToday);
    trackDailyAbsolute("Money_Earned", moneyEarned);
  }
  
  return { success: true };
}

// ------------------------------------------------------------------
// Daily Tracking
// ------------------------------------------------------------------

// Adds to the current daily total
function trackDaily(field, increment) {
  if (!increment) return;
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.DAILY, HEADERS.DAILY);
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var today = todayDateString();
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Date"]] === today) {
      var current = parseFloat(data[i][hm[field]]) || 0;
      sheet.getRange(i + 1, hm[field] + 1).setValue(current + increment);
      return;
    }
  }
  // Not found, append new row for today
  var row = new Array(sheet.getLastColumn()).fill(0);
  row[hm["Date"]] = today;
  row[hm[field]] = increment;
  sheet.appendRow(row);
}

// Sets the exact total for the day
function trackDailyAbsolute(field, value) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.DAILY, HEADERS.DAILY);
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var today = todayDateString();
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Date"]] === today) {
      sheet.getRange(i + 1, hm[field] + 1).setValue(value);
      return;
    }
  }
  var row = new Array(sheet.getLastColumn()).fill(0);
  row[hm["Date"]] = today;
  row[hm[field]] = value;
  sheet.appendRow(row);
}
