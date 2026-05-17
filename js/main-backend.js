// Hospital OT Scheduling System - Main Application with C Backend Integration

// Global variables
let apiClient;
let uiController;

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApplication();
});

// Initialize the application
async function initializeApplication() {
    try {
        // Initialize API client
        apiClient = new APIClient();
        uiController = new UIController();
        
        // Make global functions available for inline event handlers
        window.loadDemoData = loadDemoData;
        window.generateSchedule = generateSchedule;
        window.clearAllData = clearAllData;
        window.simulateMaintenance = simulateMaintenance;
        window.generateAllReports = generateAllReports;
        window.exportReports = exportReports;
        
        console.log('Hospital OT Scheduling System initialized with C backend');
        await checkBackendConnection();
        showStartupMessage();
        
    } catch (error) {
        console.error('Failed to initialize application:', error);
        showErrorMessage('Application initialization failed. Please ensure the backend server is running on port 8080.');
    }
}

// Check backend connection
async function checkBackendConnection() {
    try {
        const health = await apiClient.healthCheck();
        if (health.healthy) {
            console.log('Backend server is healthy');
            await uiController.updateDashboard();
        } else {
            throw new Error(health.error);
        }
    } catch (error) {
        console.error('Backend connection failed:', error);
        showBackendError();
        throw error;
    }
}

// Show backend error message
function showBackendError() {
    const statusContainer = document.getElementById('system-status');
    if (statusContainer) {
        statusContainer.innerHTML = `
            <div class="status-item">
                <i class="fas fa-exclamation-triangle text-danger"></i>
                <span><strong>Backend Server Not Running</strong></span>
            </div>
            <div class="status-item">
                <i class="fas fa-info-circle"></i>
                <span>Please start the C backend server: cd backend && make && ./hospital_server</span>
            </div>
            <div class="status-item">
                <i class="fas fa-tools"></i>
                <span>Install dependencies: cd backend && make install-deps</span>
            </div>
        `;
    }
}

// Show startup message
function showStartupMessage() {
    const statusContainer = document.getElementById('system-status');
    if (statusContainer && statusContainer.innerHTML.includes('Backend Server Not Running')) {
        return; // Don't overwrite backend error message
    }
    
    if (statusContainer) {
        statusContainer.innerHTML = `
            <div class="status-item">
                <i class="fas fa-check-circle text-success"></i>
                <span>System initialized successfully with C backend!</span>
            </div>
            <div class="status-item">
                <i class="fas fa-info-circle"></i>
                <span>Load demo data or enter manual data to begin.</span>
            </div>
        `;
    }
}

// Show error message
function showErrorMessage(message) {
    const statusContainer = document.getElementById('system-status');
    if (statusContainer) {
        statusContainer.innerHTML = `
            <div class="status-item">
                <i class="fas fa-exclamation-circle text-danger"></i>
                <span>Error: ${message}</span>
            </div>
        `;
    }
}

// Load demo data
async function loadDemoData() {
    try {
        uiController.showLoadingState('demo-load-btn', true);
        
        const result = await apiClient.loadDemoData();
        
        if (result.status === 'success') {
            uiController.showStatusMessage(`Demo data loaded: ${result.data.surgeries} surgeries, ${result.data.ots} OTs, ${result.data.surgeons} surgeons, ${result.data.nurses} nurses`, 'success');
            await uiController.updateDashboard();
            await uiController.updateInputForms();
        } else {
            uiController.showStatusMessage('Failed to load demo data: ' + result.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to load demo data:', error);
        uiController.showStatusMessage('Failed to load demo data: ' + error.message, 'error');
    } finally {
        uiController.showLoadingState('demo-load-btn', false);
    }
}

// Generate schedule
async function generateSchedule() {
    try {
        uiController.showLoadingState('schedule-btn', true);
        
        // Check if we have data to schedule
        const status = await apiClient.getStatus();
        if (status.data.totalSurgeries === 0) {
            uiController.showStatusMessage('No surgeries to schedule. Please add surgeries first.', 'warning');
            return;
        }
        
        if (status.data.totalOTs === 0) {
            uiController.showStatusMessage('No OTs available. Please add OTs first.', 'warning');
            return;
        }
        
        if (status.data.totalSurgeons === 0) {
            uiController.showStatusMessage('No surgeons available. Please add surgeons first.', 'warning');
            return;
        }
        
        if (status.data.totalNurses === 0) {
            uiController.showStatusMessage('No nurses available. Please add nurses first.', 'warning');
            return;
        }
        
        const result = await apiClient.generateSchedule();
        
        if (result.status === 'success') {
            const data = result.data;
            uiController.showStatusMessage(`Schedule generated: ${data.scheduled} surgeries scheduled, ${data.failed} failed`, 'success');
            await uiController.updateDashboard();
            await uiController.displaySchedule();
        } else {
            uiController.showStatusMessage('Failed to generate schedule: ' + result.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to generate schedule:', error);
        uiController.showStatusMessage('Failed to generate schedule: ' + error.message, 'error');
    } finally {
        uiController.showLoadingState('schedule-btn', false);
    }
}

// Clear all data
async function clearAllData() {
    if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        return;
    }
    
    try {
        const result = await apiClient.clearAllData();
        
        if (result.status === 'success') {
            uiController.showStatusMessage('All data cleared successfully', 'success');
            await uiController.updateDashboard();
            await uiController.updateInputForms();
            
            // Clear displays
            const scheduleContainer = document.getElementById('schedule-display');
            if (scheduleContainer) {
                scheduleContainer.innerHTML = '<p>No schedule to display. Add data and generate schedule.</p>';
            }
            
            const reportsContainer = document.getElementById('reports-container');
            if (reportsContainer) {
                reportsContainer.innerHTML = '<p>No reports to display. Generate schedule and calculate payroll first.</p>';
            }
            
            const emergencyLog = document.getElementById('emergency-log');
            if (emergencyLog) {
                emergencyLog.innerHTML = '<p>No emergency activities yet.</p>';
            }
        } else {
            uiController.showStatusMessage('Failed to clear data: ' + result.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to clear data:', error);
        uiController.showStatusMessage('Failed to clear data: ' + error.message, 'error');
    }
}

// Simulate maintenance
async function simulateMaintenance() {
    try {
        const status = await apiClient.getStatus();
        if (status.data.totalOTs === 0) {
            uiController.showStatusMessage('No OTs available for maintenance simulation', 'warning');
            return;
        }
        
        // Get OTs and pick a random one
        const ots = await apiClient.getOTs();
        if (ots.data.length === 0) {
            uiController.showStatusMessage('No OTs available', 'warning');
            return;
        }
        
        const randomOT = ots.data[Math.floor(Math.random() * ots.data.length)];
        const randomSlot = Math.floor(Math.random() * 8); // Random slot in first half of day
        
        const maintenanceData = {
            otID: randomOT.otID,
            startSlot: randomSlot,
            duration: 2 // 2 slots = 1 hour
        };
        
        const result = await apiClient.scheduleMaintenance(maintenanceData);
        
        if (result.status === 'success') {
            uiController.showStatusMessage(`Maintenance simulated: OT ${randomOT.otID} blocked from slot ${randomSlot} for 2 slots`, 'warning');
            await uiController.updateDashboard();
            await uiController.displaySchedule();
        } else {
            uiController.showStatusMessage('Failed to simulate maintenance: ' + result.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to simulate maintenance:', error);
        uiController.showStatusMessage('Failed to simulate maintenance: ' + error.message, 'error');
    }
}

// Generate all reports
async function generateAllReports() {
    try {
        uiController.showLoadingState('reports-btn', true);
        
        // Calculate payroll first
        const payrollResult = await apiClient.calculatePayroll();
        
        if (payrollResult.status === 'success') {
            // Get schedule summary
            const scheduleResult = await apiClient.getSchedule();
            const statusResult = await apiClient.getStatus();
            
            // Display reports
            await uiController.displayReports();
            uiController.showStatusMessage('Reports generated successfully', 'success');
        } else {
            uiController.showStatusMessage('Failed to generate reports: ' + payrollResult.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to generate reports:', error);
        uiController.showStatusMessage('Failed to generate reports: ' + error.message, 'error');
    } finally {
        uiController.showLoadingState('reports-btn', false);
    }
}

// Export reports
async function exportReports() {
    try {
        // Generate all reports first
        await generateAllReports();
        
        // Get payroll data for CSV export
        const payrollResult = await apiClient.calculatePayroll();
        
        if (payrollResult.status === 'success') {
            // Create CSV content
            let csvContent = 'Staff ID,Type,Name,Base Hours,Hourly Rate,Overtime Hours,Overtime Rate,Emergency Bonus,Night Shift Bonus,Final Salary\n';
            
            payrollResult.data.forEach(payroll => {
                csvContent += `${payroll.staffID},${payroll.staffType},"${payroll.name}",${payroll.baseHours},${payroll.hourlyRate},${payroll.overtimeHours},${payroll.overtimeRate},${payroll.emergencyBonus},${payroll.nightShiftBonus},${payroll.finalSalary}\n`;
            });
            
            // Create download link
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `payroll_report_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            uiController.showStatusMessage('Reports exported successfully', 'success');
        } else {
            uiController.showStatusMessage('Failed to export reports: ' + payrollResult.message, 'error');
        }
        
    } catch (error) {
        console.error('Failed to export reports:', error);
        uiController.showStatusMessage('Failed to export reports: ' + error.message, 'error');
    }
}

// Utility function to format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2
    }).format(amount);
}

// Utility function to format time
function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
}

// Utility function to validate form data
function validateFormData(formData, requiredFields) {
    const errors = [];
    
    requiredFields.forEach(field => {
        if (!formData[field] || formData[field] === '') {
            errors.push(`${field} is required`);
        }
    });
    
    return errors;
}

// Utility function to show loading state
function showLoadingState(elementId, show = true) {
    const element = document.getElementById(elementId);
    if (element) {
        if (show) {
            element.originalHTML = element.innerHTML;
            element.innerHTML = '<div class="loading"></div> Loading...';
            element.disabled = true;
        } else {
            element.innerHTML = element.originalHTML || element.innerHTML;
            element.disabled = false;
        }
    }
}

// Keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl+D: Load demo data
    if (event.ctrlKey && event.key === 'd') {
        event.preventDefault();
        loadDemoData();
    }
    
    // Ctrl+G: Generate schedule
    if (event.ctrlKey && event.key === 'g') {
        event.preventDefault();
        generateSchedule();
    }
    
    // Ctrl+R: Generate reports
    if (event.ctrlKey && event.key === 'r') {
        event.preventDefault();
        generateAllReports();
    }
    
    // Ctrl+E: Export reports
    if (event.ctrlKey && event.key === 'e') {
        event.preventDefault();
        exportReports();
    }
});

// Handle page visibility change
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        console.log('Page hidden - potential auto-save point');
    } else {
        console.log('Page visible - checking backend connection');
        checkBackendConnection().catch(console.error);
    }
});

// Handle window resize
window.addEventListener('resize', function() {
    clearTimeout(window.resizeTimer);
    window.resizeTimer = setTimeout(function() {
        console.log('Window resized - updating layout');
    }, 250);
});

// Error handling for unhandled promise rejections
window.addEventListener('unhandledrejection', function(event) {
    console.error('Unhandled promise rejection:', event.reason);
    if (uiController) {
        uiController.showStatusMessage('An unexpected error occurred. Please refresh the page.', 'error');
    }
});

// Global error handler
window.addEventListener('error', function(event) {
    console.error('Global error:', event.error);
    if (uiController) {
        uiController.showStatusMessage('An unexpected error occurred. Please refresh the page.', 'error');
    }
});

// Performance monitoring
if (window.performance && window.performance.timing) {
    window.addEventListener('load', function() {
        const loadTime = window.performance.timing.loadEventEnd - window.performance.timing.navigationStart;
        console.log(`Page load time: ${loadTime}ms`);
    });
}

console.log('Main application script loaded with C backend integration');
