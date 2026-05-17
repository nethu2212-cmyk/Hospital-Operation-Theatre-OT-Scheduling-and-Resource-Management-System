// Hospital OT Scheduling System - Emergency Handler

class EmergencyHandler {
    constructor(hospitalSystem, schedulingEngine) {
        this.hospital = hospitalSystem;
        this.scheduler = schedulingEngine;
        this.emergencyLog = [];
        this.preemptionThreshold = 2; // Preempt surgeries with priority >= 2 (Major, Minor)
    }

    // Insert emergency surgery
    insertEmergencySurgery(emergencyData) {
        this.logMessage('Emergency surgery request received');
        
        try {
            // Create emergency surgery
            const emergencySurgery = this.hospital.addSurgery({
                ...emergencyData,
                surgeryType: SurgeryType.EMERGENCY,
                priorityLevel: 1 // Highest priority
            });
            
            this.logMessage(`Created emergency surgery ${emergencySurgery.surgeryID} for patient ${emergencySurgery.patientID}`);
            
            // Attempt to insert emergency surgery
            const result = this.insertEmergencyWithPreemption(emergencySurgery);
            
            if (result.success) {
                this.logMessage(`✓ Emergency surgery ${emergencySurgery.surgeryID} successfully scheduled in OT ${result.otID} at ${Utils.slotToTime(result.startSlot)}`);
                
                // Reschedule displaced surgeries
                if (result.displacedSurgeries.length > 0) {
                    this.logMessage(`Rescheduling ${result.displacedSurgeries.length} displaced surgeries...`);
                    this.rescheduleDisplacedSurgeries(result.displacedSurgeries);
                }
                
                return {
                    success: true,
                    surgery: emergencySurgery,
                    otID: result.otID,
                    startSlot: result.startSlot,
                    displacedSurgeries: result.displacedSurgeries,
                    log: this.emergencyLog
                };
            } else {
                this.logMessage(`✗ Failed to schedule emergency surgery ${emergencySurgery.surgeryID}: ${result.reason}`);
                return {
                    success: false,
                    surgery: emergencySurgery,
                    reason: result.reason,
                    log: this.emergencyLog
                };
            }
            
        } catch (error) {
            this.logMessage(`Error creating emergency surgery: ${error.message}`);
            return {
                success: false,
                error: error.message,
                log: this.emergencyLog
            };
        }
    }

    // Insert emergency surgery with preemption logic
    insertEmergencyWithPreemption(emergencySurgery) {
        const slots = Utils.slotsNeeded(emergencySurgery.estimatedDuration);
        
        // Try each compatible OT
        const compatibleOTs = this.hospital.getAvailableOTs(emergencySurgery.equipmentType);
        
        for (const ot of compatibleOTs) {
            // Check surgeon availability
            const surgeon = this.hospital.getSurgeon(emergencySurgery.assignedSurgeonID);
            if (!surgeon) continue;
            
            if (!surgeon.canWorkAdditionalHours(slots * CONSTANTS.SLOT_DURATION / 60)) {
                this.logMessage(`Surgeon ${surgeon.name} exceeds hours limit for emergency surgery`);
                continue;
            }
            
            // Look for slot window (can preempt lower priority surgeries)
            for (let startSlot = 0; startSlot + slots <= CONSTANTS.MAX_TIME_SLOTS; startSlot++) {
                const preemptionResult = this.canPreemptSlots(ot, startSlot, slots, emergencySurgery.assignedSurgeonID);
                
                if (!preemptionResult.canPreempt) continue;
                
                // Perform preemption
                const displacedSurgeries = this.performPreemption(ot, startSlot, slots, preemptionResult.surgeriesToPreempt);
                
                // Assign nurses
                if (!this.scheduler.assignNursesToSurgery(emergencySurgery, startSlot, slots)) {
                    // Restore preempted surgeries if nurse assignment fails
                    this.restorePreemptedSurgeries(ot, displacedSurgeries);
                    continue;
                }
                
                // Book emergency surgery
                this.scheduler.bookSurgery(emergencySurgery, ot, startSlot, slots);
                
                return {
                    success: true,
                    otID: ot.otID,
                    startSlot: startSlot,
                    displacedSurgeries: displacedSurgeries
                };
            }
        }
        
        return {
            success: false,
            reason: 'No suitable OT time slot available'
        };
    }

    // Check if slots can be preempted
    canPreemptSlots(ot, startSlot, numSlots, surgeonID) {
        const surgeriesToPreempt = [];
        let canPreempt = true;
        
        // Check each slot in the window
        for (let slot = startSlot; slot < startSlot + numSlots && slot < CONSTANTS.MAX_TIME_SLOTS; slot++) {
            const slotValue = ot.timeSlots[slot];
            
            if (slotValue === -2) {
                // Maintenance block
                canPreempt = false;
                break;
            } else if (slotValue > 0) {
                // Surgery scheduled in this slot
                const surgery = this.hospital.getSurgery(slotValue);
                if (!surgery) {
                    canPreempt = false;
                    break;
                }
                
                // Cannot preempt another emergency surgery
                if (surgery.surgeryType === SurgeryType.EMERGENCY) {
                    canPreempt = false;
                    break;
                }
                
                // Check if surgeon is available
                if (surgery.assignedSurgeonID === surgeonID) {
                    canPreempt = false;
                    break;
                }
                
                // Add to preemption list
                surgeriesToPreempt.push(surgery);
            }
        }
        
        // Check surgeon availability across all OTs
        if (canPreempt && !this.scheduler.isSurgeonFree(surgeonID, startSlot, numSlots)) {
            canPreempt = false;
        }
        
        return {
            canPreempt: canPreempt,
            surgeriesToPreempt: this.removeDuplicates(surgeriesToPreempt)
        };
    }

    // Perform preemption of surgeries
    performPreemption(ot, startSlot, numSlots, surgeriesToPreempt) {
        const displacedSurgeries = [];
        
        // Clear the slots
        for (let slot = startSlot; slot < startSlot + numSlots && slot < CONSTANTS.MAX_TIME_SLOTS; slot++) {
            const slotValue = ot.timeSlots[slot];
            
            if (slotValue > 0) {
                const surgery = this.hospital.getSurgery(slotValue);
                if (surgery && surgeriesToPreempt.includes(surgery)) {
                    displacedSurgeries.push(surgery);
                    this.logMessage(`Preempting Surgery ${surgery.surgeryID} (${Utils.surgeryTypeName(surgery.surgeryType)}) for emergency`);
                }
            }
            
            ot.timeSlots[slot] = -1;
        }
        
        // Free resources for displaced surgeries
        displacedSurgeries.forEach(surgery => {
            this.scheduler.freeSurgeryResources(surgery);
        });
        
        return displacedSurgeries;
    }

    // Restore preempted surgeries (if needed)
    restorePreemptedSurgeries(ot, displacedSurgeries) {
        this.logMessage('Restoring preempted surgeries due to nurse assignment failure');
        
        // Note: This is a simplified restoration. In a real system, we'd need to
        // restore the exact original schedule, which is complex.
        // For now, we'll mark them as unscheduled and let the rescheduling handle it.
        
        displacedSurgeries.forEach(surgery => {
            surgery.isScheduled = false;
            surgery.assignedOT = -1;
            surgery.startSlot = -1;
        });
    }

    // Reschedule displaced surgeries
    rescheduleDisplacedSurgeries(displacedSurgeries) {
        let rescheduledCount = 0;
        let failedCount = 0;
        
        for (const surgery of displacedSurgeries) {
            if (this.scheduler.scheduleSurgery(surgery)) {
                rescheduledCount++;
                this.logMessage(`✓ Rescheduled Surgery ${surgery.surgeryID} to OT ${surgery.assignedOT} at ${Utils.slotToTime(surgery.startSlot)}`);
            } else {
                failedCount++;
                this.logMessage(`✗ Failed to reschedule Surgery ${surgery.surgeryID}`);
            }
        }
        
        this.logMessage(`Rescheduling complete: ${rescheduledCount} rescheduled, ${failedCount} failed`);
    }

    // Simulate emergency scenario
    simulateEmergencyScenario() {
        const scenarios = [
            {
                name: 'Cardiac Emergency',
                patientID: Math.floor(Math.random() * 1000) + 900,
                surgeonID: this.getRandomSurgeon(),
                requiredNurses: 2,
                estimatedDuration: 45,
                recoveryTime: 30,
                equipmentType: EquipmentType.CARDIAC
            },
            {
                name: 'Trauma Emergency',
                patientID: Math.floor(Math.random() * 1000) + 900,
                surgeonID: this.getRandomSurgeon(),
                requiredNurses: 3,
                estimatedDuration: 60,
                recoveryTime: 45,
                equipmentType: EquipmentType.GENERAL
            },
            {
                name: 'Neuro Emergency',
                patientID: Math.floor(Math.random() * 1000) + 900,
                surgeonID: this.getRandomSurgeon(),
                requiredNurses: 2,
                estimatedDuration: 90,
                recoveryTime: 60,
                equipmentType: EquipmentType.NEURO
            }
        ];
        
        const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
        
        this.logMessage(`Simulating ${scenario.name} scenario`);
        
        return this.insertEmergencySurgery(scenario);
    }

    // Get random available surgeon
    getRandomSurgeon() {
        if (this.hospital.surgeons.length === 0) return 1;
        
        const availableSurgeons = this.hospital.surgeons.filter(surgeon => 
            surgeon.canWorkAdditionalHours(2) // At least 2 hours available
        );
        
        if (availableSurgeons.length === 0) {
            return this.hospital.surgeons[0].surgeonID; // Fallback
        }
        
        const randomSurgeon = availableSurgeons[Math.floor(Math.random() * availableSurgeons.length)];
        return randomSurgeon.surgeonID;
    }

    // Handle multiple emergencies
    handleMultipleEmergencies(count) {
        this.logMessage(`Handling ${count} simultaneous emergencies`);
        
        const results = [];
        for (let i = 0; i < count; i++) {
            const result = this.simulateEmergencyScenario();
            results.push(result);
            
            // Add small delay between emergencies
            this.logMessage(`--- Emergency ${i + 1} of ${count} ---`);
        }
        
        const successful = results.filter(r => r.success).length;
        this.logMessage(`Multiple emergency handling complete: ${successful}/${count} successful`);
        
        return results;
    }

    // Get emergency statistics
    getEmergencyStatistics() {
        const emergencySurgeries = this.hospital.surgeries.filter(s => s.surgeryType === SurgeryType.EMERGENCY);
        const scheduledEmergencies = emergencySurgeries.filter(s => s.isScheduled);
        
        return {
            totalEmergencies: emergencySurgeries.length,
            scheduledEmergencies: scheduledEmergencies.length,
            emergencyRate: this.hospital.surgeries.length > 0 ? 
                (emergencySurgeries.length / this.hospital.surgeries.length * 100).toFixed(1) : 0,
            averageDuration: emergencySurgeries.length > 0 ? 
                (emergencySurgeries.reduce((sum, s) => sum + s.estimatedDuration, 0) / emergencySurgeries.length).toFixed(1) : 0,
            logEntries: this.emergencyLog.length
        };
    }

    // Clear emergency log
    clearLog() {
        this.emergencyLog = [];
    }

    // Log emergency messages
    logMessage(message) {
        this.emergencyLog.push({
            timestamp: new Date().toLocaleTimeString(),
            message: message
        });
    }

    // Utility: Remove duplicates from array
    removeDuplicates(array) {
        return array.filter((item, index) => array.indexOf(item) === index);
    }

    // Get emergency impact analysis
    getEmergencyImpact() {
        const impact = {
            displacedSurgeries: 0,
            rescheduledSurgeries: 0,
            failedReschedules: 0,
            totalDelay: 0,
            affectedOTs: new Set()
        };
        
        // Analyze log for impact data
        this.emergencyLog.forEach(entry => {
            const message = entry.message;
            
            if (message.includes('Preempting')) {
                impact.displacedSurgeries++;
            }
            
            if (message.includes('Rescheduled')) {
                impact.rescheduledSurgeries++;
            }
            
            if (message.includes('Failed to reschedule')) {
                impact.failedReschedules++;
            }
        });
        
        // Calculate affected OTs
        this.hospital.surgeries.forEach(surgery => {
            if (surgery.surgeryType === SurgeryType.EMERGENCY && surgery.isScheduled) {
                impact.affectedOTs.add(surgery.assignedOT);
            }
        });
        
        impact.affectedOTs = impact.affectedOTs.size;
        
        return impact;
    }

    // Export emergency report
    exportEmergencyReport() {
        const stats = this.getEmergencyStatistics();
        const impact = this.getEmergencyImpact();
        
        return {
            statistics: stats,
            impact: impact,
            log: this.emergencyLog,
            timestamp: new Date().toISOString()
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmergencyHandler;
}
