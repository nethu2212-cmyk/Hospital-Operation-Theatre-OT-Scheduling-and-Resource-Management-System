/*
 * ============================================================
 *   Hospital Operation Theatre (OT) Scheduling &
 *   Resource Management System  –  Enhanced Backend Implementation
 * ============================================================
 */

#include "hospital_system.h"
#include <math.h>

/* ──────────────────────────────────────────
   GLOBAL DATA INITIALIZATION
────────────────────────────────────────── */
Surgery    surgeries[MAX_SURGERIES];
OT         ots[MAX_OTS];
Surgeon    surgeons[MAX_SURGEONS];
Nurse      nurses[MAX_NURSES];
Maintenance maintenance[MAX_OTS];
Payroll    payrolls[MAX_SURGEONS + MAX_NURSES];

int numSurgeries = 0;
int numOTs = 0;
int numSurgeons = 0;
int numNurses = 0;
int numPayrolls = 0;

/* ──────────────────────────────────────────
   UTILITY FUNCTIONS
────────────────────────────────────────── */

const char *surgeryTypeName(int type) {
    switch(type) {
        case TYPE_EMERGENCY: return "Emergency";
        case TYPE_MAJOR:     return "Major";
        case TYPE_MINOR:     return "Minor";
        default:             return "Unknown";
    }
}

const char *equipName(int equip) {
    switch(equip) {
        case EQUIP_GENERAL: return "General";
        case EQUIP_CARDIAC: return "Cardiac";
        case EQUIP_NEURO:   return "Neuro";
        case EQUIP_ORTHO:   return "Ortho";
        default:            return "Unknown";
    }
}

void slotToTime(int slot, char *buf, int bufSize) {
    int totalMin = 8 * 60 + slot * SLOT_DURATION;
    int hours = totalMin / 60;
    int minutes = totalMin % 60;
    snprintf(buf, bufSize, "%02d:%02d", hours, minutes);
}

int slotsNeeded(int durationMin) {
    return (durationMin + SLOT_DURATION - 1) / SLOT_DURATION;
}

int timeToSlot(const char *timeStr) {
    int hours, minutes;
    if (sscanf(timeStr, "%d:%d", &hours, &minutes) == 2) {
        int totalMin = (hours - 8) * 60 + minutes;
        if (totalMin < 0) totalMin = 0;
        return totalMin / SLOT_DURATION;
    }
    return 0;
}

bool isInNightShift(int startSlot, int durationSlots) {
    int startHour = 8 + (startSlot * SLOT_DURATION) / 60;
    int endHour = startHour + (durationSlots * SLOT_DURATION) / 60;
    
    // Check if surgery overlaps with night shift hours (18:00-06:00)
    return (startHour >= NIGHT_SHIFT_START || startHour < NIGHT_SHIFT_END ||
            endHour > NIGHT_SHIFT_START || endHour <= NIGHT_SHIFT_END);
}

void getCurrentDateTime(char *buf, int bufSize) {
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    strftime(buf, bufSize, "%Y-%m-%d %H:%M:%S", tm_info);
}

/* ──────────────────────────────────────────
   INPUT VALIDATION FUNCTIONS
────────────────────────────────────────── */

bool validateSurgeryData(Surgery *s) {
    if (s->patientID <= 0) return false;
    if (s->surgeryType < TYPE_EMERGENCY || s->surgeryType > TYPE_MINOR) return false;
    if (s->assignedSurgeonID <= 0) return false;
    if (s->requiredNurses < 1 || s->requiredNurses > 5) return false;
    if (s->estimatedDuration < 15 || s->estimatedDuration > 480) return false;
    if (s->recoveryTime < 0 || s->recoveryTime > 240) return false;
    if (s->equipmentType < EQUIP_GENERAL || s->equipmentType > EQUIP_ORTHO) return false;
    return true;
}

bool validateOTData(OT *ot) {
    if (ot->equipmentType < EQUIP_GENERAL || ot->equipmentType > EQUIP_ORTHO) return false;
    if (ot->maxSurgeriesPerDay < 1 || ot->maxSurgeriesPerDay > 10) return false;
    if (ot->dailyAvailHours < 1 || ot->dailyAvailHours > 24) return false;
    return true;
}

bool validateSurgeonData(Surgeon *sg) {
    if (strlen(sg->name) == 0) return false;
    if (strlen(sg->specialization) == 0) return false;
    if (sg->maxHoursPerDay < 1 || sg->maxHoursPerDay > 24) return false;
    if (sg->salaryPerHour < 0) return false;
    return true;
}

bool validateNurseData(Nurse *n) {
    if (strlen(n->name) == 0) return false;
    if (n->qualificationLevel < QUAL_LEVEL_1 || n->qualificationLevel > QUAL_LEVEL_3) return false;
    if (n->maxDutyHoursPerDay < 1 || n->maxDutyHoursPerDay > 24) return false;
    if (n->shiftStartHour < 0 || n->shiftStartHour > 23) return false;
    if (n->shiftEndHour < 0 || n->shiftEndHour > 23) return false;
    if (n->salaryPerHour < 0) return false;
    return true;
}

bool isValidTimeSlot(int slot) {
    return slot >= 0 && slot < MAX_TIME_SLOTS;
}

bool isValidHour(int hour) {
    return hour >= 0 && hour <= 23;
}

/* ──────────────────────────────────────────
   ENHANCED DATA MANAGEMENT
────────────────────────────────────────── */

void initializeSystem(void) {
    clearAllData();
    
    // Initialize all arrays
    for (int i = 0; i < MAX_OTS; i++) {
        ots[i].otID = 0;
        ots[i].equipmentHealth = 100;
        ots[i].totalUsageHours = 0;
        ots[i].maintenanceStatus = STATUS_ACTIVE;
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            ots[i].timeSlots[j] = -1;
        }
    }
    
    for (int i = 0; i < MAX_SURGEONS; i++) {
        surgeons[i].surgeonID = 0;
        surgeons[i].isActive = false;
        surgeons[i].totalWorkedHours = 0;
        surgeons[i].overtimeHours = 0;
        surgeons[i].emergencyCount = 0;
        surgeons[i].nightShiftHours = 0;
    }
    
    for (int i = 0; i < MAX_NURSES; i++) {
        nurses[i].nurseID = 0;
        nurses[i].isActive = false;
        nurses[i].totalWorkedHours = 0;
        nurses[i].overtimeHours = 0;
        nurses[i].emergencyCount = 0;
        nurses[i].nightShiftHours = 0;
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            nurses[i].busySlots[j] = 0;
        }
    }
}

void clearAllData(void) {
    numSurgeries = 0;
    numOTs = 0;
    numSurgeons = 0;
    numNurses = 0;
    numPayrolls = 0;
    
    memset(surgeries, 0, sizeof(surgeries));
    memset(ots, 0, sizeof(ots));
    memset(surgeons, 0, sizeof(surgeons));
    memset(nurses, 0, sizeof(nurses));
    memset(maintenance, 0, sizeof(maintenance));
    memset(payrolls, 0, sizeof(payrolls));
}

int addSurgery(Surgery *s) {
    if (numSurgeries >= MAX_SURGERIES) return -1;
    if (!validateSurgeryData(s)) return -1;
    
    s->surgeryID = numSurgeries + 1;
    s->isScheduled = 0;
    s->assignedOT = -1;
    s->startSlot = -1;
    s->nurseCount = 0;
    s->createdTime = time(NULL);
    
    surgeries[numSurgeries] = *s;
    return numSurgeries++;
}

int addOT(OT *ot) {
    if (numOTs >= MAX_OTS) return -1;
    if (!validateOTData(ot)) return -1;
    
    ot->otID = numOTs + 1;
    ot->surgeryCount = 0;
    ot->equipmentHealth = 100;
    ot->totalUsageHours = 0;
    ot->lastMaintenanceDate = time(NULL);
    
    // Initialize time slots
    for (int i = 0; i < MAX_TIME_SLOTS; i++) {
        ot->timeSlots[i] = -1;
    }
    
    ots[numOTs] = *ot;
    return numOTs++;
}

int addSurgeon(Surgeon *sg) {
    if (numSurgeons >= MAX_SURGEONS) return -1;
    if (!validateSurgeonData(sg)) return -1;
    
    sg->surgeonID = numSurgeons + 1;
    sg->assignedCount = 0;
    sg->totalWorkedHours = 0;
    sg->overtimeHours = 0;
    sg->emergencyCount = 0;
    sg->nightShiftHours = 0;
    sg->isActive = true;
    
    surgeons[numSurgeons] = *sg;
    return numSurgeons++;
}

int addNurse(Nurse *n) {
    if (numNurses >= MAX_NURSES) return -1;
    if (!validateNurseData(n)) return -1;
    
    n->nurseID = numNurses + 1;
    n->assignedCount = 0;
    n->totalWorkedHours = 0;
    n->overtimeHours = 0;
    n->emergencyCount = 0;
    n->nightShiftHours = 0;
    n->isActive = true;
    
    // Initialize busy slots
    for (int i = 0; i < MAX_TIME_SLOTS; i++) {
        n->busySlots[i] = 0;
    }
    
    nurses[numNurses] = *n;
    return numNurses++;
}

/* ──────────────────────────────────────────
   ENHANCED SCHEDULING ALGORITHM
────────────────────────────────────────── */

void generateSchedule(void) {
    // Clear existing schedules
    for (int i = 0; i < numOTs; i++) {
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            if (ots[i].timeSlots[j] > 0) {
                // Free nurses assigned to this surgery
                int surgeryID = ots[i].timeSlots[j];
                Surgery *s = &surgeries[surgeryID - 1];
                for (int n = 0; n < s->nurseCount; n++) {
                    freeNurseSlots(s->assignedNurses[n], s->startSlot, slotsNeeded(s->estimatedDuration));
                }
            }
            ots[i].timeSlots[j] = -1;
        }
        ots[i].surgeryCount = 0;
    }
    
    // Reset surgery assignments
    for (int i = 0; i < numSurgeries; i++) {
        surgeries[i].isScheduled = 0;
        surgeries[i].assignedOT = -1;
        surgeries[i].startSlot = -1;
        surgeries[i].nurseCount = 0;
        memset(surgeries[i].assignedNurses, 0, sizeof(surgeries[i].assignedNurses));
    }
    
    // Reset surgeon assignments
    for (int i = 0; i < numSurgeons; i++) {
        surgeons[i].assignedCount = 0;
        surgeons[i].totalWorkedHours = 0;
        surgeons[i].overtimeHours = 0;
        memset(surgeons[i].assignedSurgeries, 0, sizeof(surgeons[i].assignedSurgeries));
    }
    
    // Reset nurse assignments
    for (int i = 0; i < numNurses; i++) {
        nurses[i].assignedCount = 0;
        nurses[i].totalWorkedHours = 0;
        nurses[i].overtimeHours = 0;
        memset(nurses[i].assignedSurgeries, 0, sizeof(nurses[i].assignedSurgeries));
        memset(nurses[i].busySlots, 0, sizeof(nurses[i].busySlots));
    }
    
    // Build priority order
    int order[MAX_SURGERIES];
    for (int i = 0; i < numSurgeries; i++) order[i] = i;
    sortSurgeriesByPriority(order, numSurgeries);
    
    // Schedule each surgery
    for (int idx = 0; idx < numSurgeries; idx++) {
        int i = order[idx];
        Surgery *s = &surgeries[i];
        if (s->isScheduled) continue;
        
        if (scheduleSurgery(s, -1)) {
            printf("[SCHEDULED] Surgery %d (%s) -> OT %d, Start: %s\n",
                   s->surgeryID, surgeryTypeName(s->surgeryType), 
                   s->assignedOT, 
                   s->startSlot >= 0 ? "Scheduled" : "Failed");
        } else {
            printf("[FAILED] Surgery %d could not be scheduled\n", s->surgeryID);
        }
    }
}

bool scheduleSurgery(Surgery *s, int preferredOT) {
    int slots = slotsNeeded(s->estimatedDuration);
    
    // Try each compatible OT
    for (int oi = 0; oi < numOTs; oi++) {
        if (preferredOT != -1 && oi != preferredOT) continue;
        
        OT *o = &ots[oi];
        
        // Equipment compatibility
        if (o->equipmentType != s->equipmentType) continue;
        if (o->maintenanceStatus == STATUS_MAINT) continue;
        if (o->surgeryCount >= o->maxSurgeriesPerDay) continue;
        
        // Surgeon availability
        int surgIdx = s->assignedSurgeonID - 1;
        if (surgIdx < 0 || surgIdx >= numSurgeons) continue;
        if (!surgeonWithinHours(surgIdx, slots)) continue;
        
        // Find earliest slot window
        for (int startSlot = 0; startSlot + slots <= MAX_TIME_SLOTS; startSlot++) {
            if (!isOTAvailableForSlots(oi, startSlot, slots)) continue;
            if (!isSurgeonFree(s->assignedSurgeonID, startSlot, slots)) continue;
            
            // Try to assign nurses
            if (!assignNursesToSurgery(s, startSlot, slots)) continue;
            
            // All checks passed – book the surgery
            for (int sl = startSlot; sl < startSlot + slots; sl++)
                o->timeSlots[sl] = s->surgeryID;
            
            s->isScheduled = 1;
            s->assignedOT = o->otID;
            s->startSlot = startSlot;
            o->surgeryCount++;
            
            // Update surgeon
            Surgeon *sg = &surgeons[surgIdx];
            float hours = (slots * SLOT_DURATION) / 60.0f;
            sg->assignedSurgeries[sg->assignedCount++] = s->surgeryID;
            sg->totalWorkedHours += hours;
            if (sg->totalWorkedHours > sg->maxHoursPerDay)
                sg->overtimeHours = sg->totalWorkedHours - sg->maxHoursPerDay;
            
            // Track night shift hours
            if (isInNightShift(startSlot, slots)) {
                sg->nightShiftHours += (int)hours;
            }
            
            // Track emergency surgeries
            if (s->surgeryType == TYPE_EMERGENCY) {
                sg->emergencyCount++;
            }
            
            return true;
        }
    }
    
    return false;
}

bool isOTAvailableForSlots(int otIndex, int startSlot, int numSlots) {
    if (otIndex < 0 || otIndex >= numOTs) return false;
    if (!isValidTimeSlot(startSlot) || !isValidTimeSlot(startSlot + numSlots - 1)) return false;
    
    OT *o = &ots[otIndex];
    if (o->maintenanceStatus == STATUS_MAINT) return false;
    
    for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
        if (o->timeSlots[s] != -1) return false;
    }
    return true;
}

bool isSurgeonFree(int surgeonID, int startSlot, int numSlots) {
    if (surgeonID <= 0 || surgeonID > numSurgeons) return false;
    if (!isValidTimeSlot(startSlot) || !isValidTimeSlot(startSlot + numSlots - 1)) return false;
    
    for (int i = 0; i < numOTs; i++) {
        for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
            int sid = ots[i].timeSlots[s];
            if (sid > 0 && surgeries[sid - 1].assignedSurgeonID == surgeonID)
                return false;
        }
    }
    return true;
}

bool surgeonWithinHours(int surgeonIndex, int additionalSlots) {
    if (surgeonIndex < 0 || surgeonIndex >= numSurgeons) return false;
    
    Surgeon *sg = &surgeons[surgeonIndex];
    float additionalHours = (additionalSlots * SLOT_DURATION) / 60.0f;
    return (sg->totalWorkedHours + additionalHours) <= (sg->maxHoursPerDay + 2.0f);
}

bool assignNursesToSurgery(Surgery *surg, int startSlot, int numSlots) {
    int assigned = 0;
    
    for (int i = 0; i < numNurses && assigned < surg->requiredNurses; i++) {
        Nurse *n = &nurses[i];
        if (!n->isActive) continue;
        
        // Check nurse availability
        if (!isNurseAvailable(i, startSlot, numSlots)) continue;
        
        // Check nurse shift timing
        if (!isNurseInShift(i, startSlot, numSlots)) continue;
        
        // Check nurse hours limit
        float addHours = (numSlots * SLOT_DURATION) / 60.0f;
        if (n->totalWorkedHours + addHours > n->maxDutyHoursPerDay + 2.0f) continue;
        
        // Mark nurse as busy
        for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++)
            n->busySlots[s] = 1;
        
        n->assignedSurgeries[n->assignedCount++] = surg->surgeryID;
        n->totalWorkedHours += addHours;
        if (n->totalWorkedHours > n->maxDutyHoursPerDay)
            n->overtimeHours += n->totalWorkedHours - n->maxDutyHoursPerDay;
        
        // Track night shift hours
        if (isInNightShift(startSlot, numSlots)) {
            n->nightShiftHours += (int)addHours;
        }
        
        // Track emergency surgeries
        if (surg->surgeryType == TYPE_EMERGENCY) {
            n->emergencyCount++;
        }
        
        surg->assignedNurses[assigned++] = n->nurseID;
    }
    
    surg->nurseCount = assigned;
    return (assigned >= surg->requiredNurses);
}

bool isNurseAvailable(int nurseID, int startSlot, int numSlots) {
    if (nurseID < 0 || nurseID >= numNurses) return false;
    if (!isValidTimeSlot(startSlot) || !isValidTimeSlot(startSlot + numSlots - 1)) return false;
    
    Nurse *n = &nurses[nurseID];
    if (!n->isActive) return false;
    
    for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
        if (n->busySlots[s]) return false;
    }
    return true;
}

bool isNurseInShift(int nurseID, int startSlot, int numSlots) {
    if (nurseID < 0 || nurseID >= numNurses) return false;
    
    Nurse *n = &nurses[nurseID];
    int surgeryStartHour = 8 + (startSlot * SLOT_DURATION) / 60;
    int surgeryEndHour = surgeryStartHour + (numSlots * SLOT_DURATION) / 60;
    
    // Check if surgery is within nurse's shift
    bool inShift = true;
    
    // Handle shifts that cross midnight
    if (n->shiftStartHour > n->shiftEndHour) {
        // Night shift (e.g., 22:00-06:00)
        inShift = (surgeryStartHour >= n->shiftStartHour || surgeryEndHour <= n->shiftEndHour);
    } else {
        // Normal shift (e.g., 08:00-16:00)
        inShift = (surgeryStartHour >= n->shiftStartHour && surgeryEndHour <= n->shiftEndHour);
    }
    
    return inShift;
}

void freeNurseSlots(int nurseID, int startSlot, int numSlots) {
    if (nurseID <= 0 || nurseID > numNurses) return;
    if (!isValidTimeSlot(startSlot) || !isValidTimeSlot(startSlot + numSlots - 1)) return;
    
    Nurse *n = &nurses[nurseID - 1];
    for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
        n->busySlots[s] = 0;
    }
}

void sortSurgeriesByPriority(int *order, int count) {
    for (int i = 1; i < count; i++) {
        int key = order[i];
        int j = i - 1;
        while (j >= 0 && surgeries[order[j]].priorityLevel > surgeries[key].priorityLevel) {
            order[j + 1] = order[j];
            j--;
        }
        order[j + 1] = key;
    }
}

/* ──────────────────────────────────────────
   ENHANCED EMERGENCY HANDLING
────────────────────────────────────────── */

bool insertEmergencySurgery(Surgery *emergency) {
    if (numSurgeries >= MAX_SURGERIES) return false;
    if (!validateSurgeryData(emergency)) return false;
    
    // Set emergency properties
    emergency->surgeryType = TYPE_EMERGENCY;
    emergency->priorityLevel = 1;
    emergency->createdTime = time(NULL);
    
    // Add to system
    int surgeryIndex = addSurgery(emergency);
    if (surgeryIndex == -1) return false;
    
    Surgery *e = &surgeries[surgeryIndex];
    int slots = slotsNeeded(e->estimatedDuration);
    
    // Look for an OT that can accommodate emergency
    for (int oi = 0; oi < numOTs; oi++) {
        OT *o = &ots[oi];
        if (o->equipmentType != e->equipmentType) continue;
        if (o->maintenanceStatus == STATUS_MAINT) continue;
        
        for (int startSlot = 0; startSlot + slots <= MAX_TIME_SLOTS; startSlot++) {
            if (canPreemptSlots(oi, startSlot, slots, e->assignedSurgeonID)) {
                // Preempt existing surgeries
                Surgery *displaced[MAX_SURGERIES];
                int displacedCount = 0;
                preemptSurgeries(oi, startSlot, slots, displaced, &displacedCount);
                
                // Book emergency surgery
                for (int sl = startSlot; sl < startSlot + slots; sl++)
                    o->timeSlots[sl] = e->surgeryID;
                
                e->isScheduled = 1;
                e->assignedOT = o->otID;
                e->startSlot = startSlot;
                o->surgeryCount++;
                
                // Update surgeon
                int surgIdx = e->assignedSurgeonID - 1;
                if (surgIdx >= 0 && surgIdx < numSurgeons) {
                    Surgeon *sg = &surgeons[surgIdx];
                    float hours = (slots * SLOT_DURATION) / 60.0f;
                    sg->assignedSurgeries[sg->assignedCount++] = e->surgeryID;
                    sg->totalWorkedHours += hours;
                    if (sg->totalWorkedHours > sg->maxHoursPerDay)
                        sg->overtimeHours = sg->totalWorkedHours - sg->maxHoursPerDay;
                    sg->emergencyCount++;
                }
                
                // Reschedule displaced surgeries
                rescheduleDisplacedSurgeries(displaced, displacedCount);
                
                return true;
            }
        }
    }
    
    return false;
}

bool canPreemptSlots(int otIndex, int startSlot, int numSlots, int surgeonID) {
    if (!isOTAvailableForSlots(otIndex, startSlot, numSlots)) {
        // Check if occupied by preemptible surgeries
        for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
            int sid = ots[otIndex].timeSlots[s];
            if (sid == -2) return false; // Maintenance
            if (sid > 0) {
                Surgery *existing = &surgeries[sid - 1];
                if (existing->surgeryType == TYPE_EMERGENCY) return false; // Can't preempt emergency
                if (existing->assignedSurgeonID == surgeonID) return false; // Same surgeon
            }
        }
    }
    
    return isSurgeonFree(surgeonID, startSlot, numSlots);
}

void preemptSurgeries(int otIndex, int startSlot, int numSlots, Surgery *displaced[], int *displacedCount) {
    *displacedCount = 0;
    
    for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
        int sid = ots[otIndex].timeSlots[s];
        if (sid > 0) {
            Surgery *existing = &surgeries[sid - 1];
            
            // Add to displaced list if not already added
            bool alreadyAdded = false;
            for (int i = 0; i < *displacedCount; i++) {
                if (displaced[i]->surgeryID == existing->surgeryID) {
                    alreadyAdded = true;
                    break;
                }
            }
            
            if (!alreadyAdded) {
                displaced[(*displacedCount)++] = existing;
                
                // Free resources
                existing->isScheduled = 0;
                existing->assignedOT = -1;
                existing->startSlot = -1;
                existing->nurseCount = 0;
                
                // Free nurse slots
                for (int n = 0; n < existing->nurseCount; n++) {
                    freeNurseSlots(existing->assignedNurses[n], existing->startSlot, slotsNeeded(existing->estimatedDuration));
                }
                
                memset(existing->assignedNurses, 0, sizeof(existing->assignedNurses));
            }
        }
    }
    
    // Clear the slots
    for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
        ots[otIndex].timeSlots[s] = -1;
    }
    ots[otIndex].surgeryCount = 0;
}

void rescheduleDisplacedSurgeries(Surgery *displaced[], int count) {
    for (int i = 0; i < count; i++) {
        if (!scheduleSurgery(displaced[i], -1)) {
            printf("[FAILED] Could not reschedule displaced Surgery %d\n", displaced[i]->surgeryID);
        }
    }
}

/* ──────────────────────────────────────────
   ENHANCED MAINTENANCE MANAGEMENT
────────────────────────────────────────── */

void scheduleMaintenance(int otIndex, int startSlot, int duration) {
    if (otIndex < 0 || otIndex >= numOTs) return;
    if (!isValidTimeSlot(startSlot)) return;
    
    blockMaintenanceSlots(otIndex, startSlot, duration);
    
    // Update maintenance record
    maintenance[otIndex].otID = ots[otIndex].otID;
    maintenance[otIndex].maintenanceStartSlot = startSlot;
    maintenance[otIndex].maintenanceDurationSlots = duration;
    maintenance[otIndex].isScheduled = true;
    
    getCurrentDateTime(maintenance[otIndex].lastMaintenanceDate, 20);
}

void blockMaintenanceSlots(int otIndex, int startSlot, int durationSlots) {
    if (otIndex < 0 || otIndex >= numOTs) return;
    if (!isValidTimeSlot(startSlot)) return;
    
    OT *o = &ots[otIndex];
    o->maintenanceStatus = STATUS_MAINT;
    
    for (int s = startSlot; s < startSlot + durationSlots && s < MAX_TIME_SLOTS; s++) {
        // Preempt any scheduled surgery
        int sid = o->timeSlots[s];
        if (sid > 0) {
            Surgery *surg = &surgeries[sid - 1];
            surg->isScheduled = 0;
            surg->assignedOT = -1;
            surg->startSlot = -1;
            surg->nurseCount = 0;
            
            // Free nurse slots
            for (int n = 0; n < surg->nurseCount; n++) {
                freeNurseSlots(surg->assignedNurses[n], surg->startSlot, slotsNeeded(surg->estimatedDuration));
            }
        }
        o->timeSlots[s] = -2; // -2 = blocked for maintenance
    }
    
    o->surgeryCount = 0;
}

bool isMaintenanceDue(int otIndex) {
    if (otIndex < 0 || otIndex >= numOTs) return false;
    
    // Check equipment health
    if (ots[otIndex].equipmentHealth < 50) return true;
    
    // Check usage hours (simple heuristic)
    if (ots[otIndex].totalUsageHours > 100) return true;
    
    return false;
}

void degradeEquipmentHealth(int otIndex) {
    if (otIndex < 0 || otIndex >= numOTs) return;
    
    // Degrade health based on usage
    ots[otIndex].equipmentHealth = fmax(0, ots[otIndex].equipmentHealth - 2);
    ots[otIndex].totalUsageHours++;
}

void performMaintenance(int otIndex) {
    if (otIndex < 0 || otIndex >= numOTs) return;
    
    OT *o = &ots[otIndex];
    o->equipmentHealth = 100;
    o->totalUsageHours = 0;
    o->maintenanceStatus = STATUS_ACTIVE;
    o->lastMaintenanceDate = time(NULL);
    
    // Clear maintenance blocks
    for (int i = 0; i < MAX_TIME_SLOTS; i++) {
        if (o->timeSlots[i] == -2) {
            o->timeSlots[i] = -1;
        }
    }
}

void checkAndScheduleMaintenance(void) {
    for (int i = 0; i < numOTs; i++) {
        if (isMaintenanceDue(i)) {
            // Schedule maintenance during least busy time
            int bestSlot = 0;
            int minConflicts = MAX_TIME_SLOTS;
            
            for (int slot = 0; slot < MAX_TIME_SLOTS - 4; slot++) {
                int conflicts = 0;
                for (int s = slot; s < slot + 4 && s < MAX_TIME_SLOTS; s++) {
                    if (ots[i].timeSlots[s] > 0) conflicts++;
                }
                if (conflicts < minConflicts) {
                    minConflicts = conflicts;
                    bestSlot = slot;
                }
            }
            
            scheduleMaintenance(i, bestSlot, 4);
            printf("[MAINTENANCE] Scheduled for OT %d at slot %d\n", ots[i].otID, bestSlot);
        }
    }
}

/* ──────────────────────────────────────────
   ENHANCED PAYROLL CALCULATION
────────────────────────────────────────── */

void calculateSalaries(void) {
    numPayrolls = 0;
    
    // Calculate surgeon salaries
    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        if (!sg->isActive) continue;
        
        Payroll *p = &payrolls[numPayrolls++];
        
        p->staffID = sg->surgeonID;
        strcpy(p->staffType, "Surgeon");
        strcpy(p->name, sg->name);
        p->hourlyRate = sg->salaryPerHour;
        p->overtimeRate = sg->salaryPerHour * OVERTIME_MULTIPLIER;
        p->overtimeHours = sg->overtimeHours;
        
        p->baseHours = sg->totalWorkedHours - sg->overtimeHours;
        if (p->baseHours < 0) p->baseHours = 0;
        
        p->emergencyBonus = calculateEmergencyBonus(sg->surgeonID, "Surgeon");
        p->nightShiftBonus = calculateNightShiftBonus(sg->surgeonID, "Surgeon");
        
        p->finalSalary = (p->baseHours * p->hourlyRate) +
                        (p->overtimeHours * p->overtimeRate) +
                        p->emergencyBonus +
                        p->nightShiftBonus;
        
        p->calculationDate = time(NULL);
    }
    
    // Calculate nurse salaries
    for (int i = 0; i < numNurses; i++) {
        Nurse *n = &nurses[i];
        if (!n->isActive) continue;
        
        Payroll *p = &payrolls[numPayrolls++];
        
        p->staffID = n->nurseID;
        strcpy(p->staffType, "Nurse");
        strcpy(p->name, n->name);
        p->hourlyRate = n->salaryPerHour;
        p->overtimeRate = n->salaryPerHour * OVERTIME_MULTIPLIER;
        p->overtimeHours = n->overtimeHours;
        
        p->baseHours = n->totalWorkedHours - n->overtimeHours;
        if (p->baseHours < 0) p->baseHours = 0;
        
        p->emergencyBonus = calculateEmergencyBonus(n->nurseID, "Nurse");
        p->nightShiftBonus = calculateNightShiftBonus(n->nurseID, "Nurse");
        
        p->finalSalary = (p->baseHours * p->hourlyRate) +
                        (p->overtimeHours * p->overtimeRate) +
                        p->emergencyBonus +
                        p->nightShiftBonus;
        
        p->calculationDate = time(NULL);
    }
}

float calculateEmergencyBonus(int staffID, const char *staffType) {
    int emergencyCount = 0;
    
    if (strcmp(staffType, "Surgeon") == 0) {
        for (int i = 0; i < numSurgeries; i++) {
            if (surgeries[i].surgeryType == TYPE_EMERGENCY && 
                surgeries[i].assignedSurgeonID == staffID &&
                surgeries[i].isScheduled) {
                emergencyCount++;
            }
        }
        return emergencyCount * EMERGENCY_BONUS;
    } else if (strcmp(staffType, "Nurse") == 0) {
        for (int i = 0; i < numSurgeries; i++) {
            if (surgeries[i].surgeryType == TYPE_EMERGENCY && 
                surgeries[i].isScheduled) {
                for (int n = 0; n < surgeries[i].nurseCount; n++) {
                    if (surgeries[i].assignedNurses[n] == staffID) {
                        emergencyCount++;
                        break;
                    }
                }
            }
        }
        return emergencyCount * EMERGENCY_BONUS_NURSE;
    }
    
    return 0;
}

float calculateNightShiftBonus(int staffID, const char *staffType) {
    int nightShiftHours = 0;
    float hourlyRate = 0;
    
    if (strcmp(staffType, "Surgeon") == 0) {
        for (int i = 0; i < numSurgeons; i++) {
            if (surgeons[i].surgeonID == staffID) {
                nightShiftHours = surgeons[i].nightShiftHours;
                hourlyRate = surgeons[i].salaryPerHour;
                break;
            }
        }
    } else if (strcmp(staffType, "Nurse") == 0) {
        for (int i = 0; i < numNurses; i++) {
            if (nurses[i].nurseID == staffID) {
                nightShiftHours = nurses[i].nightShiftHours;
                hourlyRate = nurses[i].salaryPerHour;
                break;
            }
        }
    }
    
    return nightShiftHours * hourlyRate * NIGHT_SHIFT_BONUS_RATE;
}

int calculateNightShiftHours(int staffID, const char *staffType) {
    if (strcmp(staffType, "Surgeon") == 0) {
        for (int i = 0; i < numSurgeons; i++) {
            if (surgeons[i].surgeonID == staffID) {
                return surgeons[i].nightShiftHours;
            }
        }
    } else if (strcmp(staffType, "Nurse") == 0) {
        for (int i = 0; i < numNurses; i++) {
            if (nurses[i].nurseID == staffID) {
                return nurses[i].nightShiftHours;
            }
        }
    }
    return 0;
}

/* ──────────────────────────────────────────
   SEARCH AND RETRIEVAL FUNCTIONS
────────────────────────────────────────── */

Surgery* getSurgeryByID(int surgeryID) {
    if (surgeryID <= 0 || surgeryID > numSurgeries) return NULL;
    return &surgeries[surgeryID - 1];
}

OT* getOTByID(int otID) {
    if (otID <= 0 || otID > numOTs) return NULL;
    return &ots[otID - 1];
}

Surgeon* getSurgeonByID(int surgeonID) {
    if (surgeonID <= 0 || surgeonID > numSurgeons) return NULL;
    return &surgeons[surgeonID - 1];
}

Nurse* getNurseByID(int nurseID) {
    if (nurseID <= 0 || nurseID > numNurses) return NULL;
    return &nurses[nurseID - 1];
}

/* ──────────────────────────────────────────
   STATISTICS AND REPORTING
────────────────────────────────────────── */

SystemStats getSystemStatistics(void) {
    SystemStats stats = {0};
    
    stats.totalSurgeries = numSurgeries;
    stats.totalOTs = numOTs;
    stats.totalSurgeons = numSurgeons;
    stats.totalNurses = numNurses;
    
    for (int i = 0; i < numSurgeries; i++) {
        if (surgeries[i].isScheduled) {
            stats.scheduledSurgeries++;
        } else {
            stats.unscheduledSurgeries++;
        }
    }
    
    for (int i = 0; i < numOTs; i++) {
        if (ots[i].maintenanceStatus == STATUS_ACTIVE) {
            stats.activeOTs++;
        }
    }
    
    if (stats.totalSurgeries > 0) {
        stats.utilizationRate = ((float)stats.scheduledSurgeries / stats.totalSurgeries) * 100.0f;
    }
    
    // Calculate total cost
    calculateSalaries();
    for (int i = 0; i < numPayrolls; i++) {
        stats.totalCost += payrolls[i].finalSalary;
    }
    
    stats.conflicts = detectConflicts();
    
    return stats;
}

int detectConflicts(void) {
    int conflicts = 0;
    
    // Check for double-booked surgeons
    for (int s = 0; s < numSurgeons; s++) {
        int surgeonSchedule[MAX_TIME_SLOTS] = {0};
        
        for (int ot = 0; ot < numOTs; ot++) {
            for (int slot = 0; slot < MAX_TIME_SLOTS; slot++) {
                int surgeryID = ots[ot].timeSlots[slot];
                if (surgeryID > 0 && surgeries[surgeryID - 1].assignedSurgeonID == surgeons[s].surgeonID) {
                    surgeonSchedule[slot]++;
                    if (surgeonSchedule[slot] > 1) conflicts++;
                }
            }
        }
    }
    
    // Check for double-booked nurses
    for (int n = 0; n < numNurses; n++) {
        int nurseSchedule[MAX_TIME_SLOTS] = {0};
        
        for (int surgery = 0; surgery < numSurgeries; surgery++) {
            if (surgeries[surgery].isScheduled) {
                for (int nurse = 0; nurse < surgeries[surgery].nurseCount; nurse++) {
                    if (surgeries[surgery].assignedNurses[nurse] == nurses[n].nurseID) {
                        int startSlot = surgeries[surgery].startSlot;
                        int duration = slotsNeeded(surgeries[surgery].estimatedDuration);
                        
                        for (int slot = startSlot; slot < startSlot + duration && slot < MAX_TIME_SLOTS; slot++) {
                            nurseSchedule[slot]++;
                            if (nurseSchedule[slot] > 1) conflicts++;
                        }
                    }
                }
            }
        }
    }
    
    return conflicts;
}

/* ──────────────────────────────────────────
   DEMO DATA FUNCTIONS
────────────────────────────────────────── */

void loadDemoData(void) {
    initializeSystem();
    printf("[DEMO] System initialized - no predefined data loaded\n");
    
    printf("[DEMO] Loaded demo data: %d OTs, %d Surgeons, %d Nurses, %d Surgeries\n", 
           numOTs, numSurgeons, numNurses, numSurgeries);
}

/* ──────────────────────────────────────────
   JSON UTILITY FUNCTIONS
────────────────────────────────────────── */

void escapeJSONString(const char *input, char *output, int maxLen) {
    int i = 0, j = 0;
    while (input[i] && j < maxLen - 2) {
        switch (input[i]) {
            case '"':
                if (j < maxLen - 3) {
                    output[j++] = '\\';
                    output[j++] = '"';
                }
                break;
            case '\\':
                if (j < maxLen - 3) {
                    output[j++] = '\\';
                    output[j++] = '\\';
                }
                break;
            case '\n':
                if (j < maxLen - 3) {
                    output[j++] = '\\';
                    output[j++] = 'n';
                }
                break;
            case '\r':
                if (j < maxLen - 3) {
                    output[j++] = '\\';
                    output[j++] = 'r';
                }
                break;
            case '\t':
                if (j < maxLen - 3) {
                    output[j++] = '\\';
                    output[j++] = 't';
                }
                break;
            default:
                output[j++] = input[i];
                break;
        }
        i++;
    }
    output[j] = '\0';
}

void createJSONResponse(char *buffer, const char *status, const char *message, const char *data) {
    char escapedMsg[512], escapedData[MAX_RESPONSE_LEN];
    escapeJSONString(message, escapedMsg, sizeof(escapedMsg));
    escapeJSONString(data, escapedData, sizeof(escapedData));
    
    snprintf(buffer, MAX_RESPONSE_LEN,
        "{\"status\":\"%s\",\"message\":\"%s\",\"data\":%s,\"timestamp\":\"%ld\"}",
        status, escapedMsg, data, time(NULL));
}
