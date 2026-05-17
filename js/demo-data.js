// Hospital OT Scheduling System - Demo Data Loader

class DemoDataLoader {
    constructor(hospitalSystem) {
        this.hospital = hospitalSystem;
    }

    // Load complete demo dataset
    loadDemoData() {
        this.clearExistingData();
        
        // Load OTs
        this.loadDemoOTs();
        
        // Load Surgeons
        this.loadDemoSurgeons();
        
        // Load Nurses
        this.loadDemoNurses();
        
        
        console.log('Demo data loaded successfully');
        return {
            ots: this.hospital.ots.length,
            surgeons: this.hospital.surgeons.length,
            nurses: this.hospital.nurses.length,
            surgeries: this.hospital.surgeries.length
        };
    }

    // Clear existing data
    clearExistingData() {
        this.hospital.clearAll();
    }

    // Load demo OTs
    loadDemoOTs() {
        const demoOTs = [
            { equipmentType: EquipmentType.NEURO, maxSurgeriesPerDay: 4, maintenanceStatus: MaintenanceStatus.ACTIVE, dailyAvailHours: 12 },
            { equipmentType: EquipmentType.CARDIAC, maxSurgeriesPerDay: 3, maintenanceStatus: MaintenanceStatus.ACTIVE, dailyAvailHours: 12 },
            { equipmentType: EquipmentType.ORTHO, maxSurgeriesPerDay: 4, maintenanceStatus: MaintenanceStatus.ACTIVE, dailyAvailHours: 12 },
            { equipmentType: EquipmentType.GENERAL, maxSurgeriesPerDay: 4, maintenanceStatus: MaintenanceStatus.ACTIVE, dailyAvailHours: 12 },
            { equipmentType: EquipmentType.GENERAL, maxSurgeriesPerDay: 3, maintenanceStatus: MaintenanceStatus.MAINTENANCE, dailyAvailHours: 12 }
        ];
        demoOTs.forEach(otData => { this.hospital.addOT(otData); });
    }

    // Load demo surgeons
    loadDemoSurgeons() {
        const demoSurgeons = [
            { name: "Dr. Rajan Sharma", specialization: "Neurosurgery", maxHoursPerDay: 10, salaryPerHour: 1200.0 },
            { name: "Dr. Priya Nair", specialization: "Cardiac Surgery", maxHoursPerDay: 10, salaryPerHour: 1000.0 },
            { name: "Dr. Amit Kumar", specialization: "Orthopedic Surgery", maxHoursPerDay: 10, salaryPerHour: 900.0 },
            { name: "Dr. Sunita Reddy", specialization: "General Surgery", maxHoursPerDay: 10, salaryPerHour: 800.0 },
            { name: "Dr. Vikram Singh", specialization: "General Surgery", maxHoursPerDay: 10, salaryPerHour: 750.0 },
            { name: "Dr. Meera Patel", specialization: "Neurosurgery", maxHoursPerDay: 8, salaryPerHour: 1100.0 }
        ];
        demoSurgeons.forEach(surgeonData => { this.hospital.addSurgeon(surgeonData); });
    }

    // Load demo nurses
    loadDemoNurses() {
        const demoNurses = [
            { name: "Nurse Alice Johnson", qualificationLevel: 2, specialization: "General", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 200.0 },
            { name: "Nurse Bob Williams", qualificationLevel: 3, specialization: "Cardiac", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 220.0 },
            { name: "Nurse Carol Davis", qualificationLevel: 1, specialization: "General", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 180.0 },
            { name: "Nurse David Miller", qualificationLevel: 2, specialization: "Neuro", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 210.0 },
            { name: "Nurse Emma Wilson", qualificationLevel: 3, specialization: "Ortho", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 230.0 },
            { name: "Nurse Frank Brown", qualificationLevel: 2, specialization: "General", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 190.0 },
            { name: "Nurse Grace Lee", qualificationLevel: 1, specialization: "Cardiac", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 185.0 },
            { name: "Nurse Henry Taylor", qualificationLevel: 2, specialization: "General", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 195.0 },
            { name: "Nurse Ivy Martinez", qualificationLevel: 3, specialization: "ICU", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 240.0 },
            { name: "Nurse Jack Anderson", qualificationLevel: 2, specialization: "Emergency", maxDutyHoursPerDay: 10, shiftTiming: "08:00-20:00", salaryPerHour: 205.0 }
        ];
        demoNurses.forEach(nurseData => { this.hospital.addNurse(nurseData); });
    }

    // Load demo surgeries (15 surgeries across all OT types)
    loadDemoSurgeries() {
        const demoSurgeries = [
            // OT-1 Neuro surgeries
            { patientID: 101, surgeryType: SurgeryType.EMERGENCY, assignedSurgeonID: 1, requiredNurses: 2, estimatedDuration: 90, recoveryTime: 60, equipmentType: EquipmentType.NEURO },
            { patientID: 102, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 1, requiredNurses: 2, estimatedDuration: 120, recoveryTime: 60, equipmentType: EquipmentType.NEURO },
            { patientID: 103, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 6, requiredNurses: 1, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.NEURO },
            // OT-2 Cardiac surgeries
            { patientID: 104, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 2, requiredNurses: 2, estimatedDuration: 150, recoveryTime: 60, equipmentType: EquipmentType.CARDIAC },
            // OT-3 Ortho surgeries
            { patientID: 105, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 3, requiredNurses: 2, estimatedDuration: 120, recoveryTime: 60, equipmentType: EquipmentType.ORTHO },
            { patientID: 106, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 3, requiredNurses: 2, estimatedDuration: 90, recoveryTime: 45, equipmentType: EquipmentType.ORTHO },
            { patientID: 107, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 3, requiredNurses: 1, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.ORTHO },
            { patientID: 108, surgeryType: SurgeryType.EMERGENCY, assignedSurgeonID: 3, requiredNurses: 2, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.ORTHO },
            // OT-4 General surgeries (OT-1 is also general but mapped to Neuro equip)
            { patientID: 109, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 4, requiredNurses: 1, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.GENERAL },
            { patientID: 110, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 4, requiredNurses: 2, estimatedDuration: 90, recoveryTime: 45, equipmentType: EquipmentType.GENERAL },
            { patientID: 111, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 5, requiredNurses: 1, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.GENERAL },
            { patientID: 112, surgeryType: SurgeryType.MAJOR, assignedSurgeonID: 5, requiredNurses: 2, estimatedDuration: 90, recoveryTime: 45, equipmentType: EquipmentType.GENERAL },
            // Extra cardiac
            { patientID: 113, surgeryType: SurgeryType.EMERGENCY, assignedSurgeonID: 2, requiredNurses: 2, estimatedDuration: 60, recoveryTime: 30, equipmentType: EquipmentType.CARDIAC },
            // Extra general
            { patientID: 114, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 4, requiredNurses: 1, estimatedDuration: 45, recoveryTime: 30, equipmentType: EquipmentType.GENERAL },
            { patientID: 115, surgeryType: SurgeryType.MINOR, assignedSurgeonID: 5, requiredNurses: 1, estimatedDuration: 45, recoveryTime: 30, equipmentType: EquipmentType.GENERAL },
        ];
        demoSurgeries.forEach(surgeryData => { this.hospital.addSurgery(surgeryData); });
    }

    // Load minimal demo data (for quick testing)
    loadMinimalDemoData() {
        this.clearExistingData();
        
        // 2 OTs
        this.hospital.addOT({
            equipmentType: EquipmentType.GENERAL,
            maxSurgeriesPerDay: 4,
            maintenanceStatus: MaintenanceStatus.ACTIVE,
            dailyAvailHours: 8
        });
        
        this.hospital.addOT({
            equipmentType: EquipmentType.CARDIAC,
            maxSurgeriesPerDay: 3,
            maintenanceStatus: MaintenanceStatus.ACTIVE,
            dailyAvailHours: 8
        });
        
        // 2 Surgeons
        this.hospital.addSurgeon({
            name: "Dr. Rajan",
            specialization: "General",
            maxHoursPerDay: 8,
            salaryPerHour: 800.0
        });
        
        this.hospital.addSurgeon({
            name: "Dr. Priya",
            specialization: "Cardiac",
            maxHoursPerDay: 8,
            salaryPerHour: 1000.0
        });
        
        // 3 Nurses
        this.hospital.addNurse({
            name: "Nurse_A",
            qualificationLevel: 2,
            specialization: "General",
            maxDutyHoursPerDay: 8,
            shiftTiming: "08:00-16:00",
            salaryPerHour: 200.0
        });
        
        this.hospital.addNurse({
            name: "Nurse_B",
            qualificationLevel: 2,
            specialization: "Cardiac",
            maxDutyHoursPerDay: 8,
            shiftTiming: "08:00-16:00",
            salaryPerHour: 220.0
        });
        
        this.hospital.addNurse({
            name: "Nurse_C",
            qualificationLevel: 1,
            specialization: "General",
            maxDutyHoursPerDay: 8,
            shiftTiming: "08:00-16:00",
            salaryPerHour: 180.0
        });
        
        // 4 Surgeries
        this.hospital.addSurgery({
            patientID: 101,
            surgeryType: SurgeryType.MINOR,
            assignedSurgeonID: 1,
            requiredNurses: 1,
            estimatedDuration: 60,
            recoveryTime: 30,
            equipmentType: EquipmentType.GENERAL
        });
        
        this.hospital.addSurgery({
            patientID: 102,
            surgeryType: SurgeryType.MAJOR,
            assignedSurgeonID: 1,
            requiredNurses: 2,
            estimatedDuration: 90,
            recoveryTime: 60,
            equipmentType: EquipmentType.GENERAL
        });
        
        this.hospital.addSurgery({
            patientID: 103,
            surgeryType: SurgeryType.EMERGENCY,
            assignedSurgeonID: 2,
            requiredNurses: 1,
            estimatedDuration: 45,
            recoveryTime: 30,
            equipmentType: EquipmentType.CARDIAC
        });
        
        this.hospital.addSurgery({
            patientID: 104,
            surgeryType: SurgeryType.MINOR,
            assignedSurgeonID: 2,
            requiredNurses: 1,
            estimatedDuration: 30,
            recoveryTime: 20,
            equipmentType: EquipmentType.CARDIAC
        });
        
        console.log('Minimal demo data loaded');
    }

    // Load stress test data
    loadStressTestData() {
        this.clearExistingData();
        
        // Maximum OTs
        for (let i = 0; i < CONSTANTS.MAX_OTS; i++) {
            this.hospital.addOT({
                equipmentType: i % 4,
                maxSurgeriesPerDay: 4,
                maintenanceStatus: MaintenanceStatus.ACTIVE,
                dailyAvailHours: 8
            });
        }
        
        // Maximum Surgeons
        for (let i = 0; i < CONSTANTS.MAX_SURGEONS; i++) {
            const specializations = ["General", "Cardiac", "Neuro", "Ortho"];
            this.hospital.addSurgeon({
                name: `Dr. Surgeon${i + 1}`,
                specialization: specializations[i % specializations.length],
                maxHoursPerDay: 8,
                salaryPerHour: 800 + (i * 100)
            });
        }
        
        // Maximum Nurses
        for (let i = 0; i < CONSTANTS.MAX_NURSES; i++) {
            const specializations = ["General", "Cardiac", "Neuro", "Ortho", "ICU"];
            this.hospital.addNurse({
                name: `Nurse${i + 1}`,
                qualificationLevel: (i % 3) + 1,
                specialization: specializations[i % specializations.length],
                maxDutyHoursPerDay: 8,
                shiftTiming: "08:00-16:00",
                salaryPerHour: 180 + (i * 20)
            });
        }
        
        // Maximum Surgeries (mix of types)
        for (let i = 0; i < CONSTANTS.MAX_SURGERIES; i++) {
            const surgeryType = i % 3;
            const equipmentType = i % 4;
            const surgeonID = (i % CONSTANTS.MAX_SURGEONS) + 1;
            
            this.hospital.addSurgery({
                patientID: 1000 + i,
                surgeryType: surgeryType,
                assignedSurgeonID: surgeonID,
                requiredNurses: surgeryType === SurgeryType.EMERGENCY ? 2 : (surgeryType === SurgeryType.MAJOR ? 2 : 1),
                estimatedDuration: surgeryType === SurgeryType.EMERGENCY ? 45 : (surgeryType === SurgeryType.MAJOR ? 90 : 60),
                recoveryTime: surgeryType === SurgeryType.EMERGENCY ? 30 : (surgeryType === SurgeryType.MAJOR ? 60 : 20),
                equipmentType: equipmentType
            });
        }
        
        console.log('Stress test data loaded');
    }

    // Load emergency scenario data
    loadEmergencyScenarioData() {
        this.loadMinimalDemoData();
        
        // Add some scheduled surgeries first
        const scheduler = new SchedulingEngine(this.hospital);
        scheduler.generateSchedule();
        
        console.log('Emergency scenario data loaded');
        return {
            message: "Emergency scenario ready. Use Emergency tab to add emergency surgeries."
        };
    }

    // Get demo data summary
    getDemoDataSummary() {
        return {
            ots: this.hospital.ots.length,
            surgeons: this.hospital.surgeons.length,
            nurses: this.hospital.nurses.length,
            surgeries: this.hospital.surgeries.length,
            emergencySurgeries: this.hospital.surgeries.filter(s => s.surgeryType === SurgeryType.EMERGENCY).length,
            majorSurgeries: this.hospital.surgeries.filter(s => s.surgeryType === SurgeryType.MAJOR).length,
            minorSurgeries: this.hospital.surgeries.filter(s => s.surgeryType === SurgeryType.MINOR).length
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DemoDataLoader;
}
