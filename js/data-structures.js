// Hospital OT Scheduling System - Data Structures and Classes

// Constants
const CONSTANTS = {
    MAX_SURGERIES: 30,
    MAX_OTS: 5,
    MAX_SURGEONS: 8,
    MAX_NURSES: 15,
    MAX_TIME_SLOTS: 24, // 12 hours × 2 slots/hour (30-min blocks) = 08:00 - 20:00
    SLOT_DURATION: 30, // minutes
    OVERTIME_MULTIPLIER: 1.5,
    EMERGENCY_BONUS: 500.0,
    EMERGENCY_BONUS_NURSE: 250.0
};

// Enums
const SurgeryType = {
    HIGH_EMERGENCY: 0,
    EMERGENCY: 1,
    MAJOR: 2,
    MINOR: 3
};

const EquipmentType = {
    GENERAL: 0,
    CARDIAC: 1,
    NEURO: 2,
    ORTHO: 3
};

const MaintenanceStatus = {
    ACTIVE: 0,
    MAINTENANCE: 1
};

// Utility functions
const Utils = {
    surgeryTypeName: function(type) {
        switch(type) {
            case SurgeryType.HIGH_EMERGENCY: return "High Emergency";
            case SurgeryType.EMERGENCY: return "Emergency";
            case SurgeryType.MAJOR: return "Major";
            case SurgeryType.MINOR: return "Minor";
            default: return "Unknown";
        }
    },

    equipName: function(equipment) {
        switch(equipment) {
            case EquipmentType.GENERAL: return "General";
            case EquipmentType.CARDIAC: return "Cardiac";
            case EquipmentType.NEURO: return "Neuro";
            case EquipmentType.ORTHO: return "Ortho";
            default: return "Unknown";
        }
    },

    slotToTime: function(slot) {
        const totalMin = 8 * 60 + slot * CONSTANTS.SLOT_DURATION;
        const hours = Math.floor(totalMin / 60);
        const minutes = totalMin % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    },

    slotsNeeded: function(durationMin) {
        return Math.ceil(durationMin / CONSTANTS.SLOT_DURATION);
    },

    timeToSlot: function(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const totalMin = (hours - 8) * 60 + minutes;
        return Math.floor(totalMin / CONSTANTS.SLOT_DURATION);
    }
};

// Surgery Class
class Surgery {
    constructor(data) {
        this.surgeryID = data.surgeryID != null ? data.surgeryID : 0;
        this.surgeryType = data.surgeryType != null ? data.surgeryType : SurgeryType.MINOR;
        this.patientID = data.patientID != null ? data.patientID : 0;
        this.assignedSurgeonID = data.assignedSurgeonID != null ? data.assignedSurgeonID : 0;
        this.requiredNurses = data.requiredNurses || 1;
        this.estimatedDuration = data.estimatedDuration || 60;
        this.recoveryTime = data.recoveryTime || 30;
        this.equipmentType = data.equipmentType != null ? data.equipmentType : EquipmentType.GENERAL;
        this.priorityLevel = data.priorityLevel != null ? data.priorityLevel : (this.surgeryType + 1);
        this.isScheduled = data.isScheduled || false;
        this.isCompleted = data.isCompleted || false;
        this.assignedOT = data.assignedOT != null ? data.assignedOT : -1;
        this.startSlot = data.startSlot != null ? data.startSlot : -1;
        this.assignedNurses = data.assignedNurses || [];
        this.nurseCount = this.assignedNurses.length;
    }

    getInfo() {
        return {
            id: this.surgeryID,
            type: Utils.surgeryTypeName(this.surgeryType),
            patient: this.patientID,
            surgeon: this.assignedSurgeonID,
            nurses: this.requiredNurses,
            duration: this.estimatedDuration,
            recovery: this.recoveryTime,
            equipment: Utils.equipName(this.equipmentType),
            priority: this.priorityLevel,
            scheduled: this.isScheduled,
            ot: this.assignedOT,
            startTime: this.startSlot >= 0 ? Utils.slotToTime(this.startSlot) : 'Not Scheduled'
        };
    }
}

// Operation Theatre Class
class OT {
    constructor(data) {
        this.otID = data.otID != null ? data.otID : 0;
        this.equipmentType = data.equipmentType != null ? data.equipmentType : EquipmentType.GENERAL;
        this.maxSurgeriesPerDay = data.maxSurgeriesPerDay || 4;
        this.maintenanceStatus = data.maintenanceStatus != null ? data.maintenanceStatus : MaintenanceStatus.ACTIVE;
        this.dailyAvailHours = data.dailyAvailHours || 8;
        this.surgeryCount = 0;
        this.timeSlots = new Array(CONSTANTS.MAX_TIME_SLOTS).fill(-1); // -1=free, -2=maintenance, else surgeryID
        
        // Maintenance Spec Properties
        const defaultLastMaint = new Date();
        defaultLastMaint.setDate(defaultLastMaint.getDate() - (Math.floor(Math.random() * 5) + 2)); // 2-6 days ago
        this.lastMaintenanceDate = data.lastMaintenanceDate || defaultLastMaint.toISOString();
        this.maintenanceIntervalDays = data.maintenanceIntervalDays || 7;
        this.activeSessionStart = data.activeSessionStart || null;
        this.checklistState = data.checklistState || Array(8).fill(false);
        this.maintenanceLog = data.maintenanceLog || [];
    }

    isAvailableForSlots(startSlot, numSlots) {
        if (this.maintenanceStatus === MaintenanceStatus.MAINTENANCE) return false;
        if (startSlot + numSlots > CONSTANTS.MAX_TIME_SLOTS) return false;
        
        for (let s = startSlot; s < startSlot + numSlots; s++) {
            if (this.timeSlots[s] !== -1) return false;
        }
        return true;
    }

    bookSlots(startSlot, numSlots, surgeryID) {
        for (let s = startSlot; s < startSlot + numSlots; s++) {
            this.timeSlots[s] = surgeryID;
        }
        this.surgeryCount++;
    }

    blockMaintenanceSlots(startSlot, durationSlots) {
        this.maintenanceStatus = MaintenanceStatus.MAINTENANCE;
        for (let s = startSlot; s < startSlot + durationSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            this.timeSlots[s] = -2; // -2 = blocked for maintenance
        }
    }

    clearSlots(startSlot, numSlots) {
        for (let s = startSlot; s < startSlot + numSlots; s++) {
            if (this.timeSlots[s] > 0) {
                this.surgeryCount--;
            }
            this.timeSlots[s] = -1;
        }
    }

    getSchedule() {
        const schedule = [];
        for (let slot = 0; slot < CONSTANTS.MAX_TIME_SLOTS; slot++) {
            const value = this.timeSlots[slot];
            if (value === -2) {
                schedule.push({ slot, time: Utils.slotToTime(slot), type: 'maintenance', surgeryID: null });
            } else if (value > 0) {
                schedule.push({ slot, time: Utils.slotToTime(slot), type: 'surgery', surgeryID: value });
            }
        }
        return schedule;
    }

    getInfo() {
        return {
            id: this.otID,
            equipment: Utils.equipName(this.equipmentType),
            maxSurgeries: this.maxSurgeriesPerDay,
            status: this.maintenanceStatus === MaintenanceStatus.ACTIVE ? 'Active' : 'Under Maintenance',
            dailyHours: this.dailyAvailHours,
            currentSurgeries: this.surgeryCount,
            utilization: (this.surgeryCount / this.maxSurgeriesPerDay * 100).toFixed(1)
        };
    }
}

// Surgeon Class
class Surgeon {
    constructor(data) {
        this.surgeonID = data.surgeonID || 0;
        this.name = data.name || '';
        this.specialization = data.specialization || '';
        this.maxHoursPerDay = data.maxHoursPerDay || 8;
        this.assignedSurgeries = [];
        this.assignedCount = 0;
        this.overtimeHours = 0;
        this.salaryPerHour = data.salaryPerHour || 0;
        this.totalWorkedHours = 0;
    }

    assignSurgery(surgeryID, duration) {
        this.assignedSurgeries.push(surgeryID);
        this.assignedCount++;
        this.totalWorkedHours += duration;
        
        if (this.totalWorkedHours > this.maxHoursPerDay) {
            this.overtimeHours = this.totalWorkedHours - this.maxHoursPerDay;
        }
    }

    canWorkAdditionalHours(additionalHours) {
        return (this.totalWorkedHours + additionalHours) <= (this.maxHoursPerDay + 2); // allow up to 2h overtime
    }

    isFreeForSlots(startSlot, numSlots, allOTs) {
        for (const ot of allOTs) {
            for (let s = startSlot; s < startSlot + numSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
                const surgeryID = ot.timeSlots[s];
                if (surgeryID > 0) {
                    // This would need access to surgeries array to check surgeon
                    // For now, assume we check this in the scheduling engine
                }
            }
        }
        return true;
    }

    getInfo() {
        return {
            id: this.surgeonID,
            name: this.name,
            specialization: this.specialization,
            maxHours: this.maxHoursPerDay,
            workedHours: this.totalWorkedHours.toFixed(2),
            overtimeHours: this.overtimeHours.toFixed(2),
            salaryPerHour: this.salaryPerHour,
            assignedSurgeries: this.assignedSurgeries.length
        };
    }
}

// Nurse Class
class Nurse {
    constructor(data) {
        this.nurseID = data.nurseID || 0;
        this.name = data.name || '';
        this.qualificationLevel = data.qualificationLevel || 1;
        this.specialization = data.specialization || '';
        this.maxDutyHoursPerDay = data.maxDutyHoursPerDay || 8;
        this.shiftTiming = data.shiftTiming || '08:00-16:00';
        this.assignedSurgeries = [];
        this.assignedCount = 0;
        this.overtimeHours = 0;
        this.salaryPerHour = data.salaryPerHour || 0;
        this.totalWorkedHours = 0;
        this.busySlots = new Array(CONSTANTS.MAX_TIME_SLOTS).fill(0);
    }

    assignToSurgery(surgeryID, startSlot, numSlots) {
        this.assignedSurgeries.push(surgeryID);
        this.assignedCount++;
        
        // Mark nurse as busy for these slots
        for (let s = startSlot; s < startSlot + numSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            this.busySlots[s] = 1;
        }
        
        const hours = (numSlots * CONSTANTS.SLOT_DURATION) / 60;
        this.totalWorkedHours += hours;
        
        if (this.totalWorkedHours > this.maxDutyHoursPerDay) {
            this.overtimeHours = this.totalWorkedHours - this.maxDutyHoursPerDay;
        }
    }

    isFreeForSlots(startSlot, numSlots) {
        // Check if nurse is free in all required slots
        for (let s = startSlot; s < startSlot + numSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            if (this.busySlots[s]) return false;
        }
        
        // Check nurse hours limit
        const additionalHours = (numSlots * CONSTANTS.SLOT_DURATION) / 60;
        return (this.totalWorkedHours + additionalHours) <= (this.maxDutyHoursPerDay + 2);
    }

    freeSlots(startSlot, numSlots) {
        for (let s = startSlot; s < startSlot + numSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
            this.busySlots[s] = 0;
        }
    }

    isInShift(startSlot, numSlots) {
        // Parse shift timing (e.g., "08:00-16:00")
        const [start, end] = this.shiftTiming.split('-');
        const startHour = parseInt(start.split(':')[0]);
        const endHour = parseInt(end.split(':')[0]);
        
        // Convert slots to hours
        const surgeryStartHour = 8 + (startSlot * CONSTANTS.SLOT_DURATION) / 60;
        const surgeryEndHour = surgeryStartHour + (numSlots * CONSTANTS.SLOT_DURATION) / 60;
        
        return surgeryStartHour >= startHour && surgeryEndHour <= endHour;
    }

    getInfo() {
        return {
            id: this.nurseID,
            name: this.name,
            qualification: this.qualificationLevel,
            specialization: this.specialization,
            maxHours: this.maxDutyHoursPerDay,
            shift: this.shiftTiming,
            workedHours: this.totalWorkedHours.toFixed(2),
            overtimeHours: this.overtimeHours.toFixed(2),
            salaryPerHour: this.salaryPerHour,
            assignedSurgeries: this.assignedSurgeries.length
        };
    }
}

// Maintenance Class
class Maintenance {
    constructor(data) {
        this.otID = data.otID || 0;
        this.lastMaintenanceDate = data.lastMaintenanceDate || '';
        this.maintenanceIntervalDays = data.maintenanceIntervalDays || 7;
        this.equipmentHealthStatus = data.equipmentHealthStatus || 100;
        this.maintenanceStartSlot = data.maintenanceStartSlot || 0;
        this.maintenanceDurationSlots = data.maintenanceDurationSlots || 0;
    }

    isMaintenanceDue(lastDate) {
        if (!lastDate) return false;
        const lastMaintenance = new Date(lastDate);
        const today = new Date();
        const daysSinceLast = Math.floor((today - lastMaintenance) / (1000 * 60 * 60 * 24));
        return daysSinceLast >= this.maintenanceIntervalDays;
    }

    degradeHealth() {
        this.equipmentHealthStatus = Math.max(0, this.equipmentHealthStatus - 5);
    }

    getInfo() {
        return {
            otID: this.otID,
            lastMaintenance: this.lastMaintenanceDate,
            interval: this.maintenanceIntervalDays,
            healthStatus: this.equipmentHealthStatus,
            needsMaintenance: this.equipmentHealthStatus < 50
        };
    }
}

// Payroll Class
class Payroll {
    constructor(data) {
        this.staffID = data.staffID || 0;
        this.staffType = data.staffType || '';
        this.name = data.name || '';
        this.baseHours = data.baseHours || 0;
        this.hourlyRate = data.hourlyRate || 0;
        this.overtimeHours = data.overtimeHours || 0;
        this.overtimeRate = data.overtimeRate || 0;
        this.emergencyBonus = data.emergencyBonus || 0;
        this.finalSalary = data.finalSalary || 0;
    }

    calculateFinalSalary() {
        this.finalSalary = (this.baseHours * this.hourlyRate) +
                         (this.overtimeHours * this.overtimeRate) +
                         this.emergencyBonus;
        return this.finalSalary;
    }

    getInfo() {
        return {
            id: this.staffID,
            type: this.staffType,
            name: this.name,
            baseHours: this.baseHours.toFixed(2),
            hourlyRate: this.hourlyRate.toFixed(2),
            overtimeHours: this.overtimeHours.toFixed(2),
            overtimeRate: this.overtimeRate.toFixed(2),
            emergencyBonus: this.emergencyBonus.toFixed(2),
            finalSalary: this.finalSalary.toFixed(2)
        };
    }
}

// Hospital System - Main Data Manager
class HospitalSystem {
    constructor() {
        this.surgeries = [];
        this.ots = [];
        this.surgeons = [];
        this.nurses = [];
        this.maintenance = [];
        this.payrolls = [];
        this.nextSurgeryID = 1;
        this.nextOTID = 1;
        this.nextSurgeonID = 1;
        this.nextNurseID = 1;
    }

    // Add methods
    addSurgery(surgeryData) {
        if (this.surgeries.length >= CONSTANTS.MAX_SURGERIES) {
            throw new Error('Maximum number of surgeries reached');
        }
        const surgery = new Surgery({ ...surgeryData, surgeryID: this.nextSurgeryID++ });
        this.surgeries.push(surgery);
        return surgery;
    }

    addOT(otData) {
        if (this.ots.length >= CONSTANTS.MAX_OTS) {
            throw new Error('Maximum number of OTs reached');
        }
        const ot = new OT({ ...otData, otID: this.nextOTID++ });
        this.ots.push(ot);
        return ot;
    }

    addSurgeon(surgeonData) {
        if (this.surgeons.length >= CONSTANTS.MAX_SURGEONS) {
            throw new Error('Maximum number of surgeons reached');
        }
        const surgeon = new Surgeon({ ...surgeonData, surgeonID: this.nextSurgeonID++ });
        this.surgeons.push(surgeon);
        return surgeon;
    }

    addNurse(nurseData) {
        if (this.nurses.length >= CONSTANTS.MAX_NURSES) {
            throw new Error('Maximum number of nurses reached');
        }
        const nurse = new Nurse({ ...nurseData, nurseID: this.nextNurseID++ });
        this.nurses.push(nurse);
        return nurse;
    }

    // Get methods
    getSurgery(id) {
        return this.surgeries.find(s => s.surgeryID === id);
    }

    getOT(id) {
        return this.ots.find(ot => ot.otID === id);
    }

    getSurgeon(id) {
        return this.surgeons.find(s => s.surgeonID === id);
    }

    getNurse(id) {
        return this.nurses.find(n => n.nurseID === id);
    }

    // Utility methods
    getUnscheduledSurgeries() {
        return this.surgeries.filter(s => !s.isScheduled);
    }

    getScheduledSurgeries() {
        return this.surgeries.filter(s => s.isScheduled);
    }

    getAvailableOTs(equipmentType = null) {
        return this.ots.filter(ot => 
            ot.maintenanceStatus === MaintenanceStatus.ACTIVE &&
            (equipmentType === null || ot.equipmentType === equipmentType) &&
            ot.surgeryCount < ot.maxSurgeriesPerDay
        );
    }

    getStatistics() {
        const scheduled = this.getScheduledSurgeries().length;
        const unscheduled = this.getUnscheduledSurgeries().length;
        const total = this.surgeries.length;
        
        return {
            totalSurgeries: total,
            scheduledSurgeries: scheduled,
            unscheduledSurgeries: unscheduled,
            totalOTs: this.ots.length,
            activeOTs: this.ots.filter(ot => ot.maintenanceStatus === MaintenanceStatus.ACTIVE).length,
            totalSurgeons: this.surgeons.length,
            totalNurses: this.nurses.length,
            utilizationRate: total > 0 ? (scheduled / total * 100).toFixed(1) : 0
        };
    }

    // Clear all data
    clearAll() {
        this.surgeries = [];
        this.ots = [];
        this.surgeons = [];
        this.nurses = [];
        this.maintenance = [];
        this.payrolls = [];
        this.nextSurgeryID = 1;
        this.nextOTID = 1;
        this.nextSurgeonID = 1;
        this.nextNurseID = 1;
    }
}

// Global instance
let hospitalSystem = new HospitalSystem();
