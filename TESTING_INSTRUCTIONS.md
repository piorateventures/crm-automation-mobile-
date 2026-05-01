# 🧪 Testing Instructions - CRM Application

## ✅ Status: READY TO TEST

The application has been completely fixed with all 40+ functions implemented.

## Quick Start

### Option 1: Use Existing Server (RECOMMENDED)
A dev server is already running on port 5173!

**Open in browser**: http://localhost:5173

### Option 2: Start New Server
If you need to restart the server:

```bash
# Kill existing process first
taskkill /F /PID 38768

# Then start server
node scripts/dev-server.js
```

Then open: http://localhost:5173

### Option 3: Open HTML Directly
```bash
# Open in default browser
start index.html
```

## What to Test

### 1. ✅ Check Console (CRITICAL)
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for: **"✅ CRM App Loaded - All 40+ Functions Implemented"**
4. Verify: **NO errors** about undefined functions

### 2. 🏠 Dashboard Page
- [ ] KPIs display (Today's earnings, Monthly earnings)
- [ ] Goal progress bars show correctly
- [ ] Client count displays
- [ ] Call statistics show
- [ ] Click "CLICK TO EDIT" on earnings card
- [ ] Click "CLICK TO ADJUST TARGETS" button

### 3. 👥 Leads Page
- [ ] Click "Leads" tab in bottom navigation
- [ ] Search bar works
- [ ] Filter button opens filter sheet
- [ ] Status pills filter leads
- [ ] Backend status indicator shows
- [ ] Sync button works
- [ ] Add lead button navigates to add page

### 4. ➕ Add Lead
- [ ] Click "+" button in bottom nav
- [ ] Fill in lead details
- [ ] Owner dropdown populates
- [ ] Submit button adds lead
- [ ] Returns to leads page after submit

### 5. 📋 Lead Detail
- [ ] Click on any lead card
- [ ] Lead details display correctly
- [ ] Status badge shows
- [ ] "Click to edit" on status works
- [ ] Call button opens call sheet
- [ ] WhatsApp button opens WhatsApp sheet
- [ ] Edit button (top right) opens edit sheet
- [ ] Notes can be typed and saved

### 6. 🔄 Status Update
- [ ] Click on status badge in lead detail
- [ ] Status options display
- [ ] Select new status
- [ ] Add notes
- [ ] "Update Lead Status" button saves
- [ ] Status updates in lead detail

### 7. ✏️ Edit Lead
- [ ] Click edit icon in lead detail
- [ ] Lead data pre-fills
- [ ] Can modify name, phone, owner
- [ ] "Save Changes" button works
- [ ] "Delete Lead" button works (with confirmation)

### 8. 📞 Call Tracking
- [ ] Click "Call" button in lead detail
- [ ] Date/time pre-fills with current time
- [ ] Duration field accepts numbers
- [ ] Notes field accepts text
- [ ] "Save Call" button records call
- [ ] Call appears in call history
- [ ] Call count badge updates

### 9. 💬 WhatsApp Tracking
- [ ] Click "WhatsApp" button in lead detail
- [ ] Message type dropdown works
- [ ] Date/time pre-fills
- [ ] Notes field accepts text
- [ ] "Save Interaction" button records
- [ ] Interaction appears in WhatsApp history
- [ ] WhatsApp count badge updates
- [ ] "Open WhatsApp" button opens wa.me link

### 10. 📋 Tasks Page
- [ ] Click "Tasks" tab in bottom nav
- [ ] Goal progress bars display
- [ ] "+" button opens add task sheet
- [ ] Task list displays

### 11. ➕ Add Task
- [ ] Click "+" in tasks page
- [ ] Fill task description
- [ ] Select version (v1.0, v1.1, v2.0)
- [ ] Select importance (low, medium, high)
- [ ] Enter money impact
- [ ] Submit creates task
- [ ] Task appears in list

### 12. ⏱️ Task Management
- [ ] Click checkbox to complete task
- [ ] Task shows as completed (strikethrough)
- [ ] Play button starts timer
- [ ] Timer counts up
- [ ] Pause button stops timer
- [ ] Timer value persists
- [ ] Delete button removes task
- [ ] "Clear Done" button clears completed tasks

### 13. 📥 Import Page
- [ ] Click "Import" tab in bottom nav
- [ ] "Single Lead" pill is active by default
- [ ] "CSV Import" pill switches view

### 14. 📥 Single Lead Import
- [ ] Campaign name field works
- [ ] Business name field works
- [ ] Phone number field works
- [ ] Email field works (optional)
- [ ] Website field works (optional)
- [ ] Founder name field works (optional)
- [ ] Details textarea works (optional)
- [ ] Summary textarea works (optional)
- [ ] "Add Lead" button creates lead

### 15. 📊 CSV Import
- [ ] Switch to "CSV Import" tab
- [ ] File input accepts .csv files
- [ ] Info card displays format instructions
- [ ] "Upload & Process" button works
- [ ] CSV is parsed correctly
- [ ] Leads are created from CSV
- [ ] Success message shows
- [ ] Navigates to leads page

### 16. 📊 Reports Page
- [ ] Click "Reports" tab in bottom nav
- [ ] Owner-wise summary displays
- [ ] Status-wise summary displays
- [ ] Owner × Status table displays
- [ ] "Init Sheet" button works
- [ ] "Open Backend" button works
- [ ] Backend status indicator shows

### 17. 🔍 Search & Filter
- [ ] Search bar filters leads by name
- [ ] Search bar filters leads by phone
- [ ] Status pills filter correctly
- [ ] Filter sheet opens
- [ ] Owner filter dropdown works
- [ ] Status filter dropdown works
- [ ] Filters apply correctly

### 18. 🔄 Backend Connection
- [ ] Backend status shows "Connected" or "Disconnected"
- [ ] Green dot = connected
- [ ] Red dot = disconnected
- [ ] Auto-sync happens every 25 seconds
- [ ] Manual sync button works
- [ ] "Open Backend" button opens Google Sheets

## Expected Console Output

```
✅ CRM App Loaded - All 40+ Functions Implemented
```

## Common Issues & Solutions

### Issue: Functions not defined
**Solution**: Clear browser cache (Ctrl+Shift+Delete) and reload

### Issue: Backend shows disconnected
**Solution**: This is normal if you haven't set up Google Sheets backend. App works in offline mode.

### Issue: Data not persisting
**Solution**: Check browser localStorage is enabled

### Issue: CSV import fails
**Solution**: Ensure CSV has headers in first row (Phone Number, Email, Business Name, etc.)

## Test CSV Format

Create a test CSV file with this content:

```csv
Phone Number,Email,Business Name,Website,Founder Name,Details,Summary
+1234567890,test@example.com,Test Company,https://test.com,John Doe,Test details,Test summary
+0987654321,demo@example.com,Demo Corp,https://demo.com,Jane Smith,Demo details,Demo summary
```

## Success Criteria

✅ All pages load without errors
✅ All navigation works
✅ All forms submit successfully
✅ All modals open and close
✅ All filters work
✅ All timers work
✅ All data persists in localStorage
✅ CSV import works
✅ No console errors

## Performance Checks

- [ ] Page loads in < 2 seconds
- [ ] Navigation is instant
- [ ] Modals open smoothly
- [ ] No lag when typing
- [ ] Timers update smoothly (1 second intervals)
- [ ] Search filters instantly

## Browser Compatibility

Test in:
- [ ] Chrome/Edge (Primary)
- [ ] Firefox
- [ ] Safari
- [ ] Mobile Chrome
- [ ] Mobile Safari

## Next Steps After Testing

1. ✅ Verify all features work
2. 📝 Note any issues found
3. 🔧 Fix any bugs discovered
4. 🚀 Deploy to production
5. 📊 Connect Google Sheets backend (optional)

---

**Ready to test!** Open http://localhost:5173 in your browser now.
