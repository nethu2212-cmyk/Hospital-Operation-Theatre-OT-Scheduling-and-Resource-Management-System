// Hospital OT Scheduling System - Functional Frontend JavaScript
// Handles all frontend operations and backend API integration

class HospitalOTFrontend {
    constructor() {
        this.api = new APIClient();
        this.currentData = {
            ots: [],
            surgeons: [],
            nurses: [],
            surgeries: [],
            schedule: [],
            emergencies: [],
            payroll: []
        };
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadInitialData();
        this.updateDashboard();
        this.renderActiveTab();
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });

        // Filter dropdowns
        document.getElementById('surgeon-filter')?.addEventListener('change', (e) => {
            this.filterSurgeons(e.target.value);
        });

        // Auto-refresh data every 30 seconds
        setInterval(() => {
            this.refreshData();
        }, 30000);
    }

    async loadInitialData() {
        try {
            // Load all data from backend
            this.currentData.ots = await this.api.getOTs();
            this.currentData.surgeons = await this.api.getSurgeons();
            this.currentData.nurses = await this.api.getNurses();
            this.currentData.surgeries = await this.api.getSurgeries();
            this.currentData.schedule = await this.api.getSchedule();
            this.currentData.payroll = await this.api.getPayroll();

            console.log('Initial data loaded successfully');
        } catch (error) {
            console.error('Failed to load initial data:', error);
            this.showNotification('Failed to connect to backend', 'error');
        }
    }

    async refreshData() {
        try {
            await this.loadInitialData();
            this.renderActiveTab();
            console.log('Data refreshed successfully');
        } catch (error) {
            console.error('Failed to refresh data:', error);
        }
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        this.renderActiveTab();
    }

    renderActiveTab() {
        const activeTab = document.querySelector('.nav-tab.active').dataset.tab;
        
        switch(activeTab) {
            case 'ot-schedule':
                this.renderOTSchedule();
                break;
            case 'staff-workload':
                this.renderStaffWorkload();
                break;
            case 'emergency-queue':
                this.renderEmergencyQueue();
                break;
            case 'payroll':
                this.renderPayroll();
                break;
            case 'maintenance':
                this.renderMaintenance();
                break;
        }
    }

    updateDashboard() {
        document.getElementById('total-ots').textContent = this.currentData.ots.length;
        document.getElementById('active-ots').textContent = this.currentData.ots.filter(ot => ot.maintenanceStatus === 0).length;
        document.getElementById('total-surgeries').textContent = this.currentData.surgeries.length;
        document.getElementById('emergency-count').textContent = this.currentData.surgeries.filter(s => s.surgeryType === 0).length;
        document.getElementById('total-staff').textContent = this.currentData.surgeons.length + this.currentData.nurses.length;
    }

    // OT Schedule Rendering
    renderOTSchedule() {
        const container = document.getElementById('ot-schedule-grid');
        container.innerHTML = '';

        // Time slots from 8:00 to 17:00
        const timeSlots = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

        this.currentData.ots.forEach(ot => {
            const otRow = document.createElement('div');
            otRow.className = 'ot-row';

            const otLabel = document.createElement('div');
            otLabel.className = 'ot-label';
            otLabel.textContent = `OT-${ot.otID}`;
            otLabel.style.background = ot.maintenanceStatus === 1 ? 'var(--accent-orange)' : 'var(--bg-tertiary)';

            const slotsContainer = document.createElement('div');
            slotsContainer.className = 'ot-slots';

            timeSlots.forEach((time, index) => {
                const slot = document.createElement('div');
                slot.className = 'slot';

                // Check if this slot has a surgery
                const surgery = this.currentData.surgeries.find(s => 
                    s.assignedOT === ot.otID && s.startSlot === index
                );

                if (surgery) {
                    slot.classList.add('scheduled');
                    if (surgery.surgeryType === 0) {
                        slot.classList.add('emergency');
                    }
                    slot.textContent = `P${surgery.patientID}`;
                    slot.onclick = () => this.showSurgeryDetails(surgery);
                } else if (ot.maintenanceStatus === 1) {
                    slot.classList.add('maintenance');
                }

                slotsContainer.appendChild(slot);
            });

            otRow.appendChild(otLabel);
            otRow.appendChild(slotsContainer);
            container.appendChild(otRow);
        });

        this.renderConflictLog();
    }

    renderConflictLog() {
        const container = document.getElementById('conflict-log-content');
        container.innerHTML = '';

        const conflicts = this.generateMockConflicts();
        
        conflicts.forEach(conflict => {
            const item = document.createElement('div');
            item.className = 'conflict-item';
            item.innerHTML = `
                <strong>${conflict.time}</strong> - ${conflict.description}
                <br><small>Resolution: ${conflict.resolution}</small>
            `;
            container.appendChild(item);
        });
    }

    generateMockConflicts() {
        return [
            {
                time: '09:15',
                description: 'Emergency cardiac surgery requested - OT-2 available',
                resolution: 'Preempted minor surgery, rescheduled to OT-1'
            },
            {
                time: '11:30',
                description: 'OT-5 maintenance extended by 1 hour',
                resolution: 'Affected surgeries moved to OT-3 and OT-4'
            },
            {
                time: '14:45',
                description: 'Dr. Smith overtime limit reached',
                resolution: 'Remaining surgeries reassigned to Dr. Johnson'
            }
        ];
    }

    // Staff Workload Rendering
    renderStaffWorkload() {
        this.renderSurgeonWorkload();
        this.renderNurseWorkload();
        this.renderAssignmentMatrix();
    }

    renderSurgeonWorkload() {
        const container = document.getElementById('surgeon-workload');
        container.innerHTML = '';

        const filter = document.getElementById('surgeon-filter').value;
        let filteredSurgeons = this.currentData.surgeons;

        if (filter === 'under') {
            filteredSurgeons = filteredSurgeons.filter(s => s.totalWorkedHours <= s.maxHoursPerDay);
        } else if (filter === 'overtime') {
            filteredSurgeons = filteredSurgeons.filter(s => s.totalWorkedHours > s.maxHoursPerDay);
        }

        filteredSurgeons.forEach(surgeon => {
            const surgeonDiv = document.createElement('div');
            surgeonDiv.className = 'surgeon-bar';
            
            const percentage = (surgeon.totalWorkedHours / surgeon.maxHoursPerDay) * 100;
            const isOvertime = surgeon.totalWorkedHours > surgeon.maxHoursPerDay;

            surgeonDiv.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${surgeon.name}</strong>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            ${surgeon.specialization} • ${surgeon.assignedCount} surgeries
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 14px; font-weight: bold;">
                            ${surgeon.totalWorkedHours.toFixed(1)}h / ${surgeon.maxHoursPerDay}h
                        </div>
                        ${isOvertime ? '<div style="font-size: 11px; color: var(--accent-orange);">Overtime</div>' : ''}
                    </div>
                </div>
                <div class="workload-bar">
                    <div class="workload-fill" style="width: ${Math.min(percentage, 100)}%; background: ${isOvertime ? 'var(--accent-orange)' : 'var(--accent-green)'}"></div>
                </div>
            `;

            container.appendChild(surgeonDiv);
        });
    }

    renderNurseWorkload() {
        const container = document.getElementById('nurse-workload');
        container.innerHTML = '';

        this.currentData.nurses.forEach(nurse => {
            const nurseDiv = document.createElement('div');
            nurseDiv.className = 'nurse-panel';

            const shiftTime = `${nurse.shiftStartHour}:00 - ${nurse.shiftEndHour}:00`;
            const isOvertime = nurse.totalWorkedHours > nurse.maxDutyHoursPerDay;

            nurseDiv.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>${nurse.name}</strong>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            Level ${nurse.qualificationLevel} • ${nurse.specialization}
                        </div>
                        <div style="font-size: 11px; color: var(--text-secondary);">
                            Shift: ${shiftTime} • ${nurse.assignedCount} surgeries
                        </div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 14px; font-weight: bold;">
                            ${nurse.totalWorkedHours.toFixed(1)}h / ${nurse.maxDutyHoursPerDay}h
                        </div>
                        ${isOvertime ? '<div style="font-size: 11px; color: var(--accent-orange);">Overtime</div>' : ''}
                    </div>
                </div>
                <div class="workload-bar">
                    <div class="workload-fill" style="width: ${(nurse.totalWorkedHours / nurse.maxDutyHoursPerDay) * 100}%; background: ${isOvertime ? 'var(--accent-orange)' : 'var(--accent-blue)'}"></div>
                </div>
            `;

            container.appendChild(nurseDiv);
        });
    }

    renderAssignmentMatrix() {
        const container = document.getElementById('assignment-matrix');
        container.innerHTML = '';

        const table = document.createElement('table');
        table.className = 'matrix-table';

        // Create header
        const header = document.createElement('tr');
        header.innerHTML = '<th>Time</th>';
        
        const timeSlots = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
        timeSlots.forEach(time => {
            const th = document.createElement('th');
            th.textContent = time;
            header.appendChild(th);
        });
        table.appendChild(header);

        // Create rows for each nurse
        this.currentData.nurses.slice(0, 5).forEach(nurse => {
            const row = document.createElement('tr');
            row.innerHTML = `<td style="font-weight: 600;">${nurse.name.split(' ')[1]}</td>`;

            timeSlots.forEach((time, index) => {
                const td = document.createElement('td');
                
                // Check if nurse is assigned at this time
                const isAssigned = this.currentData.surgeries.some(surgery => 
                    surgery.assignedNurses.includes(nurse.nurseID) && 
                    surgery.startSlot === index
                );

                if (isAssigned) {
                    td.classList.add('assigned');
                    td.textContent = '✓';
                }

                row.appendChild(td);
            });

            table.appendChild(row);
        });

        container.appendChild(table);
    }

    // Emergency Queue Rendering
    renderEmergencyQueue() {
        this.renderEmergencyCards();
        this.renderReassignmentTable();
    }

    renderEmergencyCards() {
        const container = document.getElementById('emergency-cards');
        container.innerHTML = '';

        const emergencies = this.currentData.surgeries.filter(s => s.surgeryType === 0);

        emergencies.forEach(emergency => {
            const card = document.createElement('div');
            card.className = 'emergency-card';

            const timeline = this.generateEmergencyTimeline(emergency);
            const priorityColor = this.getPriorityColor(emergency.priorityLevel);

            card.innerHTML = `
                <h4>Emergency Case #${emergency.patientID}</h4>
                <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px;">
                    ${emergency.estimatedDuration} min • ${emergency.requiredNurses} nurses • ${this.getEquipmentName(emergency.equipmentType)}
                </div>
                <div class="priority-bar" style="background: ${priorityColor};"></div>
                <div class="timeline">
                    ${timeline}
                </div>
                ${emergency.assignedOT !== -1 ? `
                    <div style="margin-top: 10px;">
                        <strong>Assigned to:</strong> OT-${emergency.assignedOT} at ${this.getTimeFromSlot(emergency.startSlot)}
                    </div>
                ` : '<div style="color: var(--accent-orange); margin-top: 10px;">Awaiting assignment</div>'}
                ${this.generatePreemptedTag(emergency)}
            `;

            container.appendChild(card);
        });

        if (emergencies.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: var(--text-secondary); padding: 40px;">No emergency cases in queue</div>';
        }
    }

    generateEmergencyTimeline(emergency) {
        const stages = [
            { name: 'Arrived', status: 'completed' },
            { name: 'OT Cleared', status: emergency.assignedOT !== -1 ? 'completed' : 'pending' },
            { name: 'Ready', status: emergency.assignedOT !== -1 ? 'completed' : 'pending' },
            { name: 'Started', status: emergency.isScheduled ? 'completed' : 'pending' },
            { name: 'Completed', status: 'pending' }
        ];

        return stages.map(stage => `
            <div style="display: flex; align-items: center;">
                <div class="timeline-dot ${stage.status}"></div>
                <span style="font-size: 11px; margin-left: 5px;">${stage.name}</span>
            </div>
        `).join('<div style="width: 20px;"></div>');
    }

    generatePreemptedTag(emergency) {
        // Mock preempted surgeries for demonstration
        const preempted = emergency.patientID === 105 ? ['Surgery #2', 'Surgery #4'] : [];
        
        if (preempted.length > 0) {
            return `
                <div class="preempted-tag">
                    Preempted: ${preempted.join(', ')}
                </div>
            `;
        }
        return '';
    }

    getPriorityColor(priority) {
        switch(priority) {
            case 1: return 'var(--accent-red)';
            case 2: return 'var(--accent-orange)';
            case 3: return 'var(--accent-purple)';
            default: return 'var(--accent-blue)';
        }
    }

    getEquipmentName(type) {
        const types = ['General', 'Cardiac', 'Neuro', 'Ortho'];
        return types[type] || 'Unknown';
    }

    getTimeFromSlot(slot) {
        const hour = 8 + slot;
        return `${hour}:00`;
    }

    renderReassignmentTable() {
        const container = document.getElementById('reassignment-table');
        container.innerHTML = '';

        const table = document.createElement('table');
        table.className = 'summary-table';

        table.innerHTML = `
            <thead>
                <tr>
                    <th>Trigger</th>
                    <th>Constraint Check</th>
                    <th>Result</th>
                    <th>Action Taken</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Emergency Cardiac</td>
                    <td>OT Availability</td>
                    <td>OT-2 Free</td>
                    <td>Assigned to OT-2</td>
                </tr>
                <tr>
                    <td>OT-5 Maintenance</td>
                    <td>Equipment Health</td>
                    <td>Health: 45%</td>
                    <td>Maintenance Scheduled</td>
                </tr>
                <tr>
                    <td>Dr. Smith Overtime</td>
                    <td>Work Hours</td>
                    <td>8.5h / 8h</td>
                    <td>Reassigned to Dr. Johnson</td>
                </tr>
                <tr>
                    <td>Nurse Shortage</td>
                    <td>Staff Availability</td>
                    <td>2 nurses available</td>
                    <td>Called backup staff</td>
                </tr>
            </tbody>
        `;

        container.appendChild(table);
    }

    // Payroll Rendering
    renderPayroll() {
        this.populateStaffDropdown();
        this.renderSalarySummary();
    }

    populateStaffDropdown() {
        const dropdown = document.getElementById('staff-select');
        dropdown.innerHTML = '<option value="">Select Staff Member</option>';

        // Add surgeons
        const surgeonGroup = document.createElement('optgroup');
        surgeonGroup.label = 'Surgeons';
        this.currentData.surgeons.forEach(surgeon => {
            const option = document.createElement('option');
            option.value = `surgeon-${surgeon.surgeonID}`;
            option.textContent = `${surgeon.name} (Surgeon)`;
            surgeonGroup.appendChild(option);
        });
        dropdown.appendChild(surgeonGroup);

        // Add nurses
        const nurseGroup = document.createElement('optgroup');
        nurseGroup.label = 'Nurses';
        this.currentData.nurses.forEach(nurse => {
            const option = document.createElement('option');
            option.value = `nurse-${nurse.nurseID}`;
            option.textContent = `${nurse.name} (Nurse)`;
            nurseGroup.appendChild(option);
        });
        dropdown.appendChild(nurseGroup);
    }

    renderSalarySummary() {
        const container = document.getElementById('salary-summary');
        container.innerHTML = '';

        const table = document.createElement('table');
        table.className = 'summary-table';

        table.innerHTML = `
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Base Pay</th>
                    <th>Overtime</th>
                    <th>Bonus</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                ${this.generateSalaryRows()}
            </tbody>
            <tfoot>
                <tr style="font-weight: bold; border-top: 2px solid var(--accent-blue);">
                    <td colspan="5">Total Daily Cost</td>
                    <td>₹${this.calculateTotalCost().toLocaleString()}</td>
                </tr>
            </tfoot>
        `;

        container.appendChild(table);
    }

    generateSalaryRows() {
        const rows = [];

        // Add surgeons
        this.currentData.surgeons.forEach(surgeon => {
            const basePay = surgeon.totalWorkedHours * surgeon.salaryPerHour;
            const overtimePay = surgeon.overtimeHours * surgeon.salaryPerHour * 1.5;
            const emergencyBonus = surgeon.emergencyCount * 500;
            const total = basePay + overtimePay + emergencyBonus;

            rows.push(`
                <tr>
                    <td>${surgeon.name}</td>
                    <td>Surgeon</td>
                    <td>₹${basePay.toFixed(2)}</td>
                    <td>₹${overtimePay.toFixed(2)}</td>
                    <td>₹${emergencyBonus.toFixed(2)}</td>
                    <td>₹${total.toFixed(2)}</td>
                </tr>
            `);
        });

        // Add nurses
        this.currentData.nurses.forEach(nurse => {
            const basePay = nurse.totalWorkedHours * nurse.salaryPerHour;
            const overtimePay = nurse.overtimeHours * nurse.salaryPerHour * 1.5;
            const emergencyBonus = nurse.emergencyCount * 250;
            const total = basePay + overtimePay + emergencyBonus;

            rows.push(`
                <tr>
                    <td>${nurse.name}</td>
                    <td>Nurse</td>
                    <td>₹${basePay.toFixed(2)}</td>
                    <td>₹${overtimePay.toFixed(2)}</td>
                    <td>₹${emergencyBonus.toFixed(2)}</td>
                    <td>₹${total.toFixed(2)}</td>
                </tr>
            `);
        });

        return rows.join('');
    }

    calculateTotalCost() {
        let total = 0;

        this.currentData.surgeons.forEach(surgeon => {
            const basePay = surgeon.totalWorkedHours * surgeon.salaryPerHour;
            const overtimePay = surgeon.overtimeHours * surgeon.salaryPerHour * 1.5;
            const emergencyBonus = surgeon.emergencyCount * 500;
            total += basePay + overtimePay + emergencyBonus;
        });

        this.currentData.nurses.forEach(nurse => {
            const basePay = nurse.totalWorkedHours * nurse.salaryPerHour;
            const overtimePay = nurse.overtimeHours * nurse.salaryPerHour * 1.5;
            const emergencyBonus = nurse.emergencyCount * 250;
            total += basePay + overtimePay + emergencyBonus;
        });

        return total;
    }

    // Maintenance Rendering
    renderMaintenance() {
        this.renderHealthBars();
        this.renderEquipmentChecklist();
    }

    renderHealthBars() {
        const container = document.getElementById('health-bars');
        container.innerHTML = '';

        this.currentData.ots.forEach(ot => {
            const healthBar = document.createElement('div');
            healthBar.className = 'health-bar';

            const daysSinceMaintenance = Math.floor(Math.random() * 10) + 1;
            const healthStatus = this.getHealthStatus(daysSinceMaintenance, ot.equipmentHealth);

            healthBar.innerHTML = `
                <div class="health-label">
                    <span>OT-${ot.otID} (${this.getEquipmentName(ot.equipmentType)})</span>
                    <span>${daysSinceMaintenance} days since last maintenance</span>
                </div>
                <div class="health-progress">
                    <div class="health-fill ${healthStatus.class}" style="width: ${ot.equipmentHealth}%"></div>
                </div>
                <div style="font-size: 11px; color: ${healthStatus.color}; margin-top: 5px;">
                    ${healthStatus.message}
                </div>
            `;

            container.appendChild(healthBar);
        });
    }

    getHealthStatus(daysSince, equipmentHealth) {
        if (daysSince > 7 || equipmentHealth < 50) {
            return {
                class: 'critical',
                color: 'var(--accent-red)',
                message: 'Critical - Maintenance required immediately'
            };
        } else if (daysSince > 5 || equipmentHealth < 70) {
            return {
                class: 'warning',
                color: 'var(--accent-orange)',
                message: 'Warning - Schedule maintenance soon'
            };
        } else {
            return {
                class: 'good',
                color: 'var(--accent-green)',
                message: 'Good - Equipment functioning properly'
            };
        }
    }

    renderEquipmentChecklist() {
        const container = document.getElementById('equipment-checklist');
        container.innerHTML = '';

        const checklistItems = [
            'Anesthesia Machine Calibration',
            'Surgical Light Functionality',
            'Electrosurgical Unit Testing',
            'Patient Monitor Verification',
            'Suction System Check',
            'Sterilization Cycle Validation',
            'Emergency Power Supply Test',
            'Gas Line Pressure Check',
            'Table Movement Functions',
            'Waste Disposal System'
        ];

        checklistItems.forEach((item, index) => {
            const isChecked = index < 7; // Mock some checked items
            const itemDiv = document.createElement('div');
            itemDiv.className = 'checklist-item';

            itemDiv.innerHTML = `
                <div class="checklist-checkbox ${isChecked ? 'checked' : ''}" onclick="this.classList.toggle('checked')"></div>
                <span>${item}</span>
            `;

            container.appendChild(itemDiv);
        });
    }

    // Utility Functions
    showSurgeryDetails(surgery) {
        const modal = document.getElementById('surgery-modal');
        const details = document.getElementById('surgery-details');

        details.innerHTML = `
            <div class="detail-item">
                <div class="detail-label">Patient ID</div>
                <div class="detail-value">#${surgery.patientID}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Surgery Type</div>
                <div class="detail-value">${this.getSurgeryTypeName(surgery.surgeryType)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Assigned Surgeon</div>
                <div class="detail-value">${this.getSurgeonName(surgery.assignedSurgeonID)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Assigned OT</div>
                <div class="detail-value">OT-${surgery.assignedOT}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Start Time</div>
                <div class="detail-value">${this.getTimeFromSlot(surgery.startSlot)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Duration</div>
                <div class="detail-value">${surgery.estimatedDuration} minutes</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Required Nurses</div>
                <div class="detail-value">${surgery.requiredNurses}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Equipment Type</div>
                <div class="detail-value">${this.getEquipmentName(surgery.equipmentType)}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Status</div>
                <div class="detail-value">${surgery.isScheduled ? 'Scheduled' : 'Pending'}</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">Priority Level</div>
                <div class="detail-value">${surgery.priorityLevel}</div>
            </div>
        `;

        modal.classList.add('active');
    }

    getSurgeryTypeName(type) {
        const types = ['Emergency', 'Major', 'Minor'];
        return types[type] || 'Unknown';
    }

    getSurgeonName(surgeonID) {
        const surgeon = this.currentData.surgeons.find(s => s.surgeonID === surgeonID);
        return surgeon ? surgeon.name : 'Unassigned';
    }

    showNotification(message, type = 'info') {
        // Simple notification implementation
        console.log(`${type}: ${message}`);
    }
}

// Global functions for button handlers
function generatePayslip() {
    const select = document.getElementById('staff-select');
    const value = select.value;

    if (!value) {
        alert('Please select a staff member');
        return;
    }

    const [type, id] = value.split('-');
    const frontend = window.hospitalFrontend;
    
    let staff;
    if (type === 'surgeon') {
        staff = frontend.currentData.surgeons.find(s => s.surgeonID == id);
    } else {
        staff = frontend.currentData.nurses.find(n => n.nurseID == id);
    }

    if (staff) {
        frontend.renderIndividualPayslip(staff, type);
    }
}

function reportBreakdown() {
    alert('Breakdown reported! Simulating impact on schedule...\n\nThis would trigger emergency rescheduling algorithms and notify all affected staff members.');
}

function closeModal() {
    document.getElementById('surgery-modal').classList.remove('active');
}

function filterSurgeons(filter) {
    window.hospitalFrontend.renderSurgeonWorkload();
}

// Initialize the frontend when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.hospitalFrontend = new HospitalOTFrontend();
});

// Extend the frontend class with payslip rendering
HospitalOTFrontend.prototype.renderIndividualPayslip = function(staff, type) {
    const container = document.getElementById('payslip-content');
    
    const basePay = staff.totalWorkedHours * staff.salaryPerHour;
    const overtimePay = staff.overtimeHours * staff.salaryPerHour * 1.5;
    const emergencyBonus = staff.emergencyCount * (type === 'surgeon' ? 500 : 250);
    const nightShiftBonus = staff.nightShiftHours * staff.salaryPerHour * 0.25;
    const total = basePay + overtimePay + emergencyBonus + nightShiftBonus;

    container.innerHTML = `
        <div class="payslip">
            <h4>${staff.name} - ${type === 'surgeon' ? 'Surgeon' : 'Nurse'}</h4>
            <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 15px;">
                Generated on ${new Date().toLocaleDateString()}
            </div>
            <div class="formula-breakdown">
                <div class="formula-item">
                    <span>Base Hours (${staff.totalWorkedHours - staff.overtimeHours}h × ₹${staff.salaryPerHour})</span>
                    <span>₹${basePay.toFixed(2)}</span>
                </div>
                <div class="formula-item">
                    <span>Overtime (${staff.overtimeHours}h × ₹${staff.salaryPerHour} × 1.5)</span>
                    <span>₹${overtimePay.toFixed(2)}</span>
                </div>
                <div class="formula-item">
                    <span>Emergency Bonus (${staff.emergencyCount} cases × ₹${type === 'surgeon' ? 500 : 250})</span>
                    <span>₹${emergencyBonus.toFixed(2)}</span>
                </div>
                <div class="formula-item">
                    <span>Night Shift Bonus (${staff.nightShiftHours}h × ₹${staff.salaryPerHour} × 0.25)</span>
                    <span>₹${nightShiftBonus.toFixed(2)}</span>
                </div>
                <div class="formula-item" style="border-top: 1px solid var(--border-color); padding-top: 10px; margin-top: 10px; font-weight: bold;">
                    <span>Total Salary</span>
                    <span>₹${total.toFixed(2)}</span>
                </div>
            </div>
        </div>
    `;
};
