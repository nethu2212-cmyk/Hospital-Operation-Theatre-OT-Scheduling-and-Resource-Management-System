// Hospital OT Scheduling System - Scheduling Engine

class SchedulingEngine {
    constructor(hospitalSystem) {
        this.hospital = hospitalSystem;
        this.schedulingLog = [];
    }

    // Main scheduling function
    generateSchedule() {
        this.schedulingLog = [];
        this.logMessage('Starting schedule generation...');
        
        // Clear existing schedules
        this.clearExistingSchedules();
        
        // Get unscheduled surgeries and sort by priority
        const unscheduledSurgeries = this.hospital.getUnscheduledSurgeries();
        const sortedSurgeries = this.sortSurgeriesByPriority(unscheduledSurgeries);
        
        this.logMessage(`Found ${sortedSurgeries.length} surgeries to schedule`);
        
        let scheduledCount = 0;
        let failedCount = 0;
        
        // Schedule each surgery
        for (const surgery of sortedSurgeries) {
            if (this.scheduleSurgery(surgery)) {
                scheduledCount++;
                this.logMessage(`✓ Scheduled Surgery ${surgery.surgeryID} (${Utils.surgeryTypeName(surgery.surgeryType)})`);
            } else {
                failedCount++;
                this.logMessage(`✗ Failed to schedule Surgery ${surgery.surgeryID} - No available resources`);
            }
        }
        
        this.logMessage(`Schedule generation complete: ${scheduledCount} scheduled, ${failedCount} failed`);
        return {
            scheduled: scheduledCount,
            failed: failedCount,
            log: this.schedulingLog
        };
    }

    // Schedule individual surgery
    scheduleSurgery(surgery) {
        const slots = Utils.slotsNeeded(surgery.estimatedDuration);
        
        // Try each compatible OT
        const compatibleOTs = this.hospital.getAvailableOTs(surgery.equipmentType);
        
        for (const ot of compatibleOTs) {
            // Check surgeon availability
            const surgeon = this.hospital.getSurgeon(surgery.assignedSurgeonID);
            if (!surgeon) continue;
            
            if (!surgeon.canWorkAdditionalHours(slots * CONSTANTS.SLOT_DURATION / 60)) {
                this.logMessage(`Surgeon ${surgeon.name} exceeds hours limit for Surgery ${surgery.surgeryID}`);
                continue;
            }
            
            // Find earliest available slot window
            for (let startSlot = 0; startSlot + slots <= CONSTANTS.MAX_TIME_SLOTS; startSlot++) {
                if (!ot.isAvailableForSlots(startSlot, slots)) continue;
                
                if (!this.isSurgeonFree(surgery.assignedSurgeonID, startSlot, slots)) continue;
                
                // Try to assign nurses
                if (!this.assignNursesToSurgery(surgery, startSlot, slots)) continue;
                
                // All checks passed - book the surgery
                this.bookSurgery(surgery, ot, startSlot, slots);
                return true;
            }
        }
        
        return false;
    }

    // Check if surgeon is free for given slots
    isSurgeonFree(surgeonID, startSlot, numSlots) {
        for (const ot of this.hospital.ots) {
            for (let s = startSlot; s < startSlot + numSlots && s < CONSTANTS.MAX_TIME_SLOTS; s++) {
                const surgeryID = ot.timeSlots[s];
                if (surgeryID > 0) {
                    const surgery = this.hospital.getSurgery(surgeryID);
                    if (surgery && surgery.assignedSurgeonID === surgeonID) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    // Assign nurses to surgery
    assignNursesToSurgery(surgery, startSlot, numSlots) {
        const assignedNurses = [];
        
        // Find available nurses
        for (const nurse of this.hospital.nurses) {
            if (assignedNurses.length >= surgery.requiredNurses) break;
            
            // Check nurse availability
            if (!nurse.isFreeForSlots(startSlot, numSlots)) continue;
            
            // Check if nurse is in shift (if shift timing is considered)
            if (!nurse.isInShift(startSlot, numSlots)) continue;
            
            // Check nurse specialization compatibility (basic check)
            if (!this.isNurseCompatible(nurse, surgery)) continue;
            
            assignedNurses.push(nurse);
        }
        
        // Check if we have enough nurses
        if (assignedNurses.length < surgery.requiredNurses) {
            // Free any temporarily assigned nurses
            assignedNurses.forEach(nurse => {
                nurse.freeSlots(startSlot, numSlots);
            });
            return false;
        }
        
        // Permanently assign nurses
        assignedNurses.forEach(nurse => {
            nurse.assignToSurgery(surgery.surgeryID, startSlot, numSlots);
            surgery.assignedNurses.push(nurse.nurseID);
        });
        
        surgery.nurseCount = assignedNurses.length;
        return true;
    }

    // Check nurse compatibility with surgery
    isNurseCompatible(nurse, surgery) {
        // Basic compatibility check - can be enhanced
        // For now, all nurses are compatible unless specific requirements are added
        return true;
    }

    // Book surgery in OT and update all records
    bookSurgery(surgery, ot, startSlot, slots) {
        // Book OT slots
        ot.bookSlots(startSlot, slots, surgery.surgeryID);
        
        // Update surgery
        surgery.isScheduled = true;
        surgery.assignedOT = ot.otID;
        surgery.startSlot = startSlot;
        
        // Update surgeon
        const surgeon = this.hospital.getSurgeon(surgery.assignedSurgeonID);
        if (surgeon) {
            const hours = (slots * CONSTANTS.SLOT_DURATION) / 60;
            surgeon.assignSurgery(surgery.surgeryID, hours);
        }
        
        this.logMessage(`Booked Surgery ${surgery.surgeryID} in OT ${ot.otID} at ${Utils.slotToTime(startSlot)}`);
    }

    // Clear existing schedules
    clearExistingSchedules() {
        // Reset OTs - preserve maintenance slots
        this.hospital.ots.forEach(ot => {
            for (let s = 0; s < CONSTANTS.MAX_TIME_SLOTS; s++) {
                if (ot.timeSlots[s] !== -2) {
                    const surgeryID = ot.timeSlots[s];
                    if (surgeryID > 0) {
                        const surgery = this.hospital.getSurgery(surgeryID);
                        if (surgery && surgery.isCompleted) {
                            continue; // preserve completed surgeries
                        }
                    }
                    ot.timeSlots[s] = -1; 
                }
            }
            ot.surgeryCount = ot.timeSlots.filter(id => id > 0).length;
            // Do NOT reset maintenanceStatus
        });
        
        // Reset surgeries
        this.hospital.surgeries.forEach(surgery => {
            if (surgery.isCompleted) return;
            surgery.isScheduled = false;
            surgery.assignedOT = -1;
            surgery.startSlot = -1;
            surgery.assignedNurses = [];
            surgery.nurseCount = 0;
        });
        
        // Reset surgeons
        this.hospital.surgeons.forEach(surgeon => {
            surgeon.assignedSurgeries = surgeon.assignedSurgeries.filter(id => {
                const s = this.hospital.getSurgery(id);
                return s && s.isCompleted;
            });
            surgeon.assignedCount = surgeon.assignedSurgeries.length;
            
            // Recalculate hours for completed surgeries
            surgeon.totalWorkedHours = 0;
            surgeon.assignedSurgeries.forEach(id => {
                const s = this.hospital.getSurgery(id);
                if (s) surgeon.totalWorkedHours += (s.estimatedDuration / 60);
            });
            surgeon.overtimeHours = Math.max(0, surgeon.totalWorkedHours - surgeon.maxHoursPerDay);
        });
        
        // Reset nurses
        this.hospital.nurses.forEach(nurse => {
            nurse.assignedSurgeries = nurse.assignedSurgeries.filter(id => {
                const s = this.hospital.getSurgery(id);
                return s && s.isCompleted;
            });
            nurse.assignedCount = nurse.assignedSurgeries.length;
            
            // Recalculate hours and busy slots
            nurse.totalWorkedHours = 0;
            nurse.busySlots.fill(0);
            
            nurse.assignedSurgeries.forEach(id => {
                const s = this.hospital.getSurgery(id);
                if (s && s.startSlot >= 0) {
                    nurse.totalWorkedHours += (s.estimatedDuration / 60);
                    const slots = Utils.slotsNeeded(s.estimatedDuration);
                    for (let i = s.startSlot; i < s.startSlot + slots; i++) {
                        if (i < CONSTANTS.MAX_TIME_SLOTS) nurse.busySlots[i] = 1;
                    }
                }
            });
            nurse.overtimeHours = Math.max(0, nurse.totalWorkedHours - nurse.maxDutyHoursPerDay);
        });
        
        this.logMessage('Cleared existing schedules');
    }

    // Sort surgeries by priority
    sortSurgeriesByPriority(surgeries) {
        return surgeries.sort((a, b) => a.priorityLevel - b.priorityLevel);
    }

    // Log scheduling messages
    logMessage(message) {
        this.schedulingLog.push({
            timestamp: new Date().toLocaleTimeString(),
            message: message
        });
    }

    // Get scheduling conflicts
    getConflicts() {
        const conflicts = [];
        
        // Check for double-booked surgeons
        for (const surgeon of this.hospital.surgeons) {
            const surgeonSchedule = {};
            
            for (const ot of this.hospital.ots) {
                for (let slot = 0; slot < CONSTANTS.MAX_TIME_SLOTS; slot++) {
                    const surgeryID = ot.timeSlots[slot];
                    if (surgeryID > 0) {
                        const surgery = this.hospital.getSurgery(surgeryID);
                        if (surgery && surgery.assignedSurgeonID === surgeon.surgeonID) {
                            if (surgeonSchedule[slot]) {
                                conflicts.push({
                                    type: 'surgeon_conflict',
                                    surgeon: surgeon.name,
                                    slot: slot,
                                    surgeries: [surgeonSchedule[slot], surgeryID]
                                });
                            } else {
                                surgeonSchedule[slot] = surgeryID;
                            }
                        }
                    }
                }
            }
        }
        
        // Check for double-booked nurses
        for (const nurse of this.hospital.nurses) {
            const nurseSchedule = {};
            
            for (const surgery of this.hospital.surgeries) {
                if (surgery.isScheduled && surgery.assignedNurses.includes(nurse.nurseID)) {
                    for (let slot = surgery.startSlot; slot < surgery.startSlot + Utils.slotsNeeded(surgery.estimatedDuration); slot++) {
                        if (nurseSchedule[slot]) {
                            conflicts.push({
                                type: 'nurse_conflict',
                                nurse: nurse.name,
                                slot: slot,
                                surgeries: [nurseSchedule[slot], surgery.surgeryID]
                            });
                        } else {
                            nurseSchedule[slot] = surgery.surgeryID;
                        }
                    }
                }
            }
        }
        
        return conflicts;
    }

    // Get OT utilization statistics
    getOTUtilization() {
        const utilization = [];
        
        for (const ot of this.hospital.ots) {
            const usedSlots = ot.timeSlots.filter(slot => slot > 0).length;
            const totalSlots = CONSTANTS.MAX_TIME_SLOTS;
            const utilizationRate = (usedSlots / totalSlots) * 100;
            
            utilization.push({
                otID: ot.otID,
                equipment: Utils.equipName(ot.equipmentType),
                usedSlots: usedSlots,
                totalSlots: totalSlots,
                utilizationRate: utilizationRate.toFixed(1),
                surgeries: ot.surgeryCount,
                maxSurgeries: ot.maxSurgeriesPerDay
            });
        }
        
        return utilization;
    }

    // Get schedule summary
    getScheduleSummary() {
        const scheduled = this.hospital.getScheduledSurgeries();
        const unscheduled = this.hospital.getUnscheduledSurgeries();
        
        const summary = {
            totalSurgeries: this.hospital.surgeries.length,
            scheduledCount: scheduled.length,
            unscheduledCount: unscheduled.length,
            schedulingRate: this.hospital.surgeries.length > 0 ? 
                (scheduled.length / this.hospital.surgeries.length * 100).toFixed(1) : 0,
            conflicts: this.getConflicts().length,
            otUtilization: this.getOTUtilization()
        };
        
        // Add surgery type breakdown
        const typeBreakdown = {};
        for (const surgery of this.hospital.surgeries) {
            const type = Utils.surgeryTypeName(surgery.surgeryType);
            if (!typeBreakdown[type]) {
                typeBreakdown[type] = { total: 0, scheduled: 0 };
            }
            typeBreakdown[type].total++;
            if (surgery.isScheduled) {
                typeBreakdown[type].scheduled++;
            }
        }
        summary.typeBreakdown = typeBreakdown;
        
        return summary;
    }

    // Validate schedule
    validateSchedule() {
        const issues = [];
        
        // Check for conflicts
        const conflicts = this.getConflicts();
        if (conflicts.length > 0) {
            issues.push({
                type: 'conflict',
                count: conflicts.length,
                details: conflicts
            });
        }
        
        // Check for resource overflows
        for (const surgeon of this.hospital.surgeons) {
            if (surgeon.totalWorkedHours > surgeon.maxHoursPerDay + 2) {
                issues.push({
                    type: 'surgeon_overtime',
                    surgeon: surgeon.name,
                    hours: surgeon.totalWorkedHours,
                    maxHours: surgeon.maxHoursPerDay
                });
            }
        }
        
        for (const nurse of this.hospital.nurses) {
            if (nurse.totalWorkedHours > nurse.maxDutyHoursPerDay + 2) {
                issues.push({
                    type: 'nurse_overtime',
                    nurse: nurse.name,
                    hours: nurse.totalWorkedHours,
                    maxHours: nurse.maxDutyHoursPerDay
                });
            }
        }
        
        // Check OT capacity
        for (const ot of this.hospital.ots) {
            if (ot.surgeryCount > ot.maxSurgeriesPerDay) {
                issues.push({
                    type: 'ot_overflow',
                    otID: ot.otID,
                    surgeries: ot.surgeryCount,
                    maxSurgeries: ot.maxSurgeriesPerDay
                });
            }
        }
        
        return issues;
    }

    // Reschedule surgery
    rescheduleSurgery(surgeryID, newOTID, newStartSlot) {
        const surgery = this.hospital.getSurgery(surgeryID);
        if (!surgery) {
            return { success: false, message: 'Surgery not found' };
        }
        
        const newOT = this.hospital.getOT(newOTID);
        if (!newOT) {
            return { success: false, message: 'OT not found' };
        }
        
        const slots = Utils.slotsNeeded(surgery.estimatedDuration);
        
        // Check availability
        if (!newOT.isAvailableForSlots(newStartSlot, slots)) {
            return { success: false, message: 'OT not available at requested time' };
        }
        
        if (!this.isSurgeonFree(surgery.assignedSurgeonID, newStartSlot, slots)) {
            return { success: false, message: 'Surgeon not available at requested time' };
        }
        
        // Free old resources
        this.freeSurgeryResources(surgery);
        
        // Assign to new resources
        this.bookSurgery(surgery, newOT, newStartSlot, slots);
        
        return { success: true, message: 'Surgery rescheduled successfully' };
    }

    // Free surgery resources
    freeSurgeryResources(surgery) {
        if (!surgery.isScheduled) return;
        
        // Free OT slots
        const oldOT = this.hospital.getOT(surgery.assignedOT);
        if (oldOT) {
            const slots = Utils.slotsNeeded(surgery.estimatedDuration);
            oldOT.clearSlots(surgery.startSlot, slots);
        }
        
        // Free nurses
        surgery.assignedNurses.forEach(nurseID => {
            const nurse = this.hospital.getNurse(nurseID);
            if (nurse) {
                const slots = Utils.slotsNeeded(surgery.estimatedDuration);
                nurse.freeSlots(surgery.startSlot, slots);
                
                // Remove surgery from nurse's assignments
                const index = nurse.assignedSurgeries.indexOf(surgery.surgeryID);
                if (index > -1) {
                    nurse.assignedSurgeries.splice(index, 1);
                    nurse.assignedCount--;
                }
            }
        });
        
        // Update surgeon
        const surgeon = this.hospital.getSurgeon(surgery.assignedSurgeonID);
        if (surgeon) {
            const index = surgeon.assignedSurgeries.indexOf(surgery.surgeryID);
            if (index > -1) {
                surgeon.assignedSurgeries.splice(index, 1);
                surgeon.assignedCount--;
            }
        }
        
        // Reset surgery
        surgery.isScheduled = false;
        surgery.assignedOT = -1;
        surgery.startSlot = -1;
        surgery.assignedNurses = [];
        surgery.nurseCount = 0;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SchedulingEngine;
}
