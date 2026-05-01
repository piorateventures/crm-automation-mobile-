# 🚀 CRM Automation Mobile - Premium Lead Management System

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen)](https://piorateventures.github.io/crm-automation-mobile-/)
[![Version](https://img.shields.io/badge/Version-2.0-blue)](https://github.com/piorateventures/crm-automation-mobile-)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

A premium, mobile-first CRM system with advanced lead management, communication tracking, and Google Sheets integration.

## ✨ Features

### 🎯 Lead Management
- **Premium Card Design** - Modern, responsive lead cards
- **Campaign Filtering** - Organize leads by campaigns
- **Advanced Search** - Search by name, phone, email
- **Status Management** - Track lead progression
- **Owner Assignment** - Assign leads to team members

### 📞 Communication Tracking
- **Call Recording** - Track calls with duration and notes
- **WhatsApp Integration** - Log WhatsApp interactions
- **Email Tracking** - Record email communications
- **Interaction History** - Complete communication timeline
- **Activity Counters** - See engagement at a glance

### 📊 Dashboard & Analytics
- **Real-time KPIs** - Track earnings and goals
- **Progress Bars** - Visual goal tracking
- **Activity Statistics** - Call, email, and interaction metrics
- **Reports** - Owner and status breakdowns

### 📋 Task Management
- **Task Creation** - Add tasks with importance levels
- **Timer System** - Track time spent on tasks
- **Goal Tracking** - Weekly and monthly targets
- **Money Impact** - Associate earnings with tasks

### 📥 Data Import
- **CSV Import** - Bulk import leads from CSV files
- **Duplicate Detection** - Automatic duplicate prevention
- **Error Handling** - Detailed import error reporting
- **Campaign Tagging** - Assign campaigns during import

### 🔄 Backend Integration
- **Google Sheets Sync** - Real-time data synchronization
- **Offline Mode** - Works without internet connection
- **Auto-sync** - Automatic data updates every 25 seconds
- **Connection Status** - Visual connection indicator

## 🚀 Live Demo

**[View Live Demo](https://piorateventures.github.io/crm-automation-mobile-/)**

## 📱 Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/800x600/4285f4/ffffff?text=Dashboard+View)

### Premium Lead Cards
![Lead Cards](https://via.placeholder.com/800x600/34a853/ffffff?text=Premium+Lead+Cards)

### Lead Detail
![Lead Detail](https://via.placeholder.com/800x600/ea4335/ffffff?text=Lead+Detail+View)

## 🛠️ Installation

### Option 1: Use Live Version
Simply visit: **https://piorateventures.github.io/crm-automation-mobile-/**

### Option 2: Local Development
```bash
# Clone the repository
git clone https://github.com/piorateventures/crm-automation-mobile-.git

# Navigate to project directory
cd crm-automation-mobile-

# Start local server (optional)
npx http-server . -p 3000

# Open in browser
open http://localhost:3000
```

## ⚙️ Setup

### 1. Basic Usage
The CRM works immediately in **offline mode** with local storage.

### 2. Google Sheets Integration (Optional)
For real-time sync with Google Sheets:

1. **Deploy Backend**
   - Open [Google Apps Script](https://script.google.com)
   - Create new project
   - Copy code from `backend/Code_Enhanced.gs`
   - Deploy as Web App
   - Copy deployment URL

2. **Update Frontend**
   - Open `js/app.js`
   - Update line 7: `const API_URL = "YOUR_WEB_APP_URL"`
   - Save and refresh

3. **Initialize Sheets**
   - Go to Reports tab
   - Click "Init Sheet"
   - Verify connection (green indicator)

## 📖 Documentation

- **[Quick Start Guide](DEPLOYMENT_INSTRUCTIONS.md)** - 5-minute setup
- **[Enhanced Backend Guide](ENHANCED_BACKEND_GUIDE.md)** - Complete API docs
- **[Premium Features Guide](PREMIUM_LEADS_ENHANCEMENT.md)** - New features overview
- **[Testing Instructions](TESTING_INSTRUCTIONS.md)** - Testing checklist

## 🎯 Key Features

### Premium Lead Cards
```
┌─────────────────────────────────────────────┐
│ [JD]  John Doe Company                      │
│       📞 +1 (555) 123-4567                  │
│       [INTERESTED] 👤 Charan 🏷️ Q2 2026     │
├─────────────────────────────────────────────┤
│ [📞 Call 3] [💬 WhatsApp 2] [✉️ Email 1] [⋯ More] │
├─────────────────────────────────────────────┤
│ 🕒 Last contact 2 hours ago                 │
└─────────────────────────────────────────────┘
```

### Campaign Filtering
- **Select Campaign to Filter** - Default state
- **All Campaigns (25)** - Show all leads
- **Q2 2026 Marketing (8)** - Show specific campaign
- **Dynamic Counts** - Real-time lead counts

### Communication Tracking
- **Call Duration** - Track call length and notes
- **WhatsApp Types** - Sent, received, call, video
- **Email Subjects** - Track email communications
- **Unified Timeline** - All interactions in one view

## 🏗️ Architecture

### Frontend
- **Vanilla JavaScript** - No frameworks, fast loading
- **CSS3** - Modern styling with animations
- **Material Icons** - Consistent iconography
- **Responsive Design** - Mobile-first approach

### Backend
- **Google Apps Script** - Serverless backend
- **Google Sheets** - Database storage
- **REST API** - Clean API endpoints
- **Real-time Sync** - Automatic data updates

### Data Storage
- **Local Storage** - Offline functionality
- **Google Sheets** - Cloud synchronization
- **7 Organized Sheets** - Structured data storage

## 📊 Performance

- **Initial Load** - < 2 seconds
- **Navigation** - Instant page switching
- **Auto-sync** - Every 25 seconds
- **Offline Mode** - Full functionality without internet
- **Mobile Optimized** - Touch-friendly interface

## 🔧 Technical Details

### File Structure
```
crm-automation-mobile-/
├── index.html              # Main application
├── css/
│   └── style.css          # Styling and animations
├── js/
│   └── app.js             # Application logic (1,638 lines)
├── backend/
│   ├── Code.gs            # Basic backend
│   └── Code_Enhanced.gs   # Enhanced backend with tracking
├── scripts/
│   └── dev-server.js      # Development server
└── docs/                  # Documentation
```

### Browser Support
- ✅ Chrome/Edge (Recommended)
- ✅ Firefox
- ✅ Safari
- ✅ Mobile browsers

## 🎨 Customization

### Themes
The CRM uses CSS custom properties for easy theming:

```css
:root {
  --primary-color: #3b82f6;
  --success-color: #22c55e;
  --warning-color: #f59e0b;
  --danger-color: #ef4444;
}
```

### API Integration
Extend functionality by adding new API endpoints in `backend/Code_Enhanced.gs`:

```javascript
function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  switch (body.action) {
    case "customAction":
      return customFunction(body);
    // Add your custom actions here
  }
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation** - Check the `/docs` folder
- **Issues** - [GitHub Issues](https://github.com/piorateventures/crm-automation-mobile-/issues)
- **Discussions** - [GitHub Discussions](https://github.com/piorateventures/crm-automation-mobile-/discussions)

## 🎯 Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced reporting
- [ ] Email integration
- [ ] Calendar sync
- [ ] Team collaboration features
- [ ] API webhooks
- [ ] Custom fields
- [ ] Automation workflows

## 🏆 Credits

Built with ❤️ by [Piorate Ventures](https://github.com/piorateventures)

---

**⭐ Star this repository if you find it useful!**

[![GitHub stars](https://img.shields.io/github/stars/piorateventures/crm-automation-mobile-?style=social)](https://github.com/piorateventures/crm-automation-mobile-/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/piorateventures/crm-automation-mobile-?style=social)](https://github.com/piorateventures/crm-automation-mobile-/network/members)