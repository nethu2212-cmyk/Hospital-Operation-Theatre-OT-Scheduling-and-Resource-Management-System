// Hospital OT Scheduling System - UI Controller with C Backend Integration

class UIController {
    constructor() {
        this.apiClient = new APIClient();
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
    async updateDashboard() {
        try {
            const stats = await this.apiClient.getStatus();
            
            document.getElementById('total-surgeries').textContent = stats.data.totalSurgeries;
            document.getElementById('total-ots').textContent = stats.data.totalOTs;
            document.getElementById('total-surgeons').textContent = stats.data.totalSurgeons;
            document.getElementById('total-nurses').textContent = stats.data.totalNurses;

            this.updateSystemStatus(stats.data);
        } catch (error) {
            console.error('Failed to update dashboard:', error);
            this.showBackendError();
        }
    }

    // Update system status
    updateSystemStatus(stats) {
        const statusContainer = document.getElementById('system-status');
        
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
            
            if (stats.conflicts > 0) {
                statusHTML += `
                    <div class="status-item">
                        <i class="fas fa-exclamation-circle text-danger"></i>
                        <span>${stats.conflicts} scheduling conflicts detected</span>
                    </div>
                `;
            }
        }
        
        statusContainer.innerHTML = statusHTML;
    }

    // Show backend error
    showBackendError() {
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
            `;
        }
    }

    // Update input forms dropdowns
    async updateInputForms() {
        await this.updateSurgeonDropdown();
        await this.updateNurseList();
        await this.updateOTList();
        await this.updateSurgeryList();
    }

    // Update surgeon dropdown
    async updateSurgeonDropdown() {
        try {
            const response = await this.apiClient.getSurgeons();
            const surgeons = response.data;
            
            const surgerySelect = document.getElementById('surgery-surgeon');
            const emergencySelect = document.getElementById('emergency-surgeon');
            
            let surgeonOptions = '<option value="">Select Surgeon</option>';
            surgeons.forEach(surgeon => {
                surgeonOptions += `<option value="${surgeon.surgeonID}">${surgeon.name} (${surgeon.specialization})</option>`;
            });
            
            if (surgerySelect) surgerySelect.innerHTML = surgeonOptions;
            if (emergencySelect) emergencySelect.innerHTML = surgeonOptions;
        } catch (error) {
            console.error('Failed to update surgeon dropdown:', error);
        }
    }

    // Handle surgeon form submission
    async handleSurgeonSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('surgeon-name').value,
            specialization: document.getElementById('surgeon-specialization').value,
            maxHoursPerDay: parseInt(document.getElementById('surgeon-max-hours').value),
            salaryPerHour: parseFloat(document.getElementById('surgeon-salary').value)
        };
        
        try {
            const result = await this.apiClient.addSurgeon(formData);
            
            if (result.status === 'success') {
                this.showStatusMessage(`Surgeon added successfully`, 'success');
                document.getElementById('surgeon-form').reset();
                await this.updateSurgeonDropdown();
                await this.updateNurseList();
                await this.updateDashboard();
            } else {
                this.showStatusMessage(`Error adding surgeon: ${result.message}`, 'error');
            }
        } catch (error) {
            console.error('Failed to add surgeon:', error);
            this.showStatusMessage(`Failed to add surgeon: ${error.message}`, 'error');
        }
    }

    // Handle nurse form submission
    async handleNurseSubmit(e) {
        e.preventDefault();
        
        // Convert shift timing to hours
        const shiftTiming = document.getElementById('nurse-shift').value;
        let shiftStartHour = 8, shiftEndHour = 16; // Default
        
        if (shiftTiming.includes('-')) {
            const [start, end] = shiftTiming.split('-');
            shiftStartHour = parseInt(start.split(':')[0]);
            shiftEndHour = parseInt(end.split(':')[0]);
        }
        
        const formData = {
            name: document.getElementById('nurse-name').value,
            qualificationLevel: parseInt(document.getElementById('nurse-qualification').value),
            specialization: document.getElementById('nurse-specialization').value,
            maxDutyHoursPerDay: parseInt(document.getElementById('nurse-max-hours').value),
            shiftStartHour: shiftStartHour,
            shiftEndHour: shiftEndHour,
            salaryPerHour: parseFloat(document.getElementById('nurse-salary').value)
        };
        
        try {
            const result = await this.apiClient.addNurse(formData);
            
            if (result.status === 'success') {
                this.showStatusMessage(`Nurse added successfully`, 'success');
                document.getElementById('nurse-form').reset();
                await this.updateNurseList();
                await this.updateDashboard();
            } else {
                this.showStatusMessage(`Error adding nurse: ${result.message}`, 'error');
            }
        } catch (error) {
            console.error('Failed to add nurse:', error);
            this.showStatusMessage(`Failed to add nurse: ${error.message}`, 'error');
        }
    }

    // Handle OT form submission
    async handleOTSubmit(e) {
        e.preventDefault();
        
        const formData = {
            equipmentType: parseInt(document.getElementById('ot-equipment').value),
            maxSurgeriesPerDay: parseInt(document.getElementById('ot-max-surgeries').value),
            dailyAvailHours: parseInt(document.getElementById('ot-daily-hours').value)
        };
        
        try {
            const result = await this.apiClient.addOT(formData);
            
            if (result.status === 'success') {
                this.showStatusMessage(`OT added successfully`, 'success');
                document.getElementById('ot-form').reset();
                await this.updateOTList();
                await this.updateDashboard();
            } else {
                this.showStatusMessage(`Error adding OT: ${result.message}`, 'error');
            }
        } catch (error) {
            console.error('Failed to add OT:', error);
            this.showStatusMessage(`Failed to add OT: ${error.message}`, 'error');
        }
    }

    // Handle surgery form submission
    async handleSurgerySubmit(e) {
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
            const result = await this.apiClient.addSurgery(formData);
            
            if (result.status === 'success') {
                this.showStatusMessage(`Surgery added successfully`, 'success');
                document.getElementById('surgery-form').reset();
                await this.updateSurgeryList();
                await this.updateDashboard();
            } else {
                this.showStatusMessage(`Error adding surgery: ${result.message}`, 'error');
            }
        } catch (error) {
            console.error('Failed to add surgery:', error);
            this.showStatusMessage(`Failed to add surgery: ${error.message}`, 'error');
        }
    }

    // Handle emergency form submission
    async handleEmergencySubmit(e) {
        e.preventDefault();
        
        const formData = {
            patientID: parseInt(document.getElementById('emergency-patient-id').value),
            assignedSurgeonID: parseInt(document.getElementById('emergency-surgeon').value),
            requiredNurses: parseInt(document.getElementById('emergency-nurses').value),
            estimatedDuration: parseInt(document.getElementById('emergency-duration').value),
            recoveryTime: parseInt(document.getElementById('emergency-recovery').value),
            equipmentType: parseInt(document.getElementById('emergency-equipment').value)
        };
        
        try {
            const result = await this.apiClient.insertEmergency(formData);
            
            if (result.status === 'success') {
                this.showStatusMessage(`Emergency surgery scheduled successfully`, 'success');
                document.getElementById('emergency-form').reset();
                await this.displayEmergencyLog();
                await this.updateDashboard();
            } else {
                this.showStatusMessage(`Failed to schedule emergency surgery: ${result.message}`, 'error');
            }
        } catch (error) {
            console.error('Failed to insert emergency surgery:', error);
            this.showStatusMessage(`Failed to schedule emergency surgery: ${error.message}`, 'error');
        }
    }

    // Update nurse list display
    async updateNurseList() {
        const container = document.getElementById('nurses-list');
        if (!container) return;
        
        try {
            const response = await this.apiClient.getNurses();
            const nurses = response.data;
            
            let html = '';
            nurses.forEach(nurse => {
                html += `
                    <div class="data-item">
                        <div class="data-item-info">
                            <strong>${nurse.name}</strong> - ${nurse.specialization} (Level ${nurse.qualificationLevel})
                            <br>Shift: ${nurse.shiftStartHour}:00-${nurse.shiftEndHour}:00 | Max Hours: ${nurse.maxDutyHoursPerDay} | Salary: Rs.${nurse.salaryPerHour}/hr
                            <br>Assigned: ${nurse.assignedSurgeries} surgeries | Worked: ${nurse.totalWorkedHours}h
                        </div>
                        <div class="data-item-actions">
                            <button class="btn btn-small btn-danger" onclick="uiController.removeNurse(${nurse.nurseID})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
            
            container.innerHTML = html || '<p>No nurses added yet</p>';
        } catch (error) {
            console.error('Failed to update nurse list:', error);
            container.innerHTML = '<p>Failed to load nurses</p>';
        }
    }

    // Update OT list display
    async updateOTList() {
        const container = document.getElementById('ots-list');
        if (!container) return;
        
        try {
            const response = await this.apiClient.getOTs();
            const ots = response.data;
            
            let html = '';
            ots.forEach(ot => {
                html += `
                    <div class="data-item">
                        <div class="data-item-info">
                            <strong>OT ${ot.otID}</strong> - ${ot.equipment}
                            <br>Max Surgeries: ${ot.maxSurgeriesPerDay} | Daily Hours: ${ot.dailyAvailHours} | Status: ${ot.maintenanceStatus}
                            <br>Equipment Health: ${ot.equipmentHealth}% | Current Surgeries: ${ot.surgeryCount}
                        </div>
                        <div class="data-item-actions">
                            <button class="btn btn-small btn-danger" onclick="uiController.removeOT(${ot.otID})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
            
            container.innerHTML = html || '<p>No OTs added yet</p>';
        } catch (error) {
            console.error('Failed to update OT list:', error);
            container.innerHTML = '<p>Failed to load OTs</p>';
        }
    }

    // Update surgery list display
    async updateSurgeryList() {
        const container = document.getElementById('surgeries-list');
        if (!container) return;
        
        try {
            const response = await this.apiClient.getSurgeries();
            const surgeries = response.data;
            
            let html = '';
            surgeries.forEach(surgery => {
                html += `
                    <div class="data-item">
                        <div class="data-item-info">
                            <strong>Surgery ${surgery.surgeryID}</strong> - ${surgery.type} (Patient ${surgery.patientID})
                            <br>Duration: ${surgery.estimatedDuration}min | Surgeon: ${surgery.assignedSurgeonID} | Nurses: ${surgery.requiredNurses} | Equipment: ${surgery.equipment}
                            <br>Status: ${surgery.isScheduled ? `Scheduled in OT ${surgery.assignedOT} at ${surgery.startTime}` : 'Not Scheduled'}
                        </div>
                        <div class="data-item-actions">
                            <button class="btn btn-small btn-danger" onclick="uiController.removeSurgery(${surgery.surgeryID})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
            
            container.innerHTML = html || '<p>No surgeries added yet</p>';
        } catch (error) {
            console.error('Failed to update surgery list:', error);
            container.innerHTML = '<p>Failed to load surgeries</p>';
        }
    }

    // Display schedule
    async displaySchedule() {
        const container = document.getElementById('schedule-display');
        if (!container) return;
        
        try {
            const response = await this.apiClient.getSchedule();
            const scheduleData = response.data;
            
            let html = '<h3>Operation Theatre Schedule</h3>';
            
            scheduleData.forEach(ot => {
                html += `
                    <div class="report-card">
                        <h4>OT ${ot.otID} - ${ot.equipment} (${ot.status})</h4>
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
                
                if (ot.schedule && ot.schedule.length > 0) {
                    ot.schedule.forEach(slot => {
                        html += `
                            <tr>
                                <td>${slot.time}</td>
                                <td>${slot.surgeryID}</td>
                                <td>${slot.type}</td>
                                <td>${slot.patientID}</td>
                                <td>Surgeon ${slot.surgeonID}</td>
                                <td>${slot.duration} min</td>
                            </tr>
                        `;
                    });
                } else {
                    html += '<tr><td colspan="6">No surgeries scheduled</td></tr>';
                }
                
                html += `
                            </tbody>
                        </table>
                    </div>
                `;
            });
            
            container.innerHTML = html;
        } catch (error) {
            console.error('Failed to display schedule:', error);
            container.innerHTML = '<p>Failed to load schedule</p>';
        }
    }

    // Display emergency log
    async displayEmergencyLog() {
        const container = document.getElementById('emergency-log');
        if (!container) return;
        
        let html = '<h3>Emergency Handling Log</h3>';
        html += '<div class="log-item"><strong>System Ready</strong> - Emergency handling system operational</div>';
        
        container.innerHTML = html;
    }

    // Display reports
    async displayReports() {
        const container = document.getElementById('reports-container');
        if (!container) return;
        
        try {
            // Get payroll data
            const payrollResponse = await this.apiClient.calculatePayroll();
            const payrollData = payrollResponse.data;
            
            // Get system statistics
            const statsResponse = await this.apiClient.getStatus();
            const stats = statsResponse.data;
            
            let html = '';
            
            // Payroll Report
            html += this.createPayrollReportHTML(payrollData);
            
            // Schedule Summary
            html += this.createScheduleSummaryHTML(stats);
            
            // Resource Utilization
            html += this.createUtilizationReportHTML(stats);
            
            container.innerHTML = html;
        } catch (error) {
            console.error('Failed to display reports:', error);
            container.innerHTML = '<p>Failed to load reports</p>';
        }
    }

    // Create payroll report HTML
    createPayrollReportHTML(payrollData) {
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
        
        payrollData.forEach(payroll => {
            html += `
                <tr>
                    <td>${payroll.staffID}</td>
                    <td>${payroll.staffType}</td>
                    <td>${payroll.name}</td>
                    <td>${payroll.baseHours}</td>
                    <td>${payroll.overtimeHours}</td>
                    <td>Rs.${payroll.overtimeRate}</td>
                    <td>Rs.${(payroll.emergencyBonus + payroll.nightShiftBonus).toFixed(2)}</td>
                    <td><strong>Rs.${payroll.finalSalary}</strong></td>
                </tr>
            `;
        });
        
        const totalCost = payrollData.reduce((sum, p) => sum + p.finalSalary, 0);
        
        html += `
                    </tbody>
                </table>
                <div class="mt-2">
                    <strong>Total Staffing Cost: Rs.${totalCost.toFixed(2)}</strong>
                </div>
            </div>
        `;
        
        return html;
    }

    // Create schedule summary HTML
    createScheduleSummaryHTML(stats) {
        let html = `
            <div class="report-card">
                <h3>Schedule Summary</h3>
                <div class="dashboard-grid">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-procedures"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.totalSurgeries}</h3>
                            <p>Total Surgeries</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.scheduledSurgeries}</h3>
                            <p>Scheduled</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-percentage"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.utilizationRate}%</h3>
                            <p>Success Rate</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return html;
    }

    // Create utilization report HTML
    createUtilizationReportHTML(stats) {
        let html = `
            <div class="report-card">
                <h3>System Utilization</h3>
                <div class="dashboard-grid">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-door-open"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.activeOTs}/${stats.totalOTs}</h3>
                            <p>Active OTs</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-user-md"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.totalSurgeons}</h3>
                            <p>Surgeons</p>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-icon">
                            <i class="fas fa-user-nurse"></i>
                        </div>
                        <div class="stat-info">
                            <h3>${stats.totalNurses}</h3>
                            <p>Nurses</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return html;
    }

    // Remove nurse (placeholder - would need delete endpoint)
    removeNurse(nurseID) {
        this.showStatusMessage('Delete functionality not yet implemented', 'warning');
    }

    // Remove OT (placeholder - would need delete endpoint)
    removeOT(otID) {
        this.showStatusMessage('Delete functionality not yet implemented', 'warning');
    }

    // Remove surgery (placeholder - would need delete endpoint)
    removeSurgery(surgeryID) {
        this.showStatusMessage('Delete functionality not yet implemented', 'warning');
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

    // Show loading state
    showLoadingState(elementId, show = true) {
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
}

// Global UI controller instance
let uiController;
