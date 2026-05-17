# Hospital OT Scheduling System - Functional Frontend Setup Guide

## Overview
This guide helps you set up and run the complete Hospital OT Scheduling System with a functional frontend that seamlessly integrates with the C backend.

## Features Implemented

### ✅ **Frontend Features**
- **OT Schedule**: Interactive Gantt chart with clickable surgery blocks
- **Staff Workload**: Surgeon workload bars with filters, nurse duty panels, assignment matrix
- **Emergency Queue**: Timeline cards with priority indicators and reassignment table
- **Payroll**: Individual payslip generation with formula breakdown
- **Maintenance**: Health bars with color-coded urgency and equipment checklist

### ✅ **Backend Integration**
- Real-time API calls to C backend
- Automatic data refresh every 30 seconds
- Conflict resolution logging
- Live status indicators

## Setup Instructions

### **Step 1: Install Dependencies**
```bash
# Ubuntu/Debian
sudo apt-get install libmicrohttpd-dev libjson-c-dev build-essential

# macOS
brew install libmicrohttpd json-c

# Windows (WSL)
sudo apt-get install libmicrohttpd-dev libjson-c-dev build-essential
```

### **Step 2: Compile Backend**
```bash
cd backend
make clean && make
```

### **Step 3: Start Backend Server**
```bash
./hospital_server
```
The server will start on port 8080.

### **Step 4: Open Frontend**
Open `index-functional.html` in your web browser:
```bash
# If using a local server
python3 -m http.server 8000
# Then visit http://localhost:8000/index-functional.html

# Or open directly
open index-functional.html
```

## Data Population

Since we removed predefined data, you need to populate the system:

### **Option 1: Use the Data Input Forms**
1. Navigate to any tab in the frontend
2. Use the input forms to add:
   - Operation Theatres
   - Surgeons
   - Nurses
   - Surgeries

### **Option 2: Use API Calls**
```javascript
// Add an OT
fetch('http://localhost:8080/api/ots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        otID: 1,
        equipmentType: 0,
        maxSurgeriesPerDay: 4,
        maintenanceStatus: 0,
        dailyAvailHours: 8
    })
});

// Add a Surgeon
fetch('http://localhost:8080/api/surgeons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        surgeonID: 1,
        name: "Dr. Smith",
        specialization: "Cardiac",
        maxHoursPerDay: 8,
        salaryPerHour: 500
    })
});
```

### **Option 3: Use Demo Data Script**
Create a simple script to populate sample data:
```bash
# Run the demo data endpoint
curl -X POST http://localhost:8080/api/demo/load
```

## Frontend Features Explained

### **OT Schedule Tab**
- **Gantt Chart**: Visual representation of OT schedules from 8:00-17:00
- **Clickable Blocks**: Click any surgery to see detailed information
- **Maintenance Pattern**: Hatched pattern shows maintenance periods
- **Conflict Log**: Real-time conflict resolution tracking

### **Staff Workload Tab**
- **Surgeon Filters**: Filter by all/under limit/overtime
- **Workload Bars**: Visual representation of hours worked vs. limits
- **Assignment Matrix**: Shows nurse assignments across time slots
- **No Double-Booking**: Matrix proves constraint enforcement

### **Emergency Queue Tab**
- **Timeline Cards**: Visual progress from arrival to completion
- **Priority Colors**: Red for high priority, orange for medium
- **Preempted Tags**: Shows which surgeries were displaced
- **Reassignment Table**: Decision logic and outcomes

### **Payroll Tab**
- **Individual Payslips**: Select any staff member to see detailed breakdown
- **Formula Display**: Shows exact calculation (base + overtime + bonuses)
- **Summary Tables**: Complete salary overview for all staff
- **Real-time Calculations**: Updates based on current workload

### **Maintenance Tab**
- **Health Bars**: Color-coded by urgency (green/yellow/red)
- **Days Tracking**: Shows days since last maintenance
- **Equipment Checklist**: Interactive checklist for maintenance tasks
- **Breakdown Reporting**: Simulate emergency breakdowns

## Interactive Features

### **Click Actions**
- **Surgery Blocks**: Click to view detailed patient and surgery information
- **Filter Dropdowns**: Real-time filtering of staff workload
- **Checklist Items**: Click to toggle completion status
- **Generate Payslip**: Create individual payslips with formula breakdown

### **Real-time Updates**
- **Auto-refresh**: Data updates every 30 seconds
- **Status Indicators**: Live connection status with backend
- **Conflict Logging**: Real-time conflict resolution tracking
- **Dashboard Summary**: Live statistics update

### **Responsive Design**
- **Mobile Friendly**: Adapts to different screen sizes
- **Dark Theme**: Professional medical interface design
- **Smooth Animations**: Hover effects and transitions
- **Accessibility**: Semantic HTML and keyboard navigation

## Troubleshooting

### **Backend Connection Issues**
```bash
# Check if backend is running
curl http://localhost:8080/api/status

# Expected response: {"healthy": true, "message": "Backend is running"}
```

### **Data Not Loading**
1. Ensure backend server is running on port 8080
2. Check browser console for API errors
3. Verify CORS is enabled in backend

### **Compilation Errors**
1. Install missing dependencies
2. Check GCC version compatibility
3. Verify library paths

### **Frontend Issues**
1. Check browser console for JavaScript errors
2. Ensure all JavaScript files are loaded
3. Verify API endpoint URLs

## API Endpoints

### **System Management**
- `GET /api/status` - Check backend health
- `POST /api/demo/load` - Load sample data
- `POST /api/clear` - Clear all data

### **Resource Management**
- `GET /api/ots` - Get all operation theatres
- `POST /api/ots` - Add new operation theatre
- `GET /api/surgeons` - Get all surgeons
- `POST /api/surgeons` - Add new surgeon
- `GET /api/nurses` - Get all nurses
- `POST /api/nurses` - Add new nurse
- `GET /api/surgeries` - Get all surgeries
- `POST /api/surgeries` - Add new surgery

### **Scheduling**
- `POST /api/schedule/generate` - Generate schedule
- `GET /api/schedule` - Get current schedule
- `POST /api/emergency` - Insert emergency surgery

### **Reports**
- `GET /api/payroll` - Get payroll data
- `POST /api/maintenance/schedule` - Schedule maintenance

## Performance Notes

- **Backend**: C implementation provides high performance
- **Frontend**: Efficient JavaScript with minimal DOM manipulation
- **Data Refresh**: Smart caching reduces unnecessary API calls
- **Memory Management**: Proper cleanup of event listeners and timers

## Security Considerations

- **Input Validation**: Backend validates all incoming data
- **Error Handling**: Comprehensive error handling in frontend
- **Rate Limiting**: Consider implementing rate limiting for production
- **Authentication**: Add user authentication for production use

## Future Enhancements

- **WebSocket Integration**: Real-time updates without polling
- **Advanced Analytics**: More detailed reporting and insights
- **Mobile App**: Native mobile application
- **Integration**: Hospital information system integration
- **AI Scheduling**: Machine learning for optimized scheduling

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review browser console for errors
3. Verify backend server status
4. Check API endpoint responses

The system is designed to be robust, scalable, and user-friendly while maintaining all the constraints and requirements specified in the original problem statement.
