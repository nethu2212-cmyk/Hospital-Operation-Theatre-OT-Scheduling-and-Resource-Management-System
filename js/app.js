// Hospital OT Scheduling System - App Controller
let hospital, scheduler, demoLoader;
let conflictLog = [];
let emergencyLog = [];
let currentDate = '';

function init() {
    hospital = new HospitalSystem();
    scheduler = new SchedulingEngine(hospital);
    demoLoader = new DemoDataLoader(hospital);
    
    // Setup date
    const d = new Date();
    currentDate = d.toISOString().split('T')[0];
    const dp = document.getElementById('schedule-date');
    if (dp) dp.value = currentDate;
    
    buildTimeHeader();
    setupTabs();
    loadAndRun();
}

function handleDateChange() {
    currentDate = document.getElementById('schedule-date').value;
    loadAndRun();
}

function loadAndRun() {
    const saved = localStorage.getItem('hospitalData_' + currentDate);
    if (saved) {
        // Hydrate from localStorage
        const data = JSON.parse(saved);
        hospital.ots = data.ots.map(o => { const ot = new OT(o); ot.timeSlots = o.timeSlots; return ot; });
        hospital.surgeons = data.surgeons.map(s => { const sg = new Surgeon(s); sg.assignedSurgeries = s.assignedSurgeries; sg.totalWorkedHours = s.totalWorkedHours; sg.overtimeHours = s.overtimeHours; return sg; });
        hospital.nurses = data.nurses.map(n => { const nr = new Nurse(n); nr.busySlots = n.busySlots; nr.assignedSurgeries = n.assignedSurgeries; nr.totalWorkedHours = n.totalWorkedHours; nr.overtimeHours = n.overtimeHours; return nr; });
        hospital.surgeries = data.surgeries.map(s => { const sg = new Surgery(s); sg.assignedNurses = s.assignedNurses; return sg; });
        hospital.nextSurgeryID = data.nextSurgeryID;
    } else {
        // Initialize blank day with just staff
        demoLoader.loadDemoData();
        saveState();
    }
    
    const result = scheduler.generateSchedule();
    conflictLog = result.log || [];
    saveState();
    refreshAll();
}

function saveState() {
    if (!currentDate) return;
    const data = {
        ots: hospital.ots,
        surgeons: hospital.surgeons,
        nurses: hospital.nurses,
        surgeries: hospital.surgeries,
        nextSurgeryID: hospital.nextSurgeryID
    };
    localStorage.setItem('hospitalData_' + currentDate, JSON.stringify(data));
}

function buildTimeHeader() {
    const h = document.getElementById('gantt-time-header');
    if (!h) return;
    h.innerHTML = '';
    for(let i=8; i<=19; i++) {
        const s = document.createElement('span');
        s.textContent = i + ':00';
        h.appendChild(s);
    }
    // Update date text
    const d = new Date(currentDate);
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const txt = document.getElementById('header-date-text');
    if (txt) txt.textContent = days[d.getDay()] + ', ' + String(d.getDate()).padStart(2,'0') + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + ' | Day Schedule';
}

function setupTabs() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });
}

function refreshAll() {
    updateDashboard();
    renderOTSchedule();
    renderStaffWorkload();
    renderSurgeriesQueue();
    renderPayroll();
    renderMaintenance();
}

// ── Dashboard ──
function updateDashboard() {
    const stats = hospital.getStatistics();
    const emCount = hospital.surgeries.filter(s => s.surgeryType === SurgeryType.EMERGENCY).length;
    const majCount = hospital.surgeries.filter(s => s.surgeryType === SurgeryType.MAJOR).length;
    const minCount = hospital.surgeries.filter(s => s.surgeryType === SurgeryType.MINOR).length;
    const otInMaint = hospital.ots.filter(o => o.maintenanceStatus === MaintenanceStatus.MAINTENANCE).length;
    const overtimeSurgeons = hospital.surgeons.filter(s => s.overtimeHours > 0).length;
    const totalSlots = hospital.ots.reduce((a, o) => a + CONSTANTS.MAX_TIME_SLOTS, 0);
    const usedSlots = hospital.ots.reduce((a, o) => a + o.timeSlots.filter(s => s > 0).length, 0);
    const util = totalSlots > 0 ? Math.round(usedSlots / totalSlots * 100) : 0;

    document.getElementById('stat-ots').innerHTML = `<span class="val">${stats.activeOTs}/${stats.totalOTs}</span><span class="sub">${otInMaint} under maintenance</span>`;
    document.getElementById('stat-surgeries').innerHTML = `<span class="val">${stats.totalSurgeries}</span><span class="sub">${emCount} emergency · ${majCount} major · ${minCount} minor</span>`;
    document.getElementById('stat-surgeons').innerHTML = `<span class="val">${stats.totalSurgeons}</span><span class="sub">${overtimeSurgeons} in overtime</span>`;
    document.getElementById('stat-util').innerHTML = `<span class="val">${util}%</span><span class="sub">target 80%</span>`;
    const emCountTotal = emCount + hospital.surgeries.filter(s => s.surgeryType === SurgeryType.HIGH_EMERGENCY).length;
    
    const alertEl = document.getElementById('alert-text');
    if (alertEl) {
        if (emCountTotal > 0) {
            alertEl.parentElement.style.display = 'flex';
            alertEl.innerHTML = `<strong>CRITICAL:</strong> ${emCountTotal} emergency surgeries detected and prioritized in the schedule!`;
            alertEl.parentElement.style.borderColor = 'rgba(248,81,73,0.5)';
        } else {
            alertEl.parentElement.style.display = 'none';
        }
    }
}

// ── OT Schedule (Gantt) ──
function renderOTSchedule() {
    const grid = document.getElementById('ot-gantt');
    grid.innerHTML = '';
    hospital.ots.forEach(ot => {
        const row = document.createElement('div');
        row.className = 'gantt-row';
        const label = document.createElement('div');
        label.className = 'gantt-label';
        label.textContent = `OT-${ot.otID} ${Utils.equipName(ot.equipmentType)}`;
        row.appendChild(label);
        const track = document.createElement('div');
        track.className = 'gantt-track';
        // Build surgery blocks
        let i = 0;
        while (i < CONSTANTS.MAX_TIME_SLOTS) {
            const val = ot.timeSlots[i];
            if (val === -1) { i++; continue; }
            if (val === -2) {
                // Find maintenance span
                let end = i;
                while (end < CONSTANTS.MAX_TIME_SLOTS && ot.timeSlots[end] === -2) end++;
                const block = createBlock(i, end - i, null, 'maint');
                track.appendChild(block);
                i = end; continue;
            }
            if (val > 0) {
                const surgery = hospital.getSurgery(val);
                let end = i;
                while (end < CONSTANTS.MAX_TIME_SLOTS && ot.timeSlots[end] === val) end++;
                const block = createBlock(i, end - i, surgery, '');
                track.appendChild(block);
                i = end; continue;
            }
            i++;
        }
        row.appendChild(track);
        grid.appendChild(row);
    });
    // Conflict log
    const logEl = document.getElementById('conflict-log-list');
    logEl.innerHTML = '';
    conflictLog.forEach(entry => {
        const li = document.createElement('div');
        li.className = 'log-entry';
        li.innerHTML = `<span class="log-time">${entry.timestamp}</span> ${entry.message}`;
        logEl.appendChild(li);
    });
}

function createBlock(startSlot, spanSlots, surgery, type) {
    const block = document.createElement('div');
    block.className = 'gantt-block';
    const leftPct = (startSlot / CONSTANTS.MAX_TIME_SLOTS) * 100;
    const widthPct = (spanSlots / CONSTANTS.MAX_TIME_SLOTS) * 100;
    block.style.left = leftPct + '%';
    block.style.width = widthPct + '%';
    if (type === 'maint') {
        block.classList.add('maint-block');
        block.innerHTML = '<span>Maintenance</span>';
        return block;
    }
    if (!surgery) return block;
    const colors = { 0: 'var(--red)', 1: 'var(--red)', 2: 'var(--blue)', 3: 'var(--green)' };
    if (surgery.isCompleted) block.style.opacity = '0.5';
    block.style.background = colors[surgery.surgeryType] || 'var(--blue)';
    let prefix = 'MN';
    if (surgery.surgeryType === SurgeryType.HIGH_EMERGENCY) prefix = 'HEMG';
    else if (surgery.surgeryType === SurgeryType.EMERGENCY) prefix = 'EMG';
    else if (surgery.surgeryType === SurgeryType.MAJOR) prefix = 'MJ';
    
    const sid = prefix;
    const surgeon = hospital.getSurgeon(surgery.assignedSurgeonID);
    block.innerHTML = `<span>${sid}-${String(surgery.surgeryID).padStart(3,'0')}</span>`;
    block.title = `Surgery #${surgery.surgeryID}\nPatient: ${surgery.patientID}\nSurgeon: ${surgeon ? surgeon.name : 'N/A'}\nDuration: ${surgery.estimatedDuration}min\nNurses: ${surgery.nurseCount}`;
    block.onclick = () => showSurgeryDetail(surgery);
    return block;
}

function showSurgeryDetail(s) {
    const surgeon = hospital.getSurgeon(s.assignedSurgeonID);
    const nurseNames = s.assignedNurses.map(id => { const n = hospital.getNurse(id); return n ? n.name : 'N/A'; }).join(', ');
    const modal = document.getElementById('detail-modal');
    document.getElementById('detail-body').innerHTML = `
        <div class="dg"><div class="di"><div class="dl">Surgery ID</div><div class="dv">${s.surgeryID}</div></div>
        <div class="di"><div class="dl">Type</div><div class="dv type-${s.surgeryType}">${Utils.surgeryTypeName(s.surgeryType)}</div></div>
        <div class="di"><div class="dl">Patient ID</div><div class="dv">${s.patientID}</div></div>
        <div class="di"><div class="dl">Surgeon</div><div class="dv">${surgeon ? surgeon.name : 'N/A'}</div></div>
        <div class="di"><div class="dl">Time</div><div class="dv">${s.startSlot >= 0 ? Utils.slotToTime(s.startSlot) + ' - ' + Utils.slotToTime(s.startSlot + Utils.slotsNeeded(s.estimatedDuration)) : 'N/A'}</div></div>
        <div class="di"><div class="dl">Duration</div><div class="dv">${s.estimatedDuration} min</div></div>
        <div class="di"><div class="dl">Equipment</div><div class="dv">${Utils.equipName(s.equipmentType)}</div></div>
        <div class="di"><div class="dl">Nurses</div><div class="dv">${nurseNames || 'None'}</div></div>
        <div class="di"><div class="dl">OT</div><div class="dv">OT-${s.assignedOT}</div></div>
        <div class="di"><div class="dl">Status</div><div class="dv">${s.isCompleted ? '✅ Completed' : (s.isScheduled ? '✅ Scheduled' : '❌ Unscheduled')}</div></div></div>
        ${!s.isCompleted ? `<button class="btn btn-primary" onclick="markSurgeryCompleted(${s.surgeryID})" style="margin-top: 14px; width: 100%;">Mark as Completed</button>` : ''}
        `;
    modal.classList.add('active');
}

function markSurgeryCompleted(id) {
    const s = hospital.getSurgery(id);
    if (s) {
        s.isCompleted = true;
        saveState();
        refreshAll();
        closeModal();
    }
}

function closeModal() { document.getElementById('detail-modal').classList.remove('active'); }

// ── Staff Workload ──
function renderStaffWorkload() {
    const surgeonDiv = document.getElementById('surgeon-bars');
    surgeonDiv.innerHTML = '';
    const filter = document.getElementById('surgeon-filter')?.value || 'all';
    hospital.surgeons.forEach(sg => {
        if (filter === 'overtime' && sg.overtimeHours <= 0) return;
        if (filter === 'under' && sg.overtimeHours > 0) return;
        const pct = Math.min(100, (sg.totalWorkedHours / (sg.maxHoursPerDay + 2)) * 100);
        const isOT = sg.overtimeHours > 0;
        surgeonDiv.innerHTML += `<div class="staff-bar"><div class="sb-header"><span>${sg.name}</span><span>${sg.totalWorkedHours.toFixed(1)}h / ${sg.maxHoursPerDay}h ${isOT ? '<span class="ot-badge">OT +' + sg.overtimeHours.toFixed(1) + 'h</span>' : ''}</span></div><div class="bar-bg"><div class="bar-fill ${isOT ? 'overtime' : ''}" style="width:${pct}%"></div></div><div class="sb-sub">${sg.specialization} · ${sg.assignedSurgeries.length} surgeries</div></div>`;
    });
    // Nurse panel
    const nurseDiv = document.getElementById('nurse-panels');
    nurseDiv.innerHTML = '';
    hospital.nurses.forEach(n => {
        const pct = Math.min(100, (n.totalWorkedHours / (n.maxDutyHoursPerDay + 2)) * 100);
        nurseDiv.innerHTML += `<div class="nurse-card"><div class="nc-header"><span>${n.name}</span><span class="shift-badge">${n.shiftTiming}</span></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div><div class="sb-sub">Qual: L${n.qualificationLevel} · ${n.specialization} · ${n.totalWorkedHours.toFixed(1)}h / ${n.maxDutyHoursPerDay}h</div></div>`;
    });
    // Assignment matrix
    renderAssignmentMatrix();
}

function renderAssignmentMatrix() {
    const container = document.getElementById('nurse-matrix');
    if (!container) return;
    const scheduled = hospital.surgeries.filter(s => s.isScheduled);
    if (scheduled.length === 0 || hospital.nurses.length === 0) { container.innerHTML = '<p>No data</p>'; return; }
    let html = '<table class="matrix-tbl"><thead><tr><th>Nurse \\ Time</th>';
    for (let s = 0; s < CONSTANTS.MAX_TIME_SLOTS; s++) html += `<th>${Utils.slotToTime(s)}</th>`;
    html += '</tr></thead><tbody>';
    hospital.nurses.forEach(n => {
        html += `<tr><td>${n.name.split(' ').pop()}</td>`;
        for (let s = 0; s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            html += n.busySlots[s] ? '<td class="busy">●</td>' : '<td>-</td>';
        }
        html += '</tr>';
    });
    html += '</tbody></table>';
    container.innerHTML = html;
}

// ── Surgeries Queue ──
function renderSurgeriesQueue() {
    const container = document.getElementById('emergency-cards-list');
    if (!container) return;
    container.innerHTML = '';
    const pending = hospital.surgeries.filter(s => !s.isCompleted).sort((a, b) => a.priorityLevel - b.priorityLevel);
    if (pending.length === 0) { container.innerHTML = '<div class="empty-state">No pending surgeries. Use the form below to add one.</div>'; return; }
    pending.forEach(e => {
        const surgeon = hospital.getSurgeon(e.assignedSurgeonID);
        let prefix = 'MN';
        let isEmg = false;
        if (e.surgeryType === SurgeryType.HIGH_EMERGENCY) { prefix = 'HEMG'; isEmg = true; }
        else if (e.surgeryType === SurgeryType.EMERGENCY) { prefix = 'EMG'; isEmg = true; }
        else if (e.surgeryType === SurgeryType.MAJOR) prefix = 'MJ';
        
        container.innerHTML += `<div class="emg-card" style="${isEmg ? 'border-left: 4px solid var(--red)' : 'border-left: 4px solid var(--blue)'}">
            <div class="emg-header">
                <span class="emg-id">${prefix}-${String(e.surgeryID).padStart(3,'0')}</span>
                <span class="priority-pill" style="${isEmg ? '' : 'background: rgba(41,128,185,0.15); color: var(--blue)'}">Priority ${e.priorityLevel}</span>
            </div>
            <div class="emg-body">
                <div class="emg-row"><span>Type:</span><span>${Utils.surgeryTypeName(e.surgeryType)}</span></div>
                <div class="emg-row"><span>Patient:</span><span>${e.patientID}</span></div>
                <div class="emg-row"><span>Surgeon:</span><span>${surgeon ? surgeon.name : 'N/A'}</span></div>
                <div class="emg-row"><span>Duration:</span><span>${e.estimatedDuration} min</span></div>
                <div class="emg-row"><span>Status:</span><span>${e.isScheduled ? 'Scheduled → OT-' + e.assignedOT + ' @ ' + Utils.slotToTime(e.startSlot) : 'Pending (Unscheduled)'}</span></div>
            </div>
        </div>`;
    });
}

function insertSurgery() { // Kept name for the HTML onClick binding, but behaves as insertSurgery
    const pid = parseInt(document.getElementById('emg-patient').value) || 999;
    const sid = parseInt(document.getElementById('emg-surgeon').value) || 1;
    const dur = parseInt(document.getElementById('emg-duration').value) || 45;
    const eqpVal = parseInt(document.getElementById('emg-equip').value);
    const eqp = isNaN(eqpVal) ? 0 : eqpVal;
    const nurses = parseInt(document.getElementById('emg-nurses').value) || 1;
    const typeVal = parseInt(document.getElementById('emg-type').value);
    const type = isNaN(typeVal) ? 3 : typeVal;
    
    const surgery = new Surgery({
        patientID: pid,
        surgeryType: type,
        assignedSurgeonID: sid,
        requiredNurses: nurses,
        estimatedDuration: dur,
        recoveryTime: 30,
        equipmentType: eqp,
        surgeryID: hospital.nextSurgeryID++
    });
    
    hospital.surgeries.push(surgery);
    
    // The engine handles priorities natively, so we just clear schedules and regenerate
    const result = scheduler.generateSchedule();
    conflictLog = result.log || [];
    
    saveState();
    refreshAll();
}

// ── Payroll ──
function renderPayroll() {
    const surgeonTable = document.getElementById('surgeon-salary');
    const nurseTable = document.getElementById('nurse-salary');
    const totalEl = document.getElementById('total-cost');
    if (!surgeonTable) return;
    let totalCost = 0;
    // Surgeon salary
    let shtml = '<table class="pay-tbl"><thead><tr><th>Name</th><th>Base Hrs</th><th>Rate</th><th>OT Hrs</th><th>OT Rate</th><th>Emg Bonus</th><th>Total</th></tr></thead><tbody>';
    hospital.surgeons.forEach(sg => {
        const base = Math.max(0, sg.totalWorkedHours - sg.overtimeHours);
        const otRate = sg.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER;
        let emgBonus = 0;
        sg.assignedSurgeries.forEach(sid => { const s = hospital.getSurgery(sid); if (s && s.surgeryType === SurgeryType.EMERGENCY) emgBonus += CONSTANTS.EMERGENCY_BONUS; });
        const total = (base * sg.salaryPerHour) + (sg.overtimeHours * otRate) + emgBonus;
        totalCost += total;
        shtml += `<tr><td>${sg.name}</td><td>${base.toFixed(1)}</td><td>₹${sg.salaryPerHour}</td><td>${sg.overtimeHours.toFixed(1)}</td><td>₹${otRate.toFixed(0)}</td><td>₹${emgBonus}</td><td><strong>₹${total.toFixed(0)}</strong></td></tr>`;
    });
    shtml += '</tbody></table>';
    surgeonTable.innerHTML = shtml;
    // Nurse salary
    let nhtml = '<table class="pay-tbl"><thead><tr><th>Name</th><th>Base Hrs</th><th>Rate</th><th>OT Hrs</th><th>OT Rate</th><th>Emg Bonus</th><th>Total</th></tr></thead><tbody>';
    hospital.nurses.forEach(n => {
        const base = Math.max(0, n.totalWorkedHours - n.overtimeHours);
        const otRate = n.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER;
        let emgBonus = 0;
        n.assignedSurgeries.forEach(sid => { const s = hospital.getSurgery(sid); if (s && s.surgeryType === SurgeryType.EMERGENCY) emgBonus += CONSTANTS.EMERGENCY_BONUS_NURSE; });
        const total = (base * n.salaryPerHour) + (n.overtimeHours * otRate) + emgBonus;
        totalCost += total;
        nhtml += `<tr><td>${n.name}</td><td>${base.toFixed(1)}</td><td>₹${n.salaryPerHour}</td><td>${n.overtimeHours.toFixed(1)}</td><td>₹${otRate.toFixed(0)}</td><td>₹${emgBonus}</td><td><strong>₹${total.toFixed(0)}</strong></td></tr>`;
    });
    nhtml += '</tbody></table>';
    nurseTable.innerHTML = nhtml;
    totalEl.textContent = `₹${totalCost.toFixed(0)}`;
    // Payslip dropdown
    const sel = document.getElementById('payslip-select');
    if (sel && sel.options.length <= 1) {
        hospital.surgeons.forEach(sg => sel.innerHTML += `<option value="surgeon-${sg.surgeonID}">Dr. ${sg.name}</option>`);
        hospital.nurses.forEach(n => sel.innerHTML += `<option value="nurse-${n.nurseID}">${n.name}</option>`);
    }
}

function generatePayslip() {
    const sel = document.getElementById('payslip-select');
    const container = document.getElementById('payslip-body');
    if (!sel || !sel.value) return;
    const [type, id] = sel.value.split('-');
    const staffId = parseInt(id);
    let html = '';
    if (type === 'surgeon') {
        const sg = hospital.getSurgeon(staffId);
        if (!sg) return;
        const base = Math.max(0, sg.totalWorkedHours - sg.overtimeHours);
        const otRate = sg.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER;
        let emgBonus = 0;
        sg.assignedSurgeries.forEach(sid => { const s = hospital.getSurgery(sid); if (s && s.surgeryType === SurgeryType.EMERGENCY) emgBonus += CONSTANTS.EMERGENCY_BONUS; });
        const total = (base * sg.salaryPerHour) + (sg.overtimeHours * otRate) + emgBonus;
        html = `<div class="payslip-card"><h4>Payslip: ${sg.name}</h4><div class="formula"><div class="f-row"><span>Base Pay: ${base.toFixed(1)}h × ₹${sg.salaryPerHour}</span><span>= ₹${(base * sg.salaryPerHour).toFixed(0)}</span></div><div class="f-row"><span>Overtime: ${sg.overtimeHours.toFixed(1)}h × ₹${otRate.toFixed(0)}</span><span>= ₹${(sg.overtimeHours * otRate).toFixed(0)}</span></div><div class="f-row"><span>Emergency Bonus</span><span>= ₹${emgBonus}</span></div><div class="f-row total"><span>Final Salary</span><span>= ₹${total.toFixed(0)}</span></div></div></div>`;
    } else {
        const n = hospital.getNurse(staffId);
        if (!n) return;
        const base = Math.max(0, n.totalWorkedHours - n.overtimeHours);
        const otRate = n.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER;
        let emgBonus = 0;
        n.assignedSurgeries.forEach(sid => { const s = hospital.getSurgery(sid); if (s && s.surgeryType === SurgeryType.EMERGENCY) emgBonus += CONSTANTS.EMERGENCY_BONUS_NURSE; });
        const total = (base * n.salaryPerHour) + (n.overtimeHours * otRate) + emgBonus;
        html = `<div class="payslip-card"><h4>Payslip: ${n.name}</h4><div class="formula"><div class="f-row"><span>Base Pay: ${base.toFixed(1)}h × ₹${n.salaryPerHour}</span><span>= ₹${(base * n.salaryPerHour).toFixed(0)}</span></div><div class="f-row"><span>Overtime: ${n.overtimeHours.toFixed(1)}h × ₹${otRate.toFixed(0)}</span><span>= ₹${(n.overtimeHours * otRate).toFixed(0)}</span></div><div class="f-row"><span>Emergency Bonus</span><span>= ₹${emgBonus}</span></div><div class="f-row total"><span>Final Salary</span><span>= ₹${total.toFixed(0)}</span></div></div></div>`;
    }
    container.innerHTML = html;
}

// ── Maintenance ──
function renderMaintenance() {
    const container = document.getElementById('maint-bars');
    const select = document.getElementById('maint-ot-select');
    if (!container || !select) return;
    container.innerHTML = '';
    
    // Sort OTs: Overdue ones first, then active/under-maint
    const sortedOTs = [...hospital.ots].sort((a, b) => {
        const diffA = Math.floor((new Date() - new Date(a.lastMaintenanceDate)) / (1000 * 60 * 60 * 24));
        const diffB = Math.floor((new Date() - new Date(b.lastMaintenanceDate)) / (1000 * 60 * 60 * 24));
        const overdueA = diffA > a.maintenanceIntervalDays ? 1 : 0;
        const overdueB = diffB > b.maintenanceIntervalDays ? 1 : 0;
        if (overdueA !== overdueB) return overdueB - overdueA; // Overdue first
        return diffB - diffA; // Highest days since first
    });

    // Populate left panel list
    sortedOTs.forEach((ot) => {
        const isMaint = ot.activeSessionStart != null;
        const daysSince = Math.floor((new Date() - new Date(ot.lastMaintenanceDate)) / (1000 * 60 * 60 * 24));
        
        let barColor = 'good';
        let barWidth = Math.min(100, (daysSince / ot.maintenanceIntervalDays) * 100);
        
        if (daysSince > ot.maintenanceIntervalDays) {
            barColor = 'critical';
            barWidth = 100;
        } else if (daysSince === ot.maintenanceIntervalDays) {
            barColor = 'warning';
        }

        const div = document.createElement('div');
        div.className = 'maint-item';
        div.style.cursor = 'pointer';
        div.onclick = () => { select.value = ot.otID; renderMaintenanceRightPanel(); };
        
        div.innerHTML = `<div class="mi-header"><span>OT-${ot.otID} ${Utils.equipName(ot.equipmentType)}</span><span class="mi-status ${isMaint ? 'under-maint' : 'active'}">${isMaint ? 'In Maintenance' : 'Active'}</span></div><div class="mi-info">Days since last maintenance: ${daysSince} / ${ot.maintenanceIntervalDays} day interval</div><div class="health-bg"><div class="health-fill ${barColor}" style="width:${barWidth}%"></div></div>`;
        container.appendChild(div);
    });

    // Populate select if empty
    if (select.options.length === 0) {
        hospital.ots.forEach(ot => {
            select.innerHTML += `<option value="${ot.otID}">OT-${ot.otID} (${Utils.equipName(ot.equipmentType)})</option>`;
        });
    }

    renderMaintenanceRightPanel();
}

function renderMaintenanceRightPanel() {
    const select = document.getElementById('maint-ot-select');
    const checklistEl = document.getElementById('maint-checklist');
    const btnStart = document.getElementById('maint-btn-start');
    const btnEnd = document.getElementById('maint-btn-end');
    
    if (!select || !checklistEl) return;
    
    const otId = parseInt(select.value);
    const ot = hospital.ots.find(o => o.otID === otId);
    if (!ot) return;

    const items = ['Anaesthesia Machine Calibration', 'Surgical Lights Check', 'Ventilator Testing', 'Sterilisation Verification', 'Monitoring Equipment', 'Backup Power Test', 'Gas Pipeline Integrity', 'Fire Safety Systems'];
    const isActiveSession = ot.activeSessionStart != null;
    const anyOTActive = hospital.ots.some(o => o.activeSessionStart != null);

    // Disable select if ANY OT is in maintenance
    select.disabled = anyOTActive;

    // Render Checklist
    checklistEl.innerHTML = items.map((item, i) => {
        const checked = ot.checklistState[i] ? 'checked' : '';
        const disabled = isActiveSession ? '' : 'disabled';
        return `<label class="ck-item" style="opacity: ${isActiveSession ? '1' : '0.6'}"><input type="checkbox" onchange="updateChecklistState(${ot.otID}, ${i}, this.checked)" ${checked} ${disabled}><span>${item}</span></label>`;
    }).join('');

    // Update Buttons
    if (isActiveSession) {
        btnStart.disabled = true;
        btnStart.style.opacity = '0.5';
        btnEnd.disabled = false;
        btnEnd.style.opacity = '1';
    } else {
        btnStart.disabled = anyOTActive;
        btnStart.style.opacity = anyOTActive ? '0.5' : '1';
        btnEnd.disabled = true;
        btnEnd.style.opacity = '0.5';
    }
}

function updateChecklistState(otId, taskIndex, isChecked) {
    const ot = hospital.ots.find(o => o.otID === otId);
    if (ot && ot.activeSessionStart) {
        ot.checklistState[taskIndex] = isChecked;
        saveState();
    }
}

function toggleMaintenance(startMaintenance) {
    const otId = parseInt(document.getElementById('maint-ot-select').value);
    const ot = hospital.ots.find(o => o.otID === otId);
    if (!ot) return;

    if (startMaintenance) {
        if (hospital.ots.some(o => o.activeSessionStart != null)) {
            alert('Another OT is already in maintenance.');
            return;
        }
        ot.activeSessionStart = new Date().toISOString();
        ot.maintenanceStatus = MaintenanceStatus.MAINTENANCE;
        // Block off slots from now
        for (let s = 0; s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            if (ot.timeSlots[s] > 0) {
                const disp = hospital.getSurgery(ot.timeSlots[s]);
                if (disp) {
                    emergencyLog.push({msg: `Surgery ${disp.surgeryID} preempted due to maintenance on OT-${ot.otID}`, time: new Date().toLocaleTimeString()});
                    scheduler.freeSurgeryResources(disp);
                }
            }
            ot.timeSlots[s] = -2;
        }
    } else {
        const allChecked = ot.checklistState.every(v => v === true);
        if (!allChecked) {
            if (!confirm('Warning: Not all checklist items are completed. Are you sure you want to end the maintenance session?')) {
                return;
            }
        }
        
        // Save log
        ot.maintenanceLog.push({
            start: ot.activeSessionStart,
            end: new Date().toISOString(),
            checklist: [...ot.checklistState]
        });

        // Reset
        ot.lastMaintenanceDate = new Date().toISOString();
        ot.activeSessionStart = null;
        ot.checklistState = Array(8).fill(false);
        ot.maintenanceStatus = MaintenanceStatus.ACTIVE;
        
        // Free slots
        for (let s = 0; s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            if (ot.timeSlots[s] === -2) ot.timeSlots[s] = -1;
        }
    }
    
    const result = scheduler.generateSchedule();
    conflictLog = result.log || [];
    saveState();
    refreshAll();
}

function reportBreakdown() {
    alert('Breakdown reported for OT-5. Emergency maintenance has been escalated.\nAll surgeries scheduled in OT-5 would need rescheduling to other available OTs.');
}

document.addEventListener('DOMContentLoaded', init);
