// Hospital OT Scheduling System - Complete Frontend with C Backend Integration

class HospitalSystem {
    constructor() {
        this.apiClient = new APIClient();
        this.currentTab = 'dashboard';
        this.refreshInterval = null;
        this.isDarkMode = false;
        
        this.initializeApp();
    }

    async initializeApp() {
        try {
            await this.checkBackendConnection();
            this.setupEventListeners();
            this.startAutoRefresh();
            await this.loadInitialData();
            console.log('Hospital OT System initialized successfully');
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showAlert('error', 'Failed to initialize. Please ensure the C backend is running on port 8080.');
        }
    }

    async checkBackendConnection() {
        try {
            const health = await this.apiClient.healthCheck();
            this.updateBackendStatus(true);
            return true;
        } catch (error) {
            this.updateBackendStatus(false);
            throw error;
        }
    }

    updateBackendStatus(isOnline) {
        const statusIndicator = document.getElementById('backend-status');
        const statusText = document.getElementById('backend-status-text');
        
        if (isOnline) {
            statusIndicator.className = 'status-indicator status-online';
            statusText.textContent = 'Online';
        } else {
            statusIndicator.className = 'status-indicator status-offline';
            statusText.textContent = 'Offline - Start C backend server';
        }
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                const tabName = e.target.closest('.tab-button').getAttribute('onclick').match(/switchTab\('(.+)'\)/)[1];
                this.switchTab(tabName);
            });
        });

        // Form submissions are handled via onsubmit attributes in HTML
        // Additional event listeners can be added here as needed
    }

    startAutoRefresh() {
        // Refresh dashboard every 30 seconds
        this.refreshInterval = setInterval(() => {
            if (this.currentTab === 'dashboard') {
                this.updateDashboard();
            }
        }, 30000);
    }

    async loadInitialData() {
        await this.updateDashboard();
        await this.updateDropdowns();
    }

    // Tab Management
    switchTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.add('hidden');
        });
        
        // Remove active class from all buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(`${tabName}-tab`).classList.remove('hidden');
        
        // Add active class to clicked button
        event.target.classList.add('active');
        
        this.currentTab = tabName;
        
        // Load tab-specific data
        this.loadTabData(tabName);
    }

    async loadTabData(tabName) {
        switch(tabName) {
            case 'dashboard':
                await this.updateDashboard();
                break;
            case 'input':
                await this.updateInputForms();
                break;
            case 'schedule':
                await this.updateSchedule();
                break;
            case 'emergency':
                await this.updateEmergencyForm();
                break;
            case 'reports':
                await this.updateReports();
                break;
            case 'maintenance':
                await this.updateMaintenance();
                break;
        }
    }

    // Dashboard Functions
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
        }
    }

    updateSystemStatus(stats) {
        const statusContainer = document.getElementById('system-status');
        let statusHTML = '';
        
        if (stats.totalSurgeries === 0) {
            statusHTML = `
                <div class="flex items-center">
                    <i class="fas fa-info-circle text-blue-500 mr-3"></i>
                    <span>System ready. Load demo data or enter manual data to begin.</span>
                </div>
            `;
        } else {
            statusHTML = `
                <div class="flex items-center">
                    <i class="fas fa-check-circle text-green-500 mr-3"></i>
                    <span>${stats.scheduledSurgeries} of ${stats.totalSurgeries} surgeries scheduled (${stats.utilizationRate}%)</span>
                </div>
            `;
            
            if (stats.unscheduledSurgeries > 0) {
                statusHTML += `
                    <div class="flex items-center">
                        <i class="fas fa-exclamation-triangle text-yellow-500 mr-3"></i>
                        <span>${stats.unscheduledSurgeries} surgeries remain unscheduled</span>
                    </div>
                `;
            }
            
            if (stats.conflicts > 0) {
                statusHTML += `
                    <div class="flex items-center">
                        <i class="fas fa-exclamation-circle text-red-500 mr-3"></i>
                        <span>${stats.conflicts} scheduling conflicts detected</span>
                    </div>
                `;
            }
        }
        
        statusContainer.innerHTML = statusHTML;
    }

    // Input Form Functions
    async updateInputForms() {
        await this.updateDropdowns();
        await this.updateDataLists();
    }

    async updateDropdowns() {
        try {
            // Update surgeon dropdowns
            const surgeons = await this.apiClient.getSurgeons();
            const surgeonOptions = '<option value="">Select Surgeon</option>' + 
                surgeons.data.map(s => `<option value="${s.surgeonID}">${s.name} (${s.specialization})</option>`).join('');
            
            document.getElementById('surgery-surgeon').innerHTML = surgeonOptions;
            document.getElementById('emergency-surgeon').innerHTML = surgeonOptions;
            
            // Update OT dropdowns
            const ots = await this.apiClient.getOTs();
            const otOptions = '<option value="">Select OT</option>' + 
                ots.data.map(ot => `<option value="${ot.otID}">OT ${ot.otID} (${ot.equipment})</option>`).join('');
            
            document.getElementById('maintenance-ot').innerHTML = otOptions;
            
        } catch (error) {
            console.error('Failed to update dropdowns:', error);
        }
    }

    async updateDataLists() {
        await this.updateSurgeonsList();
        await this.updateNursesList();
        await this.updateOTsList();
        await this.updateSurgeriesList();
    }

    async updateSurgeonsList() {
        try {
            const surgeons = await this.apiClient.getSurgeons();
            const listHTML = surgeons.data.map(surgeon => `
                <div class="bg-gray-50 p-3 rounded-lg mb-2">
                    <div class="flex justify-between items-start">
                        <div>
                            <strong>${surgeon.name}</strong><br>
                            <span class="text-sm text-gray-600">${surgeon.specialization}</span><br>
                            <span class="text-xs">Max Hours: ${surgeon.maxHoursPerDay} | Salary: Rs.${surgeon.salaryPerHour}/hr</span><br>
                            <span class="text-xs">Assigned: ${surgeon.assignedSurgeries} surgeries</span>
                        </div>
                        <button onclick="removeSurgeon(${surgeon.surgeonID})" class="btn-danger btn-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('surgeons-list').innerHTML = listHTML || '<p class="text-gray-500">No surgeons added yet</p>';
        } catch (error) {
            console.error('Failed to update surgeons list:', error);
        }
    }

    async updateNursesList() {
        try {
            const nurses = await this.apiClient.getNurses();
            const listHTML = nurses.data.map(nurse => `
                <div class="bg-gray-50 p-3 rounded-lg mb-2">
                    <div class="flex justify-between items-start">
                        <div>
                            <strong>${nurse.name}</strong> (Level ${nurse.qualificationLevel})<br>
                            <span class="text-sm text-gray-600">${nurse.specialization}</span><br>
                            <span class="text-xs">Shift: ${nurse.shiftStartHour}:00-${nurse.shiftEndHour}:00</span><br>
                            <span class="text-xs">Assigned: ${nurse.assignedSurgeries} surgeries</span>
                        </div>
                        <button onclick="removeNurse(${nurse.nurseID})" class="btn-danger btn-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('nurses-list').innerHTML = listHTML || '<p class="text-gray-500">No nurses added yet</p>';
        } catch (error) {
            console.error('Failed to update nurses list:', error);
        }
    }

    async updateOTsList() {
        try {
            const ots = await this.apiClient.getOTs();
            const listHTML = ots.data.map(ot => `
                <div class="bg-gray-50 p-3 rounded-lg mb-2">
                    <div class="flex justify-between items-start">
                        <div>
                            <strong>OT ${ot.otID}</strong> - ${ot.equipment}<br>
                            <span class="text-sm text-gray-600">Max Surgeries: ${ot.maxSurgeriesPerDay}</span><br>
                            <span class="text-xs">Health: ${ot.equipmentHealth}% | Current: ${ot.surgeryCount}</span>
                        </div>
                        <button onclick="removeOT(${ot.otID})" class="btn-danger btn-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('ots-list').innerHTML = listHTML || '<p class="text-gray-500">No OTs added yet</p>';
        } catch (error) {
            console.error('Failed to update OTs list:', error);
        }
    }

    async updateSurgeriesList() {
        try {
            const surgeries = await this.apiClient.getSurgeries();
            const listHTML = surgeries.data.map(surgery => `
                <div class="bg-gray-50 p-3 rounded-lg mb-2">
                    <div class="flex justify-between items-start">
                        <div>
                            <strong>Surgery ${surgery.surgeryID}</strong> - ${surgery.type}<br>
                            <span class="text-sm text-gray-600">Patient: ${surgery.patientID}</span><br>
                            <span class="text-xs">Duration: ${surgery.estimatedDuration}min | Nurses: ${surgery.requiredNurses}</span><br>
                            <span class="text-xs">Status: ${surgery.isScheduled ? `OT ${surgery.assignedOT} at ${surgery.startTime}` : 'Not Scheduled'}</span>
                        </div>
                        <button onclick="removeSurgery(${surgery.surgeryID})" class="btn-danger btn-sm">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('surgeries-list').innerHTML = listHTML || '<p class="text-gray-500">No surgeries added yet</p>';
        } catch (error) {
            console.error('Failed to update surgeries list:', error);
        }
    }

    // Form Submission Handlers
    async addSurgeon(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const formData = {
                name: document.getElementById('surgeon-name').value,
                specialization: document.getElementById('surgeon-specialization').value,
                maxHoursPerDay: parseInt(document.getElementById('surgeon-max-hours').value),
                salaryPerHour: parseFloat(document.getElementById('surgeon-salary').value)
            };
            
            const result = await this.apiClient.addSurgeon(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'Surgeon added successfully');
                document.getElementById('surgeon-form').reset();
                await this.updateSurgeonsList();
                await this.updateDropdowns();
                await this.updateDashboard();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to add surgeon: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async addNurse(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const shiftTiming = document.getElementById('nurse-shift').value;
            let shiftStartHour = 8, shiftEndHour = 16;
            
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
            
            const result = await this.apiClient.addNurse(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'Nurse added successfully');
                document.getElementById('nurse-form').reset();
                await this.updateNursesList();
                await this.updateDashboard();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to add nurse: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async addOT(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const formData = {
                equipmentType: parseInt(document.getElementById('ot-equipment').value),
                maxSurgeriesPerDay: parseInt(document.getElementById('ot-max-surgeries').value),
                dailyAvailHours: parseInt(document.getElementById('ot-daily-hours').value)
            };
            
            const result = await this.apiClient.addOT(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'OT added successfully');
                document.getElementById('ot-form').reset();
                await this.updateOTsList();
                await this.updateDropdowns();
                await this.updateDashboard();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to add OT: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async addSurgery(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const formData = {
                patientID: parseInt(document.getElementById('surgery-patient-id').value),
                surgeryType: parseInt(document.getElementById('surgery-type').value),
                assignedSurgeonID: parseInt(document.getElementById('surgery-surgeon').value),
                requiredNurses: parseInt(document.getElementById('surgery-nurses').value),
                estimatedDuration: parseInt(document.getElementById('surgery-duration').value),
                recoveryTime: parseInt(document.getElementById('surgery-recovery').value),
                equipmentType: parseInt(document.getElementById('surgery-equipment').value)
            };
            
            const result = await this.apiClient.addSurgery(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'Surgery added successfully');
                document.getElementById('surgery-form').reset();
                await this.updateSurgeriesList();
                await this.updateDashboard();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to add surgery: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    // Schedule Management
    async generateSchedule() {
        this.showLoading(true);
        
        try {
            const status = await this.apiClient.getStatus();
            
            if (status.data.totalSurgeries === 0) {
                this.showAlert('warning', 'No surgeries to schedule. Please add surgeries first.');
                return;
            }
            
            const result = await this.apiClient.generateSchedule();
            
            if (result.status === 'success') {
                this.showAlert('success', `Schedule generated: ${result.data.scheduled} scheduled, ${result.data.failed} failed`);
                await this.updateDashboard();
                await this.updateSchedule();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to generate schedule: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async updateSchedule() {
        try {
            const schedule = await this.apiClient.getSchedule();
            const scheduleHTML = this.renderSchedule(schedule.data);
            document.getElementById('schedule-content').innerHTML = scheduleHTML;
        } catch (error) {
            document.getElementById('schedule-content').innerHTML = '<p class="text-gray-500">Failed to load schedule</p>';
        }
    }

    renderSchedule(scheduleData) {
        if (!scheduleData || scheduleData.length === 0) {
            return '<p class="text-gray-500">No schedule available. Generate a schedule first.</p>';
        }
        
        return scheduleData.map(ot => `
            <div class="mb-6">
                <h4 class="font-semibold text-lg mb-3">OT ${ot.otID} - ${ot.equipment} (${ot.status})</h4>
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
                        ${ot.schedule && ot.schedule.length > 0 ? 
                            ot.schedule.map(slot => `
                                <tr>
                                    <td>${slot.time}</td>
                                    <td>${slot.surgeryID}</td>
                                    <td>${slot.type}</td>
                                    <td>${slot.patientID}</td>
                                    <td>Dr. ${slot.surgeonID}</td>
                                    <td>${slot.duration} min</td>
                                </tr>
                            `).join('') :
                            '<tr><td colspan="6" class="text-center text-gray-500">No surgeries scheduled</td></tr>'
                        }
                    </tbody>
                </table>
            </div>
        `).join('');
    }

    // Emergency Management
    async insertEmergency(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const formData = {
                patientID: parseInt(document.getElementById('emergency-patient-id').value),
                assignedSurgeonID: parseInt(document.getElementById('emergency-surgeon').value),
                requiredNurses: parseInt(document.getElementById('emergency-nurses').value),
                estimatedDuration: parseInt(document.getElementById('emergency-duration').value),
                recoveryTime: parseInt(document.getElementById('emergency-recovery').value),
                equipmentType: parseInt(document.getElementById('emergency-equipment').value)
            };
            
            const result = await this.apiClient.insertEmergency(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'Emergency surgery scheduled successfully');
                document.getElementById('emergency-form').reset();
                this.addEmergencyLog(`Emergency Surgery ${result.data.surgeryID} scheduled for patient ${formData.patientID}`);
                await this.updateDashboard();
                await this.updateSchedule();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to schedule emergency: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    addEmergencyLog(message) {
        const logContainer = document.getElementById('emergency-log');
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = `
            <div class="bg-red-50 border border-red-200 p-3 rounded">
                <div class="flex items-start">
                    <i class="fas fa-exclamation-triangle text-red-500 mr-2 mt-1"></i>
                    <div>
                        <div class="font-semibold">Emergency Alert</div>
                        <div class="text-sm">${message}</div>
                        <div class="text-xs text-gray-500 mt-1">${timestamp}</div>
                    </div>
                </div>
            </div>
        `;
        
        logContainer.insertAdjacentHTML('afterbegin', logEntry);
        
        // Keep only last 10 entries
        const entries = logContainer.children;
        if (entries.length > 10) {
            logContainer.removeChild(entries[entries.length - 1]);
        }
    }

    async updateEmergencyForm() {
        await this.updateDropdowns();
    }

    // Reports Management
    async generateAllReports() {
        this.showLoading(true);
        
        try {
            const payroll = await this.apiClient.calculatePayroll();
            const status = await this.apiClient.getStatus();
            
            const reportsHTML = this.renderReports(payroll.data, status.data);
            document.getElementById('reports-overview').innerHTML = reportsHTML;
            
            this.showAlert('success', 'Reports generated successfully');
        } catch (error) {
            this.showAlert('error', 'Failed to generate reports: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    renderReports(payrollData, statusData) {
        const totalCost = payrollData.reduce((sum, p) => sum + p.finalSalary, 0);
        
        return `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div class="bg-blue-50 p-4 rounded-lg">
                    <h4 class="font-semibold text-blue-800">Total Staff</h4>
                    <p class="text-2xl font-bold">${statusData.totalSurgeons + statusData.totalNurses}</p>
                </div>
                <div class="bg-green-50 p-4 rounded-lg">
                    <h4 class="font-semibold text-green-800">Total Cost</h4>
                    <p class="text-2xl font-bold">Rs.${totalCost.toFixed(2)}</p>
                </div>
                <div class="bg-purple-50 p-4 rounded-lg">
                    <h4 class="font-semibold text-purple-800">Scheduling Rate</h4>
                    <p class="text-2xl font-bold">${statusData.utilizationRate}%</p>
                </div>
            </div>
            
            <div class="bg-gray-50 p-4 rounded-lg">
                <h4 class="font-semibold mb-3">Payroll Summary</h4>
                <table class="w-full text-sm">
                    <thead>
                        <tr class="border-b">
                            <th class="text-left p-2">Name</th>
                            <th class="text-left p-2">Type</th>
                            <th class="text-right p-2">Base Hours</th>
                            <th class="text-right p-2">OT Hours</th>
                            <th class="text-right p-2">Final Pay</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${payrollData.slice(0, 10).map(p => `
                            <tr class="border-b">
                                <td class="p-2">${p.name}</td>
                                <td class="p-2">${p.staffType}</td>
                                <td class="text-right p-2">${p.baseHours}</td>
                                <td class="text-right p-2">${p.overtimeHours}</td>
                                <td class="text-right p-2 font-semibold">Rs.${p.finalSalary.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                ${payrollData.length > 10 ? `<p class="text-sm text-gray-500 mt-2">Showing first 10 of ${payrollData.length} entries</p>` : ''}
            </div>
        `;
    }

    async exportPayroll() {
        try {
            const payroll = await this.apiClient.calculatePayroll();
            const csvContent = this.generatePayrollCSV(payroll.data);
            this.downloadCSV(csvContent, 'payroll_report.csv');
            this.showAlert('success', 'Payroll exported successfully');
        } catch (error) {
            this.showAlert('error', 'Failed to export payroll: ' + error.message);
        }
    }

    generatePayrollCSV(payrollData) {
        let csv = 'Staff ID,Type,Name,Base Hours,Hourly Rate,Overtime Hours,Overtime Rate,Emergency Bonus,Night Shift Bonus,Final Salary\n';
        
        payrollData.forEach(p => {
            csv += `${p.staffID},${p.staffType},"${p.name}",${p.baseHours},${p.hourlyRate},${p.overtimeHours},${p.overtimeRate},${p.emergencyBonus},${p.nightShiftBonus},${p.finalSalary}\n`;
        });
        
        return csv;
    }

    // Maintenance Management
    async scheduleMaintenance(event) {
        event.preventDefault();
        this.showLoading(true);
        
        try {
            const formData = {
                otID: parseInt(document.getElementById('maintenance-ot').value),
                startSlot: parseInt(document.getElementById('maintenance-start').value),
                duration: parseInt(document.getElementById('maintenance-duration').value)
            };
            
            const result = await this.apiClient.scheduleMaintenance(formData);
            
            if (result.status === 'success') {
                this.showAlert('success', 'Maintenance scheduled successfully');
                document.getElementById('maintenance-form').reset();
                await this.updateMaintenance();
                await this.updateDashboard();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to schedule maintenance: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async updateMaintenance() {
        try {
            const ots = await this.apiClient.getOTs();
            const equipmentStatusHTML = ots.data.map(ot => `
                <div class="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                        <strong>OT ${ot.otID}</strong> - ${ot.equipment}<br>
                        <span class="text-sm">Health: ${ot.equipmentHealth}%</span>
                    </div>
                    <div class="text-right">
                        <div class="text-sm ${ot.equipmentHealth > 70 ? 'text-green-600' : ot.equipmentHealth > 40 ? 'text-yellow-600' : 'text-red-600'}">
                            ${ot.equipmentHealth > 70 ? 'Good' : ot.equipmentHealth > 40 ? 'Fair' : 'Poor'}
                        </div>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('equipment-status').innerHTML = equipmentStatusHTML;
        } catch (error) {
            console.error('Failed to update maintenance:', error);
        }
    }

    async updateReports() {
        // Reports are loaded on demand when generateAllReports is called
    }

    // Utility Functions
    async loadDemoData() {
        this.showLoading(true);
        
        try {
            const result = await this.apiClient.loadDemoData();
            
            if (result.status === 'success') {
                this.showAlert('success', `Demo data loaded: ${result.data.surgeries} surgeries, ${result.data.ots} OTs, ${result.data.surgeons} surgeons, ${result.data.nurses} nurses`);
                await this.updateDashboard();
                await this.updateInputForms();
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to load demo data: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async clearAllData() {
        if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            return;
        }
        
        this.showLoading(true);
        
        try {
            const result = await this.apiClient.clearAllData();
            
            if (result.status === 'success') {
                this.showAlert('success', 'All data cleared successfully');
                await this.updateDashboard();
                await this.updateInputForms();
                
                // Clear displays
                document.getElementById('schedule-content').innerHTML = '<p class="text-gray-500">No schedule to display. Add data and generate schedule.</p>';
                document.getElementById('reports-overview').innerHTML = '<p class="text-gray-500">Click "Generate All Reports" to view system analytics.</p>';
                document.getElementById('emergency-log').innerHTML = '<p class="text-gray-500">No emergency activities yet.</p>';
            } else {
                this.showAlert('error', result.message);
            }
        } catch (error) {
            this.showAlert('error', 'Failed to clear data: ' + error.message);
        } finally {
            this.showLoading(false);
        }
    }

    async saveData() {
        this.showAlert('info', 'Data persistence is handled automatically by the C backend');
    }

    async loadData() {
        this.showAlert('info', 'Data is automatically loaded when the backend starts');
    }

    async refreshSchedule() {
        await this.updateSchedule();
        this.showAlert('success', 'Schedule refreshed');
    }

    async exportSchedule() {
        this.showAlert('info', 'Schedule export functionality will be added to the C backend');
    }

    async exportAllReports() {
        await this.generateAllReports();
        await this.exportPayroll();
    }

    // Remove functions (placeholders for future implementation)
    async removeSurgeon(surgeonID) {
        this.showAlert('info', 'Delete functionality will be added to the C backend');
    }

    async removeNurse(nurseID) {
        this.showAlert('info', 'Delete functionality will be added to the C backend');
    }

    async removeOT(otID) {
        this.showAlert('info', 'Delete functionality will be added to the C backend');
    }

    async removeSurgery(surgeryID) {
        this.showAlert('info', 'Delete functionality will be added to the C backend');
    }

    // UI Helper Functions
    showAlert(type, message) {
        const alertContainer = document.getElementById('alert-container');
        const alertClass = type === 'success' ? 'alert-success' : 
                           type === 'error' ? 'alert-error' : 
                           type === 'warning' ? 'alert-warning' : 'alert-info';
        
        const alertHTML = `
            <div class="alert ${alertClass}">
                <div class="flex items-center">
                    <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'} mr-2"></i>
                    <span>${message}</span>
                </div>
            </div>
        `;
        
        alertContainer.insertAdjacentHTML('afterbegin', alertHTML);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            const alerts = alertContainer.children;
            if (alerts.length > 0) {
                alertContainer.removeChild(alerts[0]);
            }
        }, 5000);
    }

    showLoading(show) {
        const overlay = document.getElementById('loading-overlay');
        if (show) {
            overlay.classList.remove('hidden');
            overlay.classList.add('flex');
        } else {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    downloadCSV(content, filename) {
        const blob = new Blob([content], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        // Theme toggle functionality can be implemented here
        this.showAlert('info', 'Theme toggle will be implemented in future updates');
    }
}

// Global Functions (called from HTML)
let hospitalSystem;

async function switchTab(tabName) {
    hospitalSystem.switchTab(tabName);
}

async function loadDemoData() {
    await hospitalSystem.loadDemoData();
}

async function generateSchedule() {
    await hospitalSystem.generateSchedule();
}

async function clearAllData() {
    await hospitalSystem.clearAllData();
}

async function saveData() {
    await hospitalSystem.saveData();
}

async function loadData() {
    await hospitalSystem.loadData();
}

async function refreshSchedule() {
    await hospitalSystem.refreshSchedule();
}

async function exportSchedule() {
    await hospitalSystem.exportSchedule();
}

async function generateAllReports() {
    await hospitalSystem.generateAllReports();
}

async function exportPayroll() {
    await hospitalSystem.exportPayroll();
}

async function exportAllReports() {
    await hospitalSystem.exportAllReports();
}

async function addSurgeon(event) {
    await hospitalSystem.addSurgeon(event);
}

async function addNurse(event) {
    await hospitalSystem.addNurse(event);
}

async function addOT(event) {
    await hospitalSystem.addOT(event);
}

async function addSurgery(event) {
    await hospitalSystem.addSurgery(event);
}

async function insertEmergency(event) {
    await hospitalSystem.insertEmergency(event);
}

async function scheduleMaintenance(event) {
    await hospitalSystem.scheduleMaintenance(event);
}

async function removeSurgeon(surgeonID) {
    await hospitalSystem.removeSurgeon(surgeonID);
}

async function removeNurse(nurseID) {
    await hospitalSystem.removeNurse(nurseID);
}

async function removeOT(otID) {
    await hospitalSystem.removeOT(otID);
}

async function removeSurgery(surgeryID) {
    await hospitalSystem.removeSurgery(surgeryID);
}

function toggleTheme() {
    hospitalSystem.toggleTheme();
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    hospitalSystem = new HospitalSystem();
});
