// Hospital OT Scheduling System - Main Application Entry Point

// Global variables
let hospitalSystem;
let uiController;
let demoDataLoader;

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApplication();
});

// Initialize the application
function initializeApplication() {
    try {
        // Initialize core components
        hospitalSystem = new HospitalSystem();
        uiController = new UIController();
        demoDataLoader = new DemoDataLoader(hospitalSystem);
        
        // Make global functions available for inline event handlers
        window.loadDemoData = loadDemoData;
        window.generateSchedule = generateSchedule;
        window.clearAllData = clearAllData;
        window.simulateMaintenance = simulateMaintenance;
        window.generateAllReports = generateAllReports;
        window.exportReports = exportReports;
        
        console.log('Hospital OT Scheduling System initialized successfully');
        showStartupMessage();
        
    } catch (error) {
        console.error('Failed to initialize application:', error);
        showErrorMessage('Application initialization failed. Please refresh the page.');
    }
}

// Show startup message
function showStartupMessage() {
    const statusContainer = document.getElementById('system-status');
    if (statusContainer) {
        statusContainer.innerHTML = `
            <div class="status-item">
                <i class="fas fa-check-circle text-success"></i>
                <span>System initialized successfully. Ready to start scheduling!</span>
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
function loadDemoData() {
    try {
        const result = demoDataLoader.loadDemoData();
        
        if (uiController) {
            uiController.showStatusMessage(`Demo data loaded: ${result.surgeries} surgeries, ${result.ots} OTs, ${result.surgeons} surgeons, ${result.nurses} nurses`, 'success');
            uiController.updateDashboard();
            uiController.updateInputForms();
        }
        
        console.log('Demo data loaded successfully:', result);
        
    } catch (error) {
        console.error('Failed to load demo data:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to load demo data: ' + error.message, 'error');
        }
    }
}

// Generate schedule
function generateSchedule() {
    if (!hospitalSystem.surgeries.length) {
        if (uiController) {
            uiController.showStatusMessage('No surgeries to schedule. Please add surgeries first.', 'warning');
        }
        return;
    }
    
    if (!hospitalSystem.ots.length) {
        if (uiController) {
            uiController.showStatusMessage('No OTs available. Please add OTs first.', 'warning');
        }
        return;
    }
    
    if (!hospitalSystem.surgeons.length) {
        if (uiController) {
            uiController.showStatusMessage('No surgeons available. Please add surgeons first.', 'warning');
        }
        return;
    }
    
    if (!hospitalSystem.nurses.length) {
        if (uiController) {
            uiController.showStatusMessage('No nurses available. Please add nurses first.', 'warning');
        }
        return;
    }
    
    try {
        const scheduler = new SchedulingEngine(hospitalSystem);
        const result = scheduler.generateSchedule();
        
        if (uiController) {
            uiController.showStatusMessage(`Schedule generated: ${result.scheduled} surgeries scheduled, ${result.failed} failed`, 'success');
            uiController.updateDashboard();
            uiController.displaySchedule();
        }
        
        console.log('Schedule generation result:', result);
        
    } catch (error) {
        console.error('Failed to generate schedule:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to generate schedule: ' + error.message, 'error');
        }
    }
}

// Clear all data
function clearAllData() {
    if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        return;
    }
    
    try {
        hospitalSystem.clearAll();
        
        if (uiController) {
            uiController.showStatusMessage('All data cleared successfully', 'success');
            uiController.updateDashboard();
            uiController.updateInputForms();
            
            // Clear schedule display
            const scheduleContainer = document.getElementById('schedule-display');
            if (scheduleContainer) {
                scheduleContainer.innerHTML = '<p>No schedule to display. Add data and generate schedule.</p>';
            }
            
            // Clear reports
            const reportsContainer = document.getElementById('reports-container');
            if (reportsContainer) {
                reportsContainer.innerHTML = '<p>No reports to display. Generate schedule and calculate payroll first.</p>';
            }
            
            // Clear emergency log
            const emergencyLog = document.getElementById('emergency-log');
            if (emergencyLog) {
                emergencyLog.innerHTML = '<p>No emergency activities yet.</p>';
            }
        }
        
        console.log('All data cleared successfully');
        
    } catch (error) {
        console.error('Failed to clear data:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to clear data: ' + error.message, 'error');
        }
    }
}

// Simulate maintenance
function simulateMaintenance() {
    if (!hospitalSystem.ots.length) {
        if (uiController) {
            uiController.showStatusMessage('No OTs available for maintenance simulation', 'warning');
        }
        return;
    }
    
    // Simple maintenance simulation - block random OT for 2 slots
    const randomOT = hospitalSystem.ots[Math.floor(Math.random() * hospitalSystem.ots.length)];
    const randomSlot = Math.floor(Math.random() * (CONSTANTS.MAX_TIME_SLOTS - 2));
    
    try {
        randomOT.blockMaintenanceSlots(randomSlot, 2);
        
        if (uiController) {
            uiController.showStatusMessage(`Maintenance simulated: OT ${randomOT.otID} blocked from slot ${randomSlot} for 2 slots`, 'warning');
            uiController.updateDashboard();
            uiController.displaySchedule();
        }
        
        console.log(`Maintenance simulated on OT ${randomOT.otID}`);
        
    } catch (error) {
        console.error('Failed to simulate maintenance:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to simulate maintenance: ' + error.message, 'error');
        }
    }
}

// Generate all reports
function generateAllReports() {
    try {
        // Calculate payroll first
        const payrollCalculator = new PayrollCalculator(hospitalSystem);
        const payrollResult = payrollCalculator.calculateAllSalaries();
        
        // Update hospital system with payroll data
        hospitalSystem.payrolls = payrollResult.payrolls;
        
        // Get schedule summary
        const scheduler = new SchedulingEngine(hospitalSystem);
        const scheduleSummary = scheduler.getScheduleSummary();
        
        // Get utilization statistics
        const utilization = scheduler.getOTUtilization();
        
        // Display reports
        if (uiController) {
            uiController.displayReports();
            uiController.showStatusMessage('Reports generated successfully', 'success');
        }
        
        console.log('Reports generated successfully');
        
    } catch (error) {
        console.error('Failed to generate reports:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to generate reports: ' + error.message, 'error');
        }
    }
}

// Export reports
function exportReports() {
    try {
        // Generate all reports first
        generateAllReports();
        
        // Create export data
        const payrollCalculator = new PayrollCalculator(hospitalSystem);
        const exportData = payrollCalculator.exportPayrollData();
        
        // Create download link
        const blob = new Blob([exportData.csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = exportData.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        if (uiController) {
            uiController.showStatusMessage(`Reports exported as ${exportData.filename}`, 'success');
        }
        
        console.log('Reports exported successfully');
        
    } catch (error) {
        console.error('Failed to export reports:', error);
        if (uiController) {
            uiController.showStatusMessage('Failed to export reports: ' + error.message, 'error');
        }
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
            element.innerHTML = '<div class="loading"></div> Loading...';
            element.disabled = true;
        } else {
            element.innerHTML = element.originalHTML || element.innerHTML;
            element.disabled = false;
        }
    }
}

// Utility function to handle keyboard shortcuts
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

// Handle page visibility change (for potential auto-save features)
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        console.log('Page hidden - potential auto-save point');
    } else {
        console.log('Page visible - checking for data consistency');
    }
});

// Handle window resize for responsive layout
window.addEventListener('resize', function() {
    // Debounce resize handler
    clearTimeout(window.resizeTimer);
    window.resizeTimer = setTimeout(function() {
        console.log('Window resized - updating layout');
        // Add any layout adjustments here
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

console.log('Main application script loaded');
