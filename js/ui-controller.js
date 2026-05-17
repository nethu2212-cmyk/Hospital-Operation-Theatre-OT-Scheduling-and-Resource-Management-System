// Hospital OT Scheduling System - UI Controller

class UIController {
    constructor() {
        this.hospital = hospitalSystem;
        this.scheduler = new SchedulingEngine(this.hospital);
        this.emergencyHandler = new EmergencyHandler(this.hospital, this.scheduler);
        this.payrollCalculator = new PayrollCalculator(this.hospital);
        
        this.initializeEventListeners();
        this.updateDashboard();
    }

    // Initialize all event listeners
    initializeEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Form submissions
        document.getElementById('surgeon-form')?.addEventListener('submit', (e) => this.handleSurgeonSubmit(e));
        document.getElementById('nurse-form')?.addEventListener('submit', (e) => this.handleNurseSubmit(e));
        document.getElementById('ot-form')?.addEventListener('submit', (e) => this.handleOTSubmit(e));
        document.getElementById('surgery-form')?.addEventListener('submit', (e) => this.handleSurgerySubmit(e));
        document.getElementById('emergency-form')?.addEventListener('submit', (e) => this.handleEmergencySubmit(e));
    }

    // Switch between tabs
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Update content when switching tabs
        if (tabName === 'dashboard') {
            this.updateDashboard();
        } else if (tabName === 'input') {
            this.updateInputForms();
        } else if (tabName === 'schedule') {
            this.displaySchedule();
        } else if (tabName === 'reports') {
            this.displayReports();
        }
    }

    // Update dashboard
    updateDashboard() {
        const stats = this.hospital.getStatistics();
        
        document.getElementById('total-surgeries').textContent = stats.totalSurgeries;
        document.getElementById('total-ots').textContent = stats.totalOTs;
        document.getElementById('total-surgeons').textContent = stats.totalSurgeons;
        document.getElementById('total-nurses').textContent = stats.totalNurses;

        this.updateSystemStatus();
    }

    // Update system status
    updateSystemStatus() {
        const statusContainer = document.getElementById('system-status');
        const stats = this.hospital.getStatistics();
        
        let statusHTML = '';
        
        if (stats.totalSurgeries === 0) {
            statusHTML += `
                <div class="status-item">
                    <i class="fas fa-info-circle"></i>
                    <span>System ready. Load data or enter manually to begin.</span>
                </div>
            `;
        } else {
            statusHTML += `
                <div class="status-item">
                    <i class="fas fa-check-circle text-success"></i>
                    <span>${stats.scheduledSurgeries} of ${stats.totalSurgeries} surgeries scheduled (${stats.utilizationRate}%)</span>
                </div>
            `;
            
            if (stats.unscheduledSurgeries > 0) {
                statusHTML += `
                    <div class="status-item">
                        <i class="fas fa-exclamation-triangle text-warning"></i>
                        <span>${stats.unscheduledSurgeries} surgeries remain unscheduled</span>
                    </div>
                `;
            }
            
            if (stats.activeOTs < stats.totalOTs) {
                statusHTML += `
                    <div class="status-item">
                        <i class="fas fa-tools text-warning"></i>
                        <span>${stats.totalOTs - stats.activeOTs} OT(s) under maintenance</span>
                    </div>
                `;
            }
        }
        
        statusContainer.innerHTML = statusHTML;
    }

    // Update input forms dropdowns
    updateInputForms() {
        this.updateSurgeonDropdown();
        this.updateNurseList();
        this.updateOTList();
        this.updateSurgeryList();
    }

    // Update surgeon dropdown
    updateSurgeonDropdown() {
        const surgerySelect = document.getElementById('surgery-surgeon');
        const emergencySelect = document.getElementById('emergency-surgeon');
        
        const surgeonOptions = '<option value="">Select Surgeon</option>';
        this.hospital.surgeons.forEach(surgeon => {
            surgeonOptions += `<option value="${surgeon.surgeonID}">${surgeon.name} (${surgeon.specialization})</option>`;
        });
        
        if (surgerySelect) surgerySelect.innerHTML = surgeonOptions;
        if (emergencySelect) emergencySelect.innerHTML = surgeonOptions;
    }

    // Handle surgeon form submission
    handleSurgeonSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('surgeon-name').value,
            specialization: document.getElementById('surgeon-specialization').value,
            maxHoursPerDay: parseInt(document.getElementById('surgeon-max-hours').value),
            salaryPerHour: parseFloat(document.getElementById('surgeon-salary').value)
        };
        
        try {
            const surgeon = this.hospital.addSurgeon(formData);
            this.showStatusMessage(`Surgeon ${surgeon.name} added successfully`, 'success');
            document.getElementById('surgeon-form').reset();
            this.updateSurgeonDropdown();
            this.updateNurseList();
            this.updateDashboard();
        } catch (error) {
            this.showStatusMessage(`Error adding surgeon: ${error.message}`, 'error');
        }
    }

    // Handle nurse form submission
    handleNurseSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('nurse-name').value,
            qualificationLevel: parseInt(document.getElementById('nurse-qualification').value),
            specialization: document.getElementById('nurse-specialization').value,
            maxDutyHoursPerDay: parseInt(document.getElementById('nurse-max-hours').value),
            shiftTiming: document.getElementById('nurse-shift').value,
            salaryPerHour: parseFloat(document.getElementById('nurse-salary').value)
        };
        
        try {
            const nurse = this.hospital.addNurse(formData);
            this.showStatusMessage(`Nurse ${nurse.name} added successfully`, 'success');
            document.getElementById('nurse-form').reset();
            this.updateNurseList();
            this.updateDashboard();
        } catch (error) {
            this.showStatusMessage(`Error adding nurse: ${error.message}`, 'error');
        }
    }

    // Handle OT form submission
    handleOTSubmit(e) {
        e.preventDefault();
        
        const formData = {
            equipmentType: parseInt(document.getElementById('ot-equipment').value),
            maxSurgeriesPerDay: parseInt(document.getElementById('ot-max-surgeries').value),
            maintenanceStatus: parseInt(document.getElementById('ot-status').value),
            dailyAvailHours: parseInt(document.getElementById('ot-daily-hours').value)
        };
        
        try {
            const ot = this.hospital.addOT(formData);
            this.showStatusMessage(`OT ${ot.otID} added successfully`, 'success');
            document.getElementById('ot-form').reset();
            this.updateOTList();
            this.updateDashboard();
        } catch (error) {
            this.showStatusMessage(`Error adding OT: ${error.message}`, 'error');
        }
    }

    // Handle surgery form submission
    handleSurgerySubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientID: parseInt(document.getElementById('surgery-patient-id').value),
            surgeryType: parseInt(document.getElementById('surgery-type').value),
            assignedSurgeonID: parseInt(document.getElementById('surgery-surgeon').value),
            requiredNurses: parseInt(document.getElementById('surgery-nurses').value),
            estimatedDuration: parseInt(document.getElementById('surgery-duration').value),
            recoveryTime: parseInt(document.getElementById('surgery-recovery').value),
            equipmentType: parseInt(document.getElementById('surgery-equipment').value)
        };
        
        try {
            const surgery = this.hospital.addSurgery(formData);
            this.showStatusMessage(`Surgery ${surgery.surgeryID} added successfully`, 'success');
            document.getElementById('surgery-form').reset();
            this.updateSurgeryList();
            this.updateDashboard();
        } catch (error) {
            this.showStatusMessage(`Error adding surgery: ${error.message}`, 'error');
        }
    }

    // Handle emergency form submission
    handleEmergencySubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientID: parseInt(document.getElementById('emergency-patient-id').value),
            assignedSurgeonID: parseInt(document.getElementById('emergency-surgeon').value),
            requiredNurses: parseInt(document.getElementById('emergency-nurses').value),
            estimatedDuration: parseInt(document.getElementById('emergency-duration').value),
            recoveryTime: parseInt(document.getElementById('emergency-recovery').value),
            equipmentType: parseInt(document.getElementById('emergency-equipment').value)
        };
        
        const result = this.emergencyHandler.insertEmergencySurgery(formData);
        
        if (result.success) {
            this.showStatusMessage(`Emergency surgery ${result.surgery.surgeryID} scheduled successfully`, 'success');
            document.getElementById('emergency-form').reset();
            this.displayEmergencyLog();
            this.updateDashboard();
        } else {
            this.showStatusMessage(`Failed to schedule emergency surgery: ${result.reason}`, 'error');
        }
    }

    // Update nurse list display
    updateNurseList() {
        const container = document.getElementById('nurses-list');
        if (!container) return;
        
        let html = '';
        this.hospital.nurses.forEach(nurse => {
            const info = nurse.getInfo();
            html += `
                <div class="data-item">
                    <div class="data-item-info">
                        <strong>${info.name}</strong> - ${info.specialization} (Level ${info.qualification})
                        <br>Shift: ${info.shift} | Max Hours: ${info.maxHours} | Salary: Rs.${info.salaryPerHour}/hr
                    </div>
                    <div class="data-item-actions">
                        <button class="btn btn-small btn-danger" onclick="uiController.removeNurse(${info.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html || '<p>No nurses added yet</p>';
    }

    // Update OT list display
    updateOTList() {
        const container = document.getElementById('ots-list');
        if (!container) return;
        
        let html = '';
        this.hospital.ots.forEach(ot => {
            const info = ot.getInfo();
            html += `
                <div class="data-item">
                    <div class="data-item-info">
                        <strong>OT ${info.id}</strong> - ${info.equipment}
                        <br>Max Surgeries: ${info.maxSurgeries} | Daily Hours: ${info.dailyHours} | Status: ${info.status}
                    </div>
                    <div class="data-item-actions">
                        <button class="btn btn-small btn-danger" onclick="uiController.removeOT(${info.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html || '<p>No OTs added yet</p>';
    }

    // Update surgery list display
    updateSurgeryList() {
        const container = document.getElementById('surgeries-list');
        if (!container) return;
        
        let html = '';
        this.hospital.surgeries.forEach(surgery => {
            const info = surgery.getInfo();
            html += `
                <div class="data-item">
                    <div class="data-item-info">
                        <strong>Surgery ${info.id}</strong> - ${info.type} (Patient ${info.patient})
                        <br>Duration: ${info.duration}min | Surgeon: ${info.surgeon} | Nurses: ${info.nurses} | Equipment: ${info.equipment}
                        <br>Status: ${info.scheduled ? `Scheduled in OT ${info.ot} at ${info.startTime}` : 'Not Scheduled'}
                    </div>
                    <div class="data-item-actions">
                        <button class="btn btn-small btn-danger" onclick="uiController.removeSurgery(${info.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html || '<p>No surgeries added yet</p>';
    }

    // Display schedule
    displaySchedule() {
        const container = document.getElementById('schedule-display');
        if (!container) return;
        
        let html = '<h3>Operation Theatre Schedule</h3>';
        
        this.hospital.ots.forEach(ot => {
            const info = ot.getInfo();
            html += `
                <div class="report-card">
                    <h4>OT ${info.id} - ${info.equipment} (${info.status})</h4>
                    <table class="schedule-table">
                        <thead>
                            <tr>
                                <th>Time</th>
                                <th>Surgery ID</th>
                                <th>Type</th>
                                <th>Patient</th>
                                <th>Surgeon</th>
                                <th>Duration</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            const schedule = ot.getSchedule();
            const printedSurgeries = new Set();
            
            schedule.forEach(slot => {
                if (slot.type === 'maintenance') {
                    html += `
                        <tr class="text-warning">
                            <td>${slot.time}</td>
                            <td colspan="5">[MAINTENANCE BLOCKED]</td>
                        </tr>
                    `;
                } else if (slot.type === 'surgery' && !printedSurgeries.has(slot.surgeryID)) {
                    const surgery = this.hospital.getSurgery(slot.surgeryID);
                    if (surgery) {
                        printedSurgeries.add(slot.surgeryID);
                        html += `
                            <tr>
                                <td>${slot.time}</td>
                                <td>${surgery.surgeryID}</td>
                                <td>${Utils.surgeryTypeName(surgery.surgeryType)}</td>
                                <td>${surgery.patientID}</td>
                                <td>Dr. ${this.hospital.getSurgeon(surgery.assignedSurgeonID)?.name || 'Unknown'}</td>
                                <td>${surgery.estimatedDuration} min</td>
                            </tr>
                        `;
                    }
                }
            });
            
            html += `
                        </tbody>
                    </table>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    // Display emergency log
    displayEmergencyLog() {
        const container = document.getElementById('emergency-log');
        if (!container) return;
        
        let html = '<h3>Emergency Handling Log</h3>';
        
        this.emergencyHandler.emergencyLog.forEach(entry => {
            html += `
                <div class="log-item">
                    <strong>${entry.timestamp}</strong> - ${entry.message}
                </div>
            `;
        });
        
        container.innerHTML = html || '<p>No emergency activities yet</p>';
    }

    // Display reports
    displayReports() {
        const container = document.getElementById('reports-container');
        if (!container) return;
        
        let html = '';
        
        // Payroll Report
        const payrollReport = this.payrollCalculator.generatePayrollReport();
        html += this.createPayrollReportHTML(payrollReport);
        
        // Schedule Summary
        const scheduleSummary = this.scheduler.getScheduleSummary();
        html += this.createScheduleSummaryHTML(scheduleSummary);
        
        // Resource Utilization
        const utilization = this.scheduler.getOTUtilization();
        html += this.createUtilizationReportHTML(utilization);
        
        container.innerHTML = html;
    }

    // Create payroll report HTML
    createPayrollReportHTML(report) {
        let html = `
            <div class="report-card">
                <h3>Payroll Report</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Type</th>
                            <th>Name</th>
                            <th>Base Hours</th>
                            <th>OT Hours</th>
                            <th>OT Rate</th>
                            <th>Bonus</th>
                            <th>Final Pay</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        this.hospital.payrolls.forEach(payroll => {
            const info = payroll.getInfo();
            html += `
                <tr>
                    <td>${info.id}</td>
                    <td>${info.type}</td>
                    <td>${info.name}</td>
                    <td>${info.baseHours}</td>
                    <td>${info.overtimeHours}</td>
                    <td>Rs.${info.overtimeRate}</td>
                    <td>Rs.${info.emergencyBonus}</td>
                    <td><strong>Rs.${info.finalSalary}</strong></td>
                </tr>
            `;
        });
        
        html += `
                    </tbody>
                </table>
                <div class="mt-2">
                    <strong>Total Staffing Cost: Rs.${report.summary.totalCost.toFixed(2)}</strong>
                </div>
            </div>
        `;
        
        return html;
    }

    // Create schedule summary HTML
    createScheduleSummaryHTML(summary) {
        let html = `
            <div class="report-card">
                <h3>Schedule Summary</h3>
                <div class="dashboard-grid">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-procedures"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${summary.totalSurgeries}</h3>
                            <p>Total Surgeries</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${summary.scheduledCount}</h3>
                            <p>Scheduled</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-percentage"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${summary.schedulingRate}%</h3>
                            <p>Success Rate</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return html;
    }

    // Create utilization report HTML
    createUtilizationReportHTML(utilization) {
        let html = `
            <div class="report-card">
                <h3>OT Utilization Report</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>OT ID</th>
                            <th>Equipment</th>
                            <th>Surgeries</th>
                            <th>Max Capacity</th>
                            <th>Utilization</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        utilization.forEach(ot => {
            html += `
                <tr>
                    <td>${ot.otID}</td>
                    <td>${ot.equipment}</td>
                    <td>${ot.surgeries}</td>
                    <td>${ot.maxSurgeries}</td>
                    <td>${ot.utilizationRate}%</td>
                </tr>
            `;
        });
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        return html;
    }

    // Remove nurse
    removeNurse(nurseID) {
        if (confirm('Are you sure you want to remove this nurse?')) {
            const index = this.hospital.nurses.findIndex(n => n.nurseID === nurseID);
            if (index > -1) {
                this.hospital.nurses.splice(index, 1);
                this.updateNurseList();
                this.updateDashboard();
                this.showStatusMessage('Nurse removed successfully', 'success');
            }
        }
    }

    // Remove OT
    removeOT(otID) {
        if (confirm('Are you sure you want to remove this OT?')) {
            const index = this.hospital.ots.findIndex(ot => ot.otID === otID);
            if (index > -1) {
                this.hospital.ots.splice(index, 1);
                this.updateOTList();
                this.updateDashboard();
                this.showStatusMessage('OT removed successfully', 'success');
            }
        }
    }

    // Remove surgery
    removeSurgery(surgeryID) {
        if (confirm('Are you sure you want to remove this surgery?')) {
            const index = this.hospital.surgeries.findIndex(s => s.surgeryID === surgeryID);
            if (index > -1) {
                const surgery = this.hospital.surgeries[index];
                if (surgery.isScheduled) {
                    this.scheduler.freeSurgeryResources(surgery);
                }
                this.hospital.surgeries.splice(index, 1);
                this.updateSurgeryList();
                this.updateDashboard();
                this.showStatusMessage('Surgery removed successfully', 'success');
            }
        }
    }

    // Show status message
    showStatusMessage(message, type = 'info') {
        const statusContainer = document.getElementById('system-status');
        const statusItem = document.createElement('div');
        statusItem.className = 'status-item';
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-check-circle text-success';
        else if (type === 'error') icon = 'fa-exclamation-circle text-danger';
        else if (type === 'warning') icon = 'fa-exclamation-triangle text-warning';
        
        statusItem.innerHTML = `
            <i class="fas ${icon}"></i>
            <span>${message}</span>
        `;
        
        statusContainer.insertBefore(statusItem, statusContainer.firstChild);
        
        // Remove message after 5 seconds
        setTimeout(() => {
            if (statusItem.parentNode) {
                statusItem.parentNode.removeChild(statusItem);
            }
        }, 5000);
    }
}

// Global UI controller instance
let uiController;
