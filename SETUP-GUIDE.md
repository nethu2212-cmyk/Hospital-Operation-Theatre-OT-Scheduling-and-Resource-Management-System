# Hospital OT Scheduling System - Complete Setup Guide

## Overview
This guide provides step-by-step instructions to set up and run the complete Hospital OT Scheduling System with C backend and modern web frontend.

## System Requirements

### Backend Requirements
- **Operating System**: Linux, macOS, or Windows (with WSL)
- **C Compiler**: GCC (version 4.8+)
- **Required Libraries**:
  - libmicrohttpd (HTTP server library)
  - libjson-c (JSON parsing library)
  - pthread (POSIX threads)

### Frontend Requirements
- **Web Browser**: Chrome, Firefox, Safari, or Edge (modern versions)
- **No additional requirements** - runs entirely in browser

## Installation Instructions

### Step 1: Install Backend Dependencies

#### Ubuntu/Debian
```bash
cd backend
sudo apt-get update
sudo apt-get install -y libmicrohttpd-dev libjson-c-dev build-essential
```

#### CentOS/RHEL/Fedora
```bash
cd backend
sudo yum install -y libmicrohttpd-devel json-c-devel gcc make
# For newer versions with dnf:
sudo dnf install -y libmicrohttpd-devel json-c-devel gcc make
```

#### macOS
```bash
cd backend
brew install libmicrohttpd json-c
```

#### Windows (WSL)
```bash
# Install WSL2 first, then:
sudo apt-get update
sudo apt-get install -y libmicrohttpd-dev libjson-c-dev build-essential
```

### Step 2: Build the C Backend
```bash
cd backend
make clean
make
```

If build fails, check:
1. All dependencies are installed
2. Library paths are correct
3. No conflicting versions

### Step 3: Start the Backend Server
```bash
cd backend
./hospital_server
```

You should see:
```
Hospital OT Scheduling System Web Server started on port 8080
API endpoints available at http://localhost:8080/api/
Server is running. Press Ctrl+C to stop.
```

### Step 4: Open the Frontend
Open `frontend.html` in your web browser:
- Double-click the file
- Or open with: `http://localhost:3000/frontend.html` (if using a local server)
- Or use: `file:///path/to/frontend.html`

## Quick Start Test

### 1. Verify Backend Connection
The frontend should show:
- ✅ **Backend Status**: Online (green indicator)
- ✅ **System Statistics**: 0 items initially

### 2. Load Demo Data
Click **"Load Demo Data"** button. You should see:
- ✅ Success message with counts
- ✅ Dashboard statistics updated
- ✅ Data lists populated in Input tab

### 3. Generate Schedule
Click **"Generate Schedule"** button. You should see:
- ✅ Success message with scheduling results
- ✅ Schedule tab populated with surgeries
- ✅ Dashboard utilization rate updated

### 4. Test Emergency Feature
1. Switch to **Emergency** tab
2. Fill in emergency surgery details
3. Click **"Insert Emergency Surgery"**
4. Verify emergency appears in log and schedule

### 5. Test Reports
1. Switch to **Reports** tab
2. Click **"Generate All Reports"**
3. Verify payroll calculations and statistics

## Troubleshooting

### Backend Issues

#### Port Already in Use
```bash
# Kill existing process
pkill -f hospital_server
# Or change port in web_server.c (line 21)
```

#### Library Not Found
```bash
# Check if libraries are installed
dpkg -l | grep libmicrohttpd
dpkg -l | grep libjson-c

# Install missing dependencies
sudo apt-get install libmicrohttpd-dev libjson-c-dev
```

#### Compilation Errors
```bash
# Check GCC version
gcc --version

# Clean and rebuild
make clean
make

# Check for specific errors
make 2>&1 | grep error
```

#### Backend Won't Start
```bash
# Check system logs
tail -f /var/log/syslog

# Run with gdb for debugging
gdb ./hospital_server
```

### Frontend Issues

#### Backend Connection Failed
1. Verify backend is running: `curl http://localhost:8080/api/status`
2. Check browser console for CORS errors
3. Ensure no firewall blocking port 8080

#### Buttons Not Working
1. Check browser console for JavaScript errors
2. Verify API client is loaded
3. Check network tab for failed requests

#### Data Not Loading
1. Check backend status endpoint
2. Verify JSON responses are valid
3. Check browser network tab

### Common Solutions

#### Reset Everything
```bash
# Stop backend
pkill -f hospital_server

# Clear browser cache
# Refresh browser

# Restart backend
cd backend && ./hospital_server
```

#### Verify Complete Setup
```bash
# Test backend directly
curl http://localhost:8080/api/status
curl http://localhost:8080/api/demo/load -X POST

# Check logs
tail -f hospital_system.log
```

## Advanced Configuration

### Custom Port
Edit `backend/web_server.c` line 21:
```c
#define PORT 8080  // Change to desired port
```

### Custom Data Limits
Edit `backend/hospital_system.h` lines 32-36:
```c
#define MAX_SURGERIES     50
#define MAX_OTS            10
#define MAX_SURGEONS       10
#define MAX_NURSES        20
```

### Enable Debug Logging
Add to `backend/file_io.c`:
```c
void logDebug(const char *message) {
    writeLog(LOG_DEBUG, message);
}
```

## Performance Optimization

### Backend Optimization
1. **Increase Time Slots**: Modify `MAX_TIME_SLOTS` for finer scheduling
2. **Optimize Scheduling Algorithm**: Current is O(n²), can be improved
3. **Add Database**: For large-scale deployments

### Frontend Optimization
1. **Reduce Auto-refresh**: Increase interval in `frontend.js`
2. **Implement Caching**: Cache API responses
3. **Add Progressive Loading**: Load large datasets incrementally

## Security Considerations

### Production Deployment
1. **Add Authentication**: Implement user login system
2. **Use HTTPS**: Add SSL/TLS certificates
3. **Input Validation**: Enhance server-side validation
4. **Rate Limiting**: Prevent API abuse
5. **Audit Logging**: Track all system changes

### Network Security
```bash
# Check open ports
netstat -tlnp | grep :8080

# Firewall rules (if needed)
sudo ufw allow 8080
```

## Monitoring and Maintenance

### System Monitoring
```bash
# Monitor backend process
ps aux | grep hospital_server

# Monitor memory usage
top -p $(pgrep hospital_server)

# Monitor logs
tail -f hospital_system.log
```

### Regular Maintenance
1. **Backup Data**: Regularly save system state
2. **Log Rotation**: Prevent log files from growing too large
3. **Performance Monitoring**: Track response times
4. **Update Dependencies**: Keep libraries updated

## Feature Extensions

### Planned Enhancements
1. **Multi-day Scheduling**: Extend beyond single day
2. **Database Integration**: SQLite or PostgreSQL backend
3. **Real-time Notifications**: WebSocket support
4. **Mobile App**: React Native or PWA
5. **Advanced Analytics**: More detailed reporting

### Custom Development
1. **Add New Endpoints**: Extend REST API
2. **Custom Algorithms**: Improve scheduling logic
3. **Integration**: Connect with hospital systems
4. **Reports**: Add custom report types

## Support

### Getting Help
1. **Check Logs**: Always check `hospital_system.log` first
2. **Verify Setup**: Run through installation steps again
3. **Test Components**: Test backend and frontend separately
4. **Documentation**: Refer to code comments and README files

### Common Questions
**Q: Can I run this on Windows without WSL?**
A: No, the C backend requires Unix-like environment. Use WSL2 or a VM.

**Q: Can I change the port number?**
A: Yes, edit the PORT constant in `web_server.c` and rebuild.

**Q: How do I add more time slots?**
A: Modify `MAX_TIME_SLOTS` in `hospital_system.h` and rebuild.

**Q: Can I use a different database?**
A: Currently uses file-based storage. Database integration requires additional development.

---

## Success Checklist

- [ ] Backend dependencies installed
- [ ] Backend compiles without errors
- [ ] Backend server starts successfully
- [ ] Frontend loads in browser
- [ ] Backend connection shows "Online"
- [ ] Demo data loads successfully
- [ ] Schedule generation works
- [ ] Emergency insertion works
- [ ] Reports generate correctly
- [ ] All buttons and forms functional

If all items are checked, your system is fully operational!
