// Hospital OT Scheduling System - Payroll Calculator

class PayrollCalculator {
    constructor(hospitalSystem) {
        this.hospital = hospitalSystem;
        this.payrollLog = [];
        this.nightShiftStartHour = 18; // 6 PM
        this.nightShiftEndHour = 6;    // 6 AM
        this.nightShiftBonusRate = 0.25; // 25% bonus
    }

    // Calculate salaries for all staff
    calculateAllSalaries() {
        this.payrollLog = [];
        this.logMessage('Starting payroll calculation...');
        
        const payrolls = [];
        let totalCost = 0;
        
        // Calculate surgeon salaries
        for (const surgeon of this.hospital.surgeons) {
            const payroll = this.calculateSurgeonSalary(surgeon);
            payrolls.push(payroll);
            totalCost += payroll.finalSalary;
            
            this.logMessage(`Calculated salary for Surgeon ${surgeon.name}: Rs. ${payroll.finalSalary.toFixed(2)}`);
        }
        
        // Calculate nurse salaries
        for (const nurse of this.hospital.nurses) {
            const payroll = this.calculateNurseSalary(nurse);
            payrolls.push(payroll);
            totalCost += payroll.finalSalary;
            
            this.logMessage(`Calculated salary for Nurse ${nurse.name}: Rs. ${payroll.finalSalary.toFixed(2)}`);
        }
        
        this.hospital.payrolls = payrolls;
        
        this.logMessage(`Payroll calculation complete. Total cost: Rs. ${totalCost.toFixed(2)}`);
        
        return {
            payrolls: payrolls,
            totalCost: totalCost,
            log: this.payrollLog
        };
    }

    // Calculate individual surgeon salary
    calculateSurgeonSalary(surgeon) {
        const payroll = new Payroll({
            staffID: surgeon.surgeonID,
            staffType: 'Surgeon',
            name: surgeon.name,
            hourlyRate: surgeon.salaryPerHour,
            overtimeRate: surgeon.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER,
            overtimeHours: surgeon.overtimeHours
        });
        
        // Calculate base hours (excluding overtime)
        payroll.baseHours = Math.max(0, surgeon.totalWorkedHours - surgeon.overtimeHours);
        
        // Calculate emergency bonus
        payroll.emergencyBonus = this.calculateEmergencyBonus(surgeon, CONSTANTS.EMERGENCY_BONUS);
        
        // Calculate night shift bonus
        const nightShiftBonus = this.calculateNightShiftBonus(surgeon);
        payroll.emergencyBonus += nightShiftBonus;
        
        // Calculate final salary
        payroll.calculateFinalSalary();
        
        return payroll;
    }

    // Calculate individual nurse salary
    calculateNurseSalary(nurse) {
        const payroll = new Payroll({
            staffID: nurse.nurseID,
            staffType: 'Nurse',
            name: nurse.name,
            hourlyRate: nurse.salaryPerHour,
            overtimeRate: nurse.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER,
            overtimeHours: nurse.overtimeHours
        });
        
        // Calculate base hours (excluding overtime)
        payroll.baseHours = Math.max(0, nurse.totalWorkedHours - nurse.overtimeHours);
        
        // Calculate emergency bonus (half of surgeon bonus)
        payroll.emergencyBonus = this.calculateEmergencyBonus(nurse, CONSTANTS.EMERGENCY_BONUS_NURSE);
        
        // Calculate night shift bonus
        const nightShiftBonus = this.calculateNightShiftBonus(nurse);
        payroll.emergencyBonus += nightShiftBonus;
        
        // Calculate final salary
        payroll.calculateFinalSalary();
        
        return payroll;
    }

    // Calculate emergency bonus for staff
    calculateEmergencyBonus(staff, bonusRate) {
        let emergencyCount = 0;
        
        // Count emergency surgeries assigned to this staff
        for (const surgery of this.hospital.surgeries) {
            if (surgery.surgeryType === SurgeryType.EMERGENCY && surgery.isScheduled) {
                if (staff.constructor.name === 'Surgeon') {
                    if (surgery.assignedSurgeonID === staff.surgeonID) {
                        emergencyCount++;
                    }
                } else if (staff.constructor.name === 'Nurse') {
                    if (surgery.assignedNurses.includes(staff.nurseID)) {
                        emergencyCount++;
                    }
                }
            }
        }
        
        return emergencyCount * bonusRate;
    }

    // Calculate night shift bonus for staff
    calculateNightShiftBonus(staff) {
        let nightShiftHours = 0;
        
        if (staff.constructor.name === 'Surgeon') {
            // Calculate night shift hours for surgeon
            for (const surgery of this.hospital.surgeries) {
                if (surgery.isScheduled && surgery.assignedSurgeonID === staff.surgeonID) {
                    nightShiftHours += this.calculateNightShiftHoursForSurgery(surgery);
                }
            }
        } else if (staff.constructor.name === 'Nurse') {
            // Calculate night shift hours for nurse
            for (const surgery of this.hospital.surgeries) {
                if (surgery.isScheduled && surgery.assignedNurses.includes(staff.nurseID)) {
                    nightShiftHours += this.calculateNightShiftHoursForSurgery(surgery);
                }
            }
        }
        
        return nightShiftHours * staff.salaryPerHour * this.nightShiftBonusRate;
    }

    // Calculate night shift hours for a surgery
    calculateNightShiftHoursForSurgery(surgery) {
        if (!surgery.isScheduled || surgery.startSlot < 0) return 0;
        
        const startHour = 8 + (surgery.startSlot * CONSTANTS.SLOT_DURATION) / 60;
        const durationHours = surgery.estimatedDuration / 60;
        const endHour = startHour + durationHours;
        
        let nightShiftHours = 0;
        
        // Check if surgery overlaps with night shift hours
        if (startHour >= this.nightShiftStartHour || endHour <= this.nightShiftEndHour) {
            // Surgery entirely in night shift
            nightShiftHours = durationHours;
        } else if (startHour < this.nightShiftStartHour && endHour > this.nightShiftStartHour) {
            // Surgery partially in night shift
            nightShiftHours = endHour - this.nightShiftStartHour;
        } else if (startHour < this.nightShiftEndHour && endHour > this.nightShiftEndHour) {
            // Surgery spans midnight
            nightShiftHours = this.nightShiftEndHour - startHour;
        }
        
        return Math.max(0, nightShiftHours);
    }

    // Get payroll statistics
    getPayrollStatistics() {
        if (this.hospital.payrolls.length === 0) {
            return {
                totalStaff: 0,
                totalCost: 0,
                averageSalary: 0,
                totalOvertime: 0,
                totalEmergencyBonus: 0,
                staffBreakdown: {}
            };
        }
        
        const stats = {
            totalStaff: this.hospital.payrolls.length,
            totalCost: 0,
            totalBasePay: 0,
            totalOvertimePay: 0,
            totalEmergencyBonus: 0,
            totalOvertimeHours: 0,
            surgeonCount: 0,
            nurseCount: 0,
            staffBreakdown: {
                surgeons: { count: 0, totalCost: 0, averageSalary: 0 },
                nurses: { count: 0, totalCost: 0, averageSalary: 0 }
            }
        };
        
        for (const payroll of this.hospital.payrolls) {
            stats.totalCost += payroll.finalSalary;
            stats.totalBasePay += payroll.baseHours * payroll.hourlyRate;
            stats.totalOvertimePay += payroll.overtimeHours * payroll.overtimeRate;
            stats.totalEmergencyBonus += payroll.emergencyBonus;
            stats.totalOvertimeHours += payroll.overtimeHours;
            
            if (payroll.staffType === 'Surgeon') {
                stats.surgeonCount++;
                stats.staffBreakdown.surgeons.count++;
                stats.staffBreakdown.surgeons.totalCost += payroll.finalSalary;
            } else if (payroll.staffType === 'Nurse') {
                stats.nurseCount++;
                stats.staffBreakdown.nurses.count++;
                stats.staffBreakdown.nurses.totalCost += payroll.finalSalary;
            }
        }
        
        // Calculate averages
        stats.averageSalary = stats.totalCost / stats.totalStaff;
        stats.staffBreakdown.surgeons.averageSalary = 
            stats.staffBreakdown.surgeons.count > 0 ? 
            stats.staffBreakdown.surgeons.totalCost / stats.staffBreakdown.surgeons.count : 0;
        stats.staffBreakdown.nurses.averageSalary = 
            stats.staffBreakdown.nurses.count > 0 ? 
            stats.staffBreakdown.nurses.totalCost / stats.staffBreakdown.nurses.count : 0;
        
        return stats;
    }

    // Get detailed payroll breakdown
    getPayrollBreakdown() {
        const breakdown = {
            byStaffType: {
                surgeons: [],
                nurses: []
            },
            bySalaryRange: {
                low: [],      // < 1000
                medium: [],   // 1000-5000
                high: [],     // > 5000
            },
            byOvertime: {
                noOvertime: [],
                withOvertime: []
            },
            topEarners: []
        };
        
        // Sort payrolls by final salary
        const sortedPayrolls = [...this.hospital.payrolls].sort((a, b) => b.finalSalary - a.finalSalary);
        
        for (const payroll of sortedPayrolls) {
            // Group by staff type
            if (payroll.staffType === 'Surgeon') {
                breakdown.byStaffType.surgeons.push(payroll);
            } else {
                breakdown.byStaffType.nurses.push(payroll);
            }
            
            // Group by salary range
            if (payroll.finalSalary < 1000) {
                breakdown.bySalaryRange.low.push(payroll);
            } else if (payroll.finalSalary <= 5000) {
                breakdown.bySalaryRange.medium.push(payroll);
            } else {
                breakdown.bySalaryRange.high.push(payroll);
            }
            
            // Group by overtime
            if (payroll.overtimeHours > 0) {
                breakdown.byOvertime.withOvertime.push(payroll);
            } else {
                breakdown.byOvertime.noOvertime.push(payroll);
            }
        }
        
        // Top earners (top 5)
        breakdown.topEarners = sortedPayrolls.slice(0, 5);
        
        return breakdown;
    }

    // Calculate cost per surgery
    getCostPerSurgery() {
        const costPerSurgery = [];
        
        for (const surgery of this.hospital.surgeries) {
            if (!surgery.isScheduled) continue;
            
            let surgeryCost = 0;
            
            // Add surgeon cost for this surgery
            const surgeon = this.hospital.getSurgeon(surgery.assignedSurgeonID);
            if (surgeon) {
                const hours = surgery.estimatedDuration / 60;
                const surgeonCost = hours * surgeon.salaryPerHour;
                
                // Add overtime if applicable
                const overtimeRate = hours > surgeon.maxHoursPerDay ? 
                    (hours - surgeon.maxHoursPerDay) * surgeon.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER : 0;
                
                surgeryCost += surgeonCost + overtimeRate;
                
                // Add emergency bonus
                if (surgery.surgeryType === SurgeryType.EMERGENCY) {
                    surgeryCost += CONSTANTS.EMERGENCY_BONUS;
                }
            }
            
            // Add nurse costs for this surgery
            for (const nurseID of surgery.assignedNurses) {
                const nurse = this.hospital.getNurse(nurseID);
                if (nurse) {
                    const hours = surgery.estimatedDuration / 60;
                    const nurseCost = hours * nurse.salaryPerHour;
                    
                    // Add overtime if applicable
                    const overtimeRate = hours > nurse.maxDutyHoursPerDay ? 
                        (hours - nurse.maxDutyHoursPerDay) * nurse.salaryPerHour * CONSTANTS.OVERTIME_MULTIPLIER : 0;
                    
                    surgeryCost += nurseCost + overtimeRate;
                    
                    // Add emergency bonus
                    if (surgery.surgeryType === SurgeryType.EMERGENCY) {
                        surgeryCost += CONSTANTS.EMERGENCY_BONUS_NURSE;
                    }
                }
            }
            
            costPerSurgery.push({
                surgeryID: surgery.surgeryID,
                surgeryType: Utils.surgeryTypeName(surgery.surgeryType),
                patientID: surgery.patientID,
                cost: surgeryCost,
                duration: surgery.estimatedDuration,
                costPerMinute: surgeryCost / surgery.estimatedDuration
            });
        }
        
        return costPerSurgery;
    }

    // Generate payroll report
    generatePayrollReport() {
        const stats = this.getPayrollStatistics();
        const breakdown = this.getPayrollBreakdown();
        const costPerSurgery = this.getCostPerSurgery();
        
        return {
            summary: stats,
            breakdown: breakdown,
            costPerSurgery: costPerSurgery,
            timestamp: new Date().toISOString(),
            log: this.payrollLog
        };
    }

    // Export payroll data
    exportPayrollData() {
        const report = this.generatePayrollReport();
        
        // Convert to CSV format for export
        const csvData = this.convertToCSV(report);
        
        return {
            report: report,
            csvData: csvData,
            filename: `payroll_report_${new Date().toISOString().split('T')[0]}.csv`
        };
    }

    // Convert payroll data to CSV
    convertToCSV(report) {
        let csv = 'Staff ID,Type,Name,Base Hours,Hourly Rate,Overtime Hours,Overtime Rate,Emergency Bonus,Final Salary\n';
        
        for (const payroll of this.hospital.payrolls) {
            csv += `${payroll.staffID},${payroll.staffType},"${payroll.name}",${payroll.baseHours.toFixed(2)},${payroll.hourlyRate.toFixed(2)},${payroll.overtimeHours.toFixed(2)},${payroll.overtimeRate.toFixed(2)},${payroll.emergencyBonus.toFixed(2)},${payroll.finalSalary.toFixed(2)}\n`;
        }
        
        return csv;
    }

    // Validate payroll calculations
    validatePayroll() {
        const issues = [];
        
        for (const payroll of this.hospital.payrolls) {
            // Check for negative values
            if (payroll.baseHours < 0) {
                issues.push({
                    type: 'negative_base_hours',
                    staff: payroll.name,
                    value: payroll.baseHours
                });
            }
            
            if (payroll.overtimeHours < 0) {
                issues.push({
                    type: 'negative_overtime_hours',
                    staff: payroll.name,
                    value: payroll.overtimeHours
                });
            }
            
            if (payroll.finalSalary < 0) {
                issues.push({
                    type: 'negative_salary',
                    staff: payroll.name,
                    value: payroll.finalSalary
                });
            }
            
            // Check for unrealistic overtime
            if (payroll.overtimeHours > 8) {
                issues.push({
                    type: 'excessive_overtime',
                    staff: payroll.name,
                    overtimeHours: payroll.overtimeHours
                });
            }
            
            // Check salary calculation consistency
            const expectedSalary = (payroll.baseHours * payroll.hourlyRate) + 
                                 (payroll.overtimeHours * payroll.overtimeRate) + 
                                 payroll.emergencyBonus;
            
            if (Math.abs(payroll.finalSalary - expectedSalary) > 0.01) {
                issues.push({
                    type: 'salary_calculation_error',
                    staff: payroll.name,
                    expected: expectedSalary,
                    actual: payroll.finalSalary
                });
            }
        }
        
        return issues;
    }

    // Log payroll messages
    logMessage(message) {
        this.payrollLog.push({
            timestamp: new Date().toLocaleTimeString(),
            message: message
        });
    }

    // Clear payroll log
    clearLog() {
        this.payrollLog = [];
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PayrollCalculator;
}
