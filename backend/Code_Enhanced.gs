// ============================================================
// ENHANCED CRM Backend - Google Apps Script
// Version 2.0 - With Call/WhatsApp/Email Tracking & Bulk Import Fix
// ============================================================

const SHEETS = {
  LEADS: "Leads",
  TASKS: "Tasks",
  DAILY: "Daily_Tracking",
  CALLS: "Call_History",
  WHATSAPP: "WhatsApp_History",
  EMAILS: "Email_History",
  INTERACTIONS: "All_Interactions"
};

const HEADERS = {
  LEADS: ["Lead_ID", "Name", "Phone", "Email", "Business_Name", "Website", "Details", "Summary", "Founder_Name", "Campaign", "Status", "Owner", "Notes", "Action_Log", "Created_At", "Updated_At", "Last_Call_Date", "Last_WhatsApp_Date", "Last_Email_Date", "Total_Calls", "Total_WhatsApp", "Total_Emails", "Total_Interactions"],
  TASKS: ["Task_ID", "Description", "Version", "Importance", "Money_Impact", "Completed", "Timer_Seconds", "Created_At", "Updated_At"],
  DAILY: ["Date", "New_Leads", "Tasks_Completed", "Money_Earned", "Calls_Made", "WhatsApp_Sent", "Emails_Sent", "BM_Meetings", "Status_Changes"],
  CALLS: ["Call_ID", "Lead_ID", "Lead_Name", "Phone", "Call_Date", "Duration_Minutes", "Notes", "Created_At"],
  WHATSAPP: ["WhatsApp_ID", "Lead_ID", "Lead_Name", "Phone", "Message_Type", "Message_Date", "Notes", "Created_At"],
  EMAILS: ["Email_ID", "Lead_ID", "Lead_Name", "Email_Address", "Subject", "Email_Date", "Notes", "Created_At"],
  INTERACTIONS: ["Interaction_ID", "Lead_ID", "Lead_Name", "Type", "Date", "Details", "Created_At"]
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
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#4285f4").setFontColor("#ffffff");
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
    sheet.getRange(1, 1, 1, lastCol + toAppend.length).setFontWeight("bold").setBackground("#4285f4").setFontColor("#ffffff");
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
      case "getLeadDetail":
        result = getLeadDetail(e.parameter.leadId);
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
    result = { success: false, error: err.message, stack: err.stack };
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
      // Lead Operations
      case "addLead": result = addLead(body); break;
      case "bulkAddLeads": result = bulkAddLeads(body); break;
      case "importLeads": result = bulkAddLeads(body); break; // Alias
      case "updateStatus": result = updateStatus(body); break;
      case "editLead": result = editLead(body); break;
      case "deleteLead": result = deleteLead(body); break;
      case "saveNotes": result = saveLeadNotes(body); break;
      
      // Communication Tracking
      case "recordCall": result = recordCall(body); break;
      case "logCall": result = recordCall(body); break; // Alias
      case "recordWhatsApp": result = recordWhatsApp(body); break;
      case "logWhatsApp": result = recordWhatsApp(body); break; // Alias
      case "recordEmail": result = recordEmail(body); break;
      case "getLeadInteractions": result = getLeadInteractions(body); break;
      
      // Task Operations
      case "addTask": result = addTask(body); break;
      case "updateTask": result = updateTask(body); break;
      case "deleteTask": result = deleteTask(body); break;
      case "syncTasks": result = syncTasks(body); break;
      
      // Targets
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
  ensureSheet(ss, SHEETS.CALLS, HEADERS.CALLS);
  ensureSheet(ss, SHEETS.WHATSAPP, HEADERS.WHATSAPP);
  ensureSheet(ss, SHEETS.EMAILS, HEADERS.EMAILS);
  ensureSheet(ss, SHEETS.INTERACTIONS, HEADERS.INTERACTIONS);
  return { success: true, message: "All sheets configured with enhanced tracking." };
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
// Get Lead Detail with All Interactions
// ------------------------------------------------------------------

function getLeadDetail(leadId) {
  if (!leadId) return { success: false, error: "Lead ID required" };
  
  var ss = getSpreadsheet();
  var leadsSheet = ss.getSheetByName(SHEETS.LEADS);
  if (!leadsSheet) return { success: false, error: "Leads sheet not found" };
  
  var data = leadsSheet.getDataRange().getValues();
  var hm = getHeaderMap(leadsSheet);
  var lead = null;
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      lead = {};
      for (var key in hm) {
        var camelKey = key.charAt(0).toLowerCase() + key.slice(1).replace(/_([a-z])/g, function(g) { return g[1].toUpperCase(); });
        lead[camelKey] = data[i][hm[key]];
      }
      break;
    }
  }
  
  if (!lead) return { success: false, error: "Lead not found" };
  
  // Get all interactions
  var calls = getLeadCalls(leadId);
  var whatsapp = getLeadWhatsApp(leadId);
  var emails = getLeadEmails(leadId);
  var statusHistory = parseActionLog(lead.actionLog || "");
  
  return {
    success: true,
    lead: lead,
    calls: calls,
    whatsapp: whatsapp,
    emails: emails,
    statusHistory: statusHistory,
    stats: {
      totalCalls: calls.length,
      totalWhatsApp: whatsapp.length,
      totalEmails: emails.length,
      totalInteractions: calls.length + whatsapp.length + emails.length
    }
  };
}

function getLeadCalls(leadId) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.CALLS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var calls = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      calls.push({
        callId: data[i][hm["Call_ID"]],
        leadId: data[i][hm["Lead_ID"]],
        leadName: data[i][hm["Lead_Name"]],
        phone: data[i][hm["Phone"]],
        callDate: data[i][hm["Call_Date"]],
        duration: data[i][hm["Duration_Minutes"]],
        notes: data[i][hm["Notes"]],
        createdAt: data[i][hm["Created_At"]]
      });
    }
  }
  
  return calls.sort(function(a, b) {
    return new Date(b.callDate) - new Date(a.callDate);
  });
}

function getLeadWhatsApp(leadId) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.WHATSAPP);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var messages = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      messages.push({
        whatsAppId: data[i][hm["WhatsApp_ID"]],
        leadId: data[i][hm["Lead_ID"]],
        leadName: data[i][hm["Lead_Name"]],
        phone: data[i][hm["Phone"]],
        type: data[i][hm["Message_Type"]],
        messageDate: data[i][hm["Message_Date"]],
        notes: data[i][hm["Notes"]],
        createdAt: data[i][hm["Created_At"]]
      });
    }
  }
  
  return messages.sort(function(a, b) {
    return new Date(b.messageDate) - new Date(a.messageDate);
  });
}

function getLeadEmails(leadId) {
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.EMAILS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var emails = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      emails.push({
        emailId: data[i][hm["Email_ID"]],
        leadId: data[i][hm["Lead_ID"]],
        leadName: data[i][hm["Lead_Name"]],
        emailAddress: data[i][hm["Email_Address"]],
        subject: data[i][hm["Subject"]],
        emailDate: data[i][hm["Email_Date"]],
        notes: data[i][hm["Notes"]],
        createdAt: data[i][hm["Created_At"]]
      });
    }
  }
  
  return emails.sort(function(a, b) {
    return new Date(b.emailDate) - new Date(a.emailDate);
  });
}

function parseActionLog(log) {
  if (!log) return [];
  var entries = log.split("|").map(function(e) { return e.trim(); }).filter(function(e) { return e; });
  return entries.map(function(entry) {
    return { text: entry, timestamp: extractTimestamp(entry) };
  });
}

function extractTimestamp(text) {
  var match = text.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/);
  return match ? match[1] : "";
}

// ------------------------------------------------------------------
// Lead Operations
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
        return { success: false, error: "Duplicate phone number: " + phone };
      }
    }
  }

  var leadId = generateId(sheet, "LEAD");
  var timestamp = now();
  var actionLog = "Created on " + timestamp;
  if (body.campaign) actionLog += " (Campaign: " + body.campaign + ")";
  
  var row = new Array(sheet.getLastColumn()).fill("");
  row[hm["Lead_ID"] || 0] = leadId;
  row[hm["Name"] || 1] = body.name || body.businessName || "";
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
  row[hm["Last_Call_Date"] || 16] = "";
  row[hm["Last_WhatsApp_Date"] || 17] = "";
  row[hm["Last_Email_Date"] || 18] = "";
  row[hm["Total_Calls"] || 19] = 0;
  row[hm["Total_WhatsApp"] || 20] = 0;
  row[hm["Total_Emails"] || 21] = 0;
  row[hm["Total_Interactions"] || 22] = 0;

  sheet.appendRow(row);
  trackDaily("New_Leads", 1);
  return { success: true, leadId: leadId, message: "Lead added successfully" };
}

function bulkAddLeads(body) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.LEADS, HEADERS.LEADS);
  var hm = getHeaderMap(sheet);
  var leads = body.leads || [];
  
  if (!leads.length) return { success: false, error: "No leads provided" };

  // Get existing phones to avoid duplicates
  var data = sheet.getDataRange().getValues();
  var phoneSet = {};
  var emailSet = {};
  for (var i = 1; i < data.length; i++) {
    var p = String(data[i][hm["Phone"] || 2]).trim();
    var e = String(data[i][hm["Email"] || 3]).trim();
    if (p) phoneSet[p] = true;
    if (e) emailSet[e] = true;
  }

  // Generate next ID
  var nextNum = 1;
  if (data.length > 1) {
    var lastId = String(data[data.length - 1][0] || "");
    var m = lastId.match(/LEAD-(\d+)/i);
    if (m) nextNum = parseInt(m[1], 10) + 1;
  }

  var rows = [];
  var added = 0;
  var skipped = 0;
  var errors = [];
  
  for (var j = 0; j < leads.length; j++) {
    var l = leads[j];
    var phone = String(l.phone || "").trim();
    var email = String(l.email || "").trim();
    var businessName = l.businessName || l.name || "";
    
    // Skip if no identifying information
    if (!phone && !email && !businessName) {
      skipped++;
      errors.push("Row " + (j + 1) + ": No phone, email, or business name");
      continue;
    }
    
    // Check for duplicates
    if (phone && phoneSet[phone]) {
      skipped++;
      errors.push("Row " + (j + 1) + ": Duplicate phone " + phone);
      continue;
    }
    
    if (email && emailSet[email]) {
      skipped++;
      errors.push("Row " + (j + 1) + ": Duplicate email " + email);
      continue;
    }

    var leadId = "LEAD-" + String(nextNum++).padStart(3, "0");
    var timestamp = now();
    var actionLog = "Bulk imported on " + timestamp;
    if (body.campaign || l.campaign) actionLog += " (Campaign: " + (body.campaign || l.campaign) + ")";
    
    var row = new Array(sheet.getLastColumn()).fill("");
    row[hm["Lead_ID"] || 0] = leadId;
    row[hm["Name"] || 1] = businessName;
    row[hm["Phone"] || 2] = phone;
    row[hm["Email"] || 3] = email;
    row[hm["Business_Name"] || 4] = businessName;
    row[hm["Website"] || 5] = l.website || "";
    row[hm["Details"] || 6] = l.details || "";
    row[hm["Summary"] || 7] = l.summary || "";
    row[hm["Founder_Name"] || 8] = l.founderName || l.founder || "";
    row[hm["Campaign"] || 9] = body.campaign || l.campaign || "";
    row[hm["Status"] || 10] = "New";
    row[hm["Owner"] || 11] = l.owner || "Unassigned";
    row[hm["Notes"] || 12] = "";
    row[hm["Action_Log"] || 13] = actionLog;
    row[hm["Created_At"] || 14] = timestamp;
    row[hm["Updated_At"] || 15] = timestamp;
    row[hm["Last_Call_Date"] || 16] = "";
    row[hm["Last_WhatsApp_Date"] || 17] = "";
    row[hm["Last_Email_Date"] || 18] = "";
    row[hm["Total_Calls"] || 19] = 0;
    row[hm["Total_WhatsApp"] || 20] = 0;
    row[hm["Total_Emails"] || 21] = 0;
    row[hm["Total_Interactions"] || 22] = 0;

    rows.push(row);
    if (phone) phoneSet[phone] = true;
    if (email) emailSet[email] = true;
    added++;
  }

  if (rows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    trackDaily("New_Leads", rows.length);
  }
  
  return { 
    success: true, 
    imported: added, 
    skipped: skipped,
    total: leads.length,
    errors: errors.length > 0 ? errors : null,
    message: "Successfully imported " + added + " leads" + (skipped > 0 ? ", skipped " + skipped : "")
  };
}

// ------------------------------------------------------------------
// Communication Tracking
// ------------------------------------------------------------------

function recordCall(body) {
  if (!body.leadId) return { success: false, error: "Lead ID required" };
  
  var ss = getSpreadsheet();
  var callsSheet = ensureSheet(ss, SHEETS.CALLS, HEADERS.CALLS);
  var leadsSheet = ss.getSheetByName(SHEETS.LEADS);
  
  // Get lead info
  var leadData = leadsSheet.getDataRange().getValues();
  var leadHm = getHeaderMap(leadsSheet);
  var leadName = "";
  var leadPhone = "";
  var leadRowIndex = -1;
  
  for (var i = 1; i < leadData.length; i++) {
    if (leadData[i][leadHm["Lead_ID"]] === body.leadId) {
      leadName = leadData[i][leadHm["Name"]];
      leadPhone = leadData[i][leadHm["Phone"]];
      leadRowIndex = i + 1;
      break;
    }
  }
  
  if (leadRowIndex === -1) return { success: false, error: "Lead not found" };
  
  // Add call record
  var callId = generateId(callsSheet, "CALL");
  var timestamp = now();
  var callDate = body.datetime || body.callDate || timestamp;
  var duration = parseInt(body.duration || 0, 10);
  var notes = body.notes || "";
  
  var hm = getHeaderMap(callsSheet);
  var row = new Array(callsSheet.getLastColumn()).fill("");
  row[hm["Call_ID"]] = callId;
  row[hm["Lead_ID"]] = body.leadId;
  row[hm["Lead_Name"]] = leadName;
  row[hm["Phone"]] = leadPhone;
  row[hm["Call_Date"]] = callDate;
  row[hm["Duration_Minutes"]] = duration;
  row[hm["Notes"]] = notes;
  row[hm["Created_At"]] = timestamp;
  
  callsSheet.appendRow(row);
  
  // Update lead record
  var leadRow = leadData[leadRowIndex - 1];
  leadRow[leadHm["Last_Call_Date"]] = callDate;
  leadRow[leadHm["Total_Calls"]] = (parseInt(leadRow[leadHm["Total_Calls"]] || 0, 10)) + 1;
  leadRow[leadHm["Total_Interactions"]] = (parseInt(leadRow[leadHm["Total_Interactions"]] || 0, 10)) + 1;
  leadRow[leadHm["Action_Log"]] = (leadRow[leadHm["Action_Log"]] || "") + " | Call (" + duration + "m): " + notes;
  leadRow[leadHm["Updated_At"]] = timestamp;
  
  leadsSheet.getRange(leadRowIndex, 1, 1, leadRow.length).setValues([leadRow]);
  
  // Track daily
  trackDaily("Calls_Made", 1);
  
  // Log to interactions
  logInteraction(body.leadId, leadName, "Call", callDate, duration + " minutes - " + notes);
  
  return { success: true, callId: callId, message: "Call recorded successfully" };
}

function recordWhatsApp(body) {
  if (!body.leadId) return { success: false, error: "Lead ID required" };
  
  var ss = getSpreadsheet();
  var whatsappSheet = ensureSheet(ss, SHEETS.WHATSAPP, HEADERS.WHATSAPP);
  var leadsSheet = ss.getSheetByName(SHEETS.LEADS);
  
  // Get lead info
  var leadData = leadsSheet.getDataRange().getValues();
  var leadHm = getHeaderMap(leadsSheet);
  var leadName = "";
  var leadPhone = "";
  var leadRowIndex = -1;
  
  for (var i = 1; i < leadData.length; i++) {
    if (leadData[i][leadHm["Lead_ID"]] === body.leadId) {
      leadName = leadData[i][leadHm["Name"]];
      leadPhone = leadData[i][leadHm["Phone"]];
      leadRowIndex = i + 1;
      break;
    }
  }
  
  if (leadRowIndex === -1) return { success: false, error: "Lead not found" };
  
  // Add WhatsApp record
  var whatsappId = generateId(whatsappSheet, "WA");
  var timestamp = now();
  var messageDate = body.datetime || body.messageDate || timestamp;
  var type = body.type || "sent";
  var notes = body.notes || "";
  
  var hm = getHeaderMap(whatsappSheet);
  var row = new Array(whatsappSheet.getLastColumn()).fill("");
  row[hm["WhatsApp_ID"]] = whatsappId;
  row[hm["Lead_ID"]] = body.leadId;
  row[hm["Lead_Name"]] = leadName;
  row[hm["Phone"]] = leadPhone;
  row[hm["Message_Type"]] = type;
  row[hm["Message_Date"]] = messageDate;
  row[hm["Notes"]] = notes;
  row[hm["Created_At"]] = timestamp;
  
  whatsappSheet.appendRow(row);
  
  // Update lead record
  var leadRow = leadData[leadRowIndex - 1];
  leadRow[leadHm["Last_WhatsApp_Date"]] = messageDate;
  leadRow[leadHm["Total_WhatsApp"]] = (parseInt(leadRow[leadHm["Total_WhatsApp"]] || 0, 10)) + 1;
  leadRow[leadHm["Total_Interactions"]] = (parseInt(leadRow[leadHm["Total_Interactions"]] || 0, 10)) + 1;
  leadRow[leadHm["Action_Log"]] = (leadRow[leadHm["Action_Log"]] || "") + " | WhatsApp (" + type + "): " + notes;
  leadRow[leadHm["Updated_At"]] = timestamp;
  
  leadsSheet.getRange(leadRowIndex, 1, 1, leadRow.length).setValues([leadRow]);
  
  // Track daily
  trackDaily("WhatsApp_Sent", 1);
  
  // Log to interactions
  logInteraction(body.leadId, leadName, "WhatsApp", messageDate, type + " - " + notes);
  
  return { success: true, whatsappId: whatsappId, message: "WhatsApp interaction recorded successfully" };
}

function recordEmail(body) {
  if (!body.leadId) return { success: false, error: "Lead ID required" };
  
  var ss = getSpreadsheet();
  var emailsSheet = ensureSheet(ss, SHEETS.EMAILS, HEADERS.EMAILS);
  var leadsSheet = ss.getSheetByName(SHEETS.LEADS);
  
  // Get lead info
  var leadData = leadsSheet.getDataRange().getValues();
  var leadHm = getHeaderMap(leadsSheet);
  var leadName = "";
  var leadEmail = "";
  var leadRowIndex = -1;
  
  for (var i = 1; i < leadData.length; i++) {
    if (leadData[i][leadHm["Lead_ID"]] === body.leadId) {
      leadName = leadData[i][leadHm["Name"]];
      leadEmail = leadData[i][leadHm["Email"]];
      leadRowIndex = i + 1;
      break;
    }
  }
  
  if (leadRowIndex === -1) return { success: false, error: "Lead not found" };
  if (!leadEmail) return { success: false, error: "Lead has no email address" };
  
  // Add email record
  var emailId = generateId(emailsSheet, "EMAIL");
  var timestamp = now();
  var emailDate = body.datetime || body.emailDate || timestamp;
  var subject = body.subject || "No subject";
  var notes = body.notes || body.body || "";
  
  var hm = getHeaderMap(emailsSheet);
  var row = new Array(emailsSheet.getLastColumn()).fill("");
  row[hm["Email_ID"]] = emailId;
  row[hm["Lead_ID"]] = body.leadId;
  row[hm["Lead_Name"]] = leadName;
  row[hm["Email_Address"]] = leadEmail;
  row[hm["Subject"]] = subject;
  row[hm["Email_Date"]] = emailDate;
  row[hm["Notes"]] = notes;
  row[hm["Created_At"]] = timestamp;
  
  emailsSheet.appendRow(row);
  
  // Update lead record
  var leadRow = leadData[leadRowIndex - 1];
  leadRow[leadHm["Last_Email_Date"]] = emailDate;
  leadRow[leadHm["Total_Emails"]] = (parseInt(leadRow[leadHm["Total_Emails"]] || 0, 10)) + 1;
  leadRow[leadHm["Total_Interactions"]] = (parseInt(leadRow[leadHm["Total_Interactions"]] || 0, 10)) + 1;
  leadRow[leadHm["Action_Log"]] = (leadRow[leadHm["Action_Log"]] || "") + " | Email: " + subject;
  leadRow[leadHm["Updated_At"]] = timestamp;
  
  leadsSheet.getRange(leadRowIndex, 1, 1, leadRow.length).setValues([leadRow]);
  
  // Track daily
  trackDaily("Emails_Sent", 1);
  
  // Log to interactions
  logInteraction(body.leadId, leadName, "Email", emailDate, subject + " - " + notes);
  
  return { success: true, emailId: emailId, message: "Email recorded successfully" };
}

function logInteraction(leadId, leadName, type, date, details) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.INTERACTIONS, HEADERS.INTERACTIONS);
  
  var interactionId = generateId(sheet, "INT");
  var hm = getHeaderMap(sheet);
  
  var row = new Array(sheet.getLastColumn()).fill("");
  row[hm["Interaction_ID"]] = interactionId;
  row[hm["Lead_ID"]] = leadId;
  row[hm["Lead_Name"]] = leadName;
  row[hm["Type"]] = type;
  row[hm["Date"]] = date;
  row[hm["Details"]] = details;
  row[hm["Created_At"]] = now();
  
  sheet.appendRow(row);
}

function getLeadInteractions(body) {
  if (!body.leadId) return { success: false, error: "Lead ID required" };
  
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.INTERACTIONS);
  if (!sheet || sheet.getLastRow() <= 1) return { success: true, interactions: [] };
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  var interactions = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === body.leadId) {
      interactions.push({
        interactionId: data[i][hm["Interaction_ID"]],
        leadId: data[i][hm["Lead_ID"]],
        leadName: data[i][hm["Lead_Name"]],
        type: data[i][hm["Type"]],
        date: data[i][hm["Date"]],
        details: data[i][hm["Details"]],
        createdAt: data[i][hm["Created_At"]]
      });
    }
  }
  
  interactions.sort(function(a, b) {
    return new Date(b.date) - new Date(a.date);
  });
  
  return { success: true, interactions: interactions };
}

// ------------------------------------------------------------------
// Lead Update Operations
// ------------------------------------------------------------------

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

function editLead(body) {
  return updateLeadField(body.leadId, function(row, hm) {
    if (body.name != null) { row[hm["Name"]] = body.name; row[hm["Business_Name"]] = body.name; }
    if (body.phone != null) row[hm["Phone"]] = body.phone;
    if (body.email != null) row[hm["Email"]] = body.email;
    if (body.owner != null) row[hm["Owner"]] = body.owner;
    if (body.website != null) row[hm["Website"]] = body.website;
    if (body.founderName != null) row[hm["Founder_Name"]] = body.founderName;
  });
}

function deleteLead(body) {
  var sheet = getSpreadsheet().getSheetByName(SHEETS.LEADS);
  if (!sheet) return { success: false, error: "Leads sheet not found" };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === body.leadId) {
      sheet.deleteRow(i + 1);
      return { success: true, message: "Lead deleted successfully" };
    }
  }
  return { success: false, error: "Lead not found" };
}

function updateLeadField(leadId, updateFn) {
  var sheet = getSpreadsheet().getSheetByName(SHEETS.LEADS);
  if (!sheet) return { success: false, error: "Leads sheet not found" };
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Lead_ID"]] === leadId) {
      var row = data[i];
      updateFn(row, hm);
      row[hm["Updated_At"]] = now();
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { success: true, message: "Lead updated successfully" };
    }
  }
  return { success: false, error: "Lead not found" };
}

// ------------------------------------------------------------------
// Task Operations
// ------------------------------------------------------------------

function addTask(body) {
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.TASKS, HEADERS.TASKS);
  var hm = getHeaderMap(sheet);
  
  var taskId = body.taskId || generateId(sheet, "TASK");
  var timestamp = now();
  
  var row = new Array(sheet.getLastColumn()).fill("");
  row[hm["Task_ID"]] = taskId;
  row[hm["Description"]] = body.description || "";
  row[hm["Version"]] = body.version || "v1.0";
  row[hm["Importance"]] = body.importance || "medium";
  row[hm["Money_Impact"]] = parseFloat(body.moneyImpact || 0);
  row[hm["Completed"]] = "No";
  row[hm["Timer_Seconds"]] = 0;
  row[hm["Created_At"]] = timestamp;
  row[hm["Updated_At"]] = timestamp;
  
  sheet.appendRow(row);
  return { success: true, taskId: taskId, message: "Task added successfully" };
}

function updateTask(body) {
  if (!body.taskId) return { success: false, error: "Task ID required" };
  
  var sheet = getSpreadsheet().getSheetByName(SHEETS.TASKS);
  if (!sheet) return { success: false, error: "Tasks sheet not found" };
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Task_ID"]] === body.taskId) {
      var row = data[i];
      
      if (body.description != null) row[hm["Description"]] = body.description;
      if (body.version != null) row[hm["Version"]] = body.version;
      if (body.importance != null) row[hm["Importance"]] = body.importance;
      if (body.moneyImpact != null) row[hm["Money_Impact"]] = parseFloat(body.moneyImpact);
      if (body.completed != null) row[hm["Completed"]] = body.completed;
      if (body.timerSeconds != null) row[hm["Timer_Seconds"]] = parseInt(body.timerSeconds, 10);
      row[hm["Updated_At"]] = now();
      
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { success: true, message: "Task updated successfully" };
    }
  }
  
  return { success: false, error: "Task not found" };
}

function deleteTask(body) {
  if (!body.taskId) return { success: false, error: "Task ID required" };
  
  var sheet = getSpreadsheet().getSheetByName(SHEETS.TASKS);
  if (!sheet) return { success: false, error: "Tasks sheet not found" };
  
  var data = sheet.getDataRange().getValues();
  var hm = getHeaderMap(sheet);
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][hm["Task_ID"]] === body.taskId) {
      sheet.deleteRow(i + 1);
      return { success: true, message: "Task deleted successfully" };
    }
  }
  
  return { success: false, error: "Task not found" };
}

function syncTasks(body) {
  var tasks = body.tasks || [];
  var ss = getSpreadsheet();
  var sheet = ensureSheet(ss, SHEETS.TASKS, HEADERS.TASKS);
  
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
  }
  
  if (!tasks.length) return { success: true, message: "No tasks to sync" };
  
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
    row[hm["Money_Impact"]] = parseFloat(t.money || t.moneyImpact || 0);
    row[hm["Completed"]] = (t.completed === true || t.completed === "Yes") ? "Yes" : "No";
    row[hm["Timer_Seconds"]] = parseInt(t.timerSeconds || 0, 10);
    row[hm["Created_At"]] = t.createdAt || now();
    row[hm["Updated_At"]] = now();
    rows.push(row);
    
    if (t.completed === true || t.completed === "Yes") {
      completedToday++;
      moneyEarned += (parseFloat(t.money || t.moneyImpact) || 0);
    }
  }
  
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
  
  if (completedToday > 0) {
    trackDailyAbsolute("Tasks_Completed", completedToday);
    trackDailyAbsolute("Money_Earned", moneyEarned);
  }
  
  return { success: true, synced: rows.length, message: "Tasks synced successfully" };
}

// ------------------------------------------------------------------
// Targets Management
// ------------------------------------------------------------------

function getTargets() {
  try {
    var props = PropertiesService.getScriptProperties().getProperty('CRM_TARGETS');
    if (!props) {
      var defaults = { 
        dailyMoney: 2500, 
        weeklyMoney: 15000, 
        monthlyMoney: 60000, 
        dailyClients: 5, 
        weeklyClients: 20 
      };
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
    
    var out = {
      dailyMoney: parseFloat(t.dailyMoney) || 0,
      weeklyMoney: parseFloat(t.weeklyMoney) || 0,
      monthlyMoney: parseFloat(t.monthlyMoney) || 0,
      dailyClients: parseInt(t.dailyClients || t.dailyClientsGoal || 0, 10) || 0,
      weeklyClients: parseInt(t.weeklyClients || t.weeklyClientsGoal || 0, 10) || 0,
      updatedAt: now()
    };
    
    PropertiesService.getScriptProperties().setProperty('CRM_TARGETS', JSON.stringify(out));
    return { success: true, targets: out, message: "Targets updated successfully" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ------------------------------------------------------------------
// Daily Tracking
// ------------------------------------------------------------------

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
  
  var row = new Array(sheet.getLastColumn()).fill(0);
  row[hm["Date"]] = today;
  row[hm[field]] = increment;
  sheet.appendRow(row);
}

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

// ============================================================
// END OF ENHANCED BACKEND CODE
// ============================================================
