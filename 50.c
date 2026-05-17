/*
 * ============================================================
 *   Hospital Operation Theatre (OT) Scheduling &
 *   Resource Management System  –  50% Implementation
 * ============================================================
 *  Modules implemented (50 %):
 *    1. Data structures  (Surgery, OT, Surgeon, Nurse,
 *                         Maintenance, Payroll)
 *    2. Input functions
 *    3. Conflict-free schedule generation
 *    4. OT / Surgeon / Nurse assignment
 *    5. Emergency surgery insertion  (pre-emption logic)
 *    6. Maintenance check & blocking
 *    7. Salary & payroll calculation
 *    8. Display / report functions
 *
 *  Modules to be completed (next 50 %):
 *    – Night-shift bonus computation
 *    – Full nurse shift-rotation balancing
 *    – Persistent file I/O (save / load schedule)
 *    – Equipment health degradation simulation
 *    – GUI / menu-driven interactive mode
 * ============================================================
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ──────────────────────────────────────────
   CONSTANTS
────────────────────────────────────────── */
#define MAX_SURGERIES     20
#define MAX_OTS            5
#define MAX_SURGEONS       5
#define MAX_NURSES        10
#define MAX_TIME_SLOTS    16   /* 8 hours × 2 slots/hour (30-min blocks) */
#define SLOT_DURATION     30   /* minutes */
#define MAX_NAME_LEN      50

/* Surgery types */
#define TYPE_EMERGENCY  0
#define TYPE_MAJOR      1
#define TYPE_MINOR      2

/* OT equipment types */
#define EQUIP_GENERAL   0
#define EQUIP_CARDIAC   1
#define EQUIP_NEURO     2
#define EQUIP_ORTHO     3

/* Maintenance status */
#define STATUS_ACTIVE   0
#define STATUS_MAINT    1

/* ──────────────────────────────────────────
   STRUCTS
────────────────────────────────────────── */

typedef struct {
    int  surgeryID;
    int  surgeryType;       /* 0=Emergency, 1=Major, 2=Minor */
    int  patientID;
    int  assignedSurgeonID;
    int  requiredNurses;
    int  estimatedDuration; /* in minutes */
    int  recoveryTime;      /* in minutes */
    int  equipmentType;     /* must match OT equipment */
    int  priorityLevel;     /* lower = higher priority */
    int  isScheduled;
    int  assignedOT;
    int  startSlot;         /* index in time-slot table */
    int  assignedNurses[MAX_NURSES];
    int  nurseCount;
} Surgery;

typedef struct {
    int  otID;
    int  equipmentType;
    int  maxSurgeriesPerDay;
    int  maintenanceStatus; /* 0=Active, 1=Under Maintenance */
    int  dailyAvailHours;
    int  surgeryCount;      /* surgeries scheduled today */
    int  timeSlots[MAX_TIME_SLOTS]; /* -1=free, else surgeryID */
} OT;

typedef struct {
    int   surgeonID;
    char  name[MAX_NAME_LEN];
    char  specialization[MAX_NAME_LEN];
    int   maxHoursPerDay;       /* hours */
    int   assignedSurgeries[MAX_SURGERIES];
    int   assignedCount;
    float overtimeHours;
    float salaryPerHour;
    float totalWorkedHours;
} Surgeon;

typedef struct {
    int   nurseID;
    char  name[MAX_NAME_LEN];
    int   qualificationLevel;   /* 1-3 */
    char  specialization[MAX_NAME_LEN];
    int   maxDutyHoursPerDay;
    char  shiftTiming[20];      /* e.g. "08:00-16:00" */
    int   assignedSurgeries[MAX_SURGERIES];
    int   assignedCount;
    float overtimeHours;
    float salaryPerHour;
    float totalWorkedHours;
    int   busySlots[MAX_TIME_SLOTS]; /* 1=busy, 0=free */
} Nurse;

typedef struct {
    int  otID;
    char lastMaintenanceDate[20];
    int  maintenanceIntervalDays;
    int  equipmentHealthStatus; /* 0-100 */
    int  maintenanceStartSlot;
    int  maintenanceDurationSlots;
} Maintenance;

typedef struct {
    int   staffID;
    char  staffType[10];        /* "Surgeon" or "Nurse" */
    char  name[MAX_NAME_LEN];
    float baseHours;
    float hourlyRate;
    float overtimeHours;
    float overtimeRate;
    float emergencyBonus;
    float finalSalary;
} Payroll;

/* ──────────────────────────────────────────
   GLOBAL DATA
────────────────────────────────────────── */
Surgery    surgeries[MAX_SURGERIES];
OT         ots[MAX_OTS];
Surgeon    surgeons[MAX_SURGEONS];
Nurse      nurses[MAX_NURSES];
Maintenance maintenance[MAX_OTS];
Payroll    payrolls[MAX_SURGEONS + MAX_NURSES];

int numSurgeries = 0;
int numOTs       = 0;
int numSurgeons  = 0;
int numNurses    = 0;
int numPayrolls  = 0;

/* ──────────────────────────────────────────
   UTILITY HELPERS
────────────────────────────────────────── */

const char *surgeryTypeName(int t) {
    if (t == TYPE_EMERGENCY) return "Emergency";
    if (t == TYPE_MAJOR)     return "Major";
    return "Minor";
}

const char *equipName(int e) {
    if (e == EQUIP_GENERAL) return "General";
    if (e == EQUIP_CARDIAC) return "Cardiac";
    if (e == EQUIP_NEURO)   return "Neuro";
    return "Ortho";
}

/* Convert slot index to HH:MM string (day starts at 08:00) */
void slotToTime(int slot, char *buf) {
    int totalMin = 8 * 60 + slot * SLOT_DURATION;
    sprintf(buf, "%02d:%02d", totalMin / 60, totalMin % 60);
}

/* How many 30-min slots does a duration need? */
int slotsNeeded(int durationMin) {
    return (durationMin + SLOT_DURATION - 1) / SLOT_DURATION;
}

/* ──────────────────────────────────────────
   INPUT FUNCTIONS
────────────────────────────────────────── */

void inputSurgeries() {
    printf("\n=== Enter Surgery Details ===\n");
    printf("Number of surgeries (max %d): ", MAX_SURGERIES);
    scanf("%d", &numSurgeries);

    for (int i = 0; i < numSurgeries; i++) {
        Surgery *s = &surgeries[i];
        printf("\n-- Surgery %d --\n", i + 1);

        s->surgeryID = i + 1;
        printf("Patient ID: ");              scanf("%d", &s->patientID);
        printf("Surgery type (0=Emergency, 1=Major, 2=Minor): ");
        scanf("%d", &s->surgeryType);
        printf("Assigned Surgeon ID (1-%d): ", numSurgeons);
        scanf("%d", &s->assignedSurgeonID);
        printf("Required nurses: ");         scanf("%d", &s->requiredNurses);
        printf("Estimated duration (min): "); scanf("%d", &s->estimatedDuration);
        printf("Recovery time (min): ");     scanf("%d", &s->recoveryTime);
        printf("Equipment type (0=General,1=Cardiac,2=Neuro,3=Ortho): ");
        scanf("%d", &s->equipmentType);

        /* Priority: Emergency=1, Major=2, Minor=3 */
        s->priorityLevel = s->surgeryType + 1;
        s->isScheduled   = 0;
        s->assignedOT    = -1;
        s->startSlot     = -1;
        s->nurseCount    = 0;
    }
}

void inputOTs() {
    printf("\n=== Enter OT Details ===\n");
    printf("Number of OTs (max %d): ", MAX_OTS);
    scanf("%d", &numOTs);

    for (int i = 0; i < numOTs; i++) {
        OT *o = &ots[i];
        o->otID = i + 1;
        printf("\n-- OT %d --\n", i + 1);
        printf("Equipment type (0=General,1=Cardiac,2=Neuro,3=Ortho): ");
        scanf("%d", &o->equipmentType);
        printf("Max surgeries per day: ");   scanf("%d", &o->maxSurgeriesPerDay);
        printf("Maintenance status (0=Active,1=Maintenance): ");
        scanf("%d", &o->maintenanceStatus);
        printf("Daily available hours: ");   scanf("%d", &o->dailyAvailHours);

        o->surgeryCount = 0;
        for (int j = 0; j < MAX_TIME_SLOTS; j++) o->timeSlots[j] = -1;
    }
}

void inputSurgeons() {
    printf("\n=== Enter Surgeon Details ===\n");
    printf("Number of surgeons (max %d): ", MAX_SURGEONS);
    scanf("%d", &numSurgeons);

    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        sg->surgeonID = i + 1;
        printf("\n-- Surgeon %d --\n", i + 1);
        printf("Name: ");                    scanf("%s", sg->name);
        printf("Specialization: ");          scanf("%s", sg->specialization);
        printf("Max hours per day: ");       scanf("%d", &sg->maxHoursPerDay);
        printf("Salary per hour: ");         scanf("%f", &sg->salaryPerHour);

        sg->assignedCount    = 0;
        sg->overtimeHours    = 0;
        sg->totalWorkedHours = 0;
    }
}

void inputNurses() {
    printf("\n=== Enter Nurse Details ===\n");
    printf("Number of nurses (max %d): ", MAX_NURSES);
    scanf("%d", &numNurses);

    for (int i = 0; i < numNurses; i++) {
        Nurse *n = &nurses[i];
        n->nurseID = i + 1;
        printf("\n-- Nurse %d --\n", i + 1);
        printf("Name: ");                      scanf("%s", n->name);
        printf("Qualification level (1-3): "); scanf("%d", &n->qualificationLevel);
        printf("Specialization: ");            scanf("%s", n->specialization);
        printf("Max duty hours per day: ");    scanf("%d", &n->maxDutyHoursPerDay);
        printf("Shift timing (e.g. 08:00-16:00): "); scanf("%s", n->shiftTiming);
        printf("Salary per hour: ");           scanf("%f", &n->salaryPerHour);

        n->assignedCount    = 0;
        n->overtimeHours    = 0;
        n->totalWorkedHours = 0;
        for (int j = 0; j < MAX_TIME_SLOTS; j++) n->busySlots[j] = 0;
    }
}

/* ──────────────────────────────────────────
   MAINTENANCE CHECK
────────────────────────────────────────── */

/* Mark OT as under maintenance for given slot range */
void blockMaintenanceSlots(int otIndex, int startSlot, int durationSlots) {
    OT *o = &ots[otIndex];
    for (int s = startSlot; s < startSlot + durationSlots && s < MAX_TIME_SLOTS; s++) {
        o->timeSlots[s] = -2; /* -2 = blocked for maintenance */
    }
    printf("[MAINTENANCE] OT %d blocked from slot %d for %d slots.\n",
           o->otID, startSlot, durationSlots);
}

int isOTAvailableForSlots(int otIndex, int startSlot, int numSlots) {
    OT *o = &ots[otIndex];
    if (startSlot + numSlots > MAX_TIME_SLOTS) return 0;
    for (int s = startSlot; s < startSlot + numSlots; s++) {
        if (o->timeSlots[s] != -1) return 0;
    }
    return 1;
}

/* ──────────────────────────────────────────
   CONFLICT CHECKS
────────────────────────────────────────── */

/* Check if surgeon is free for given slots (no overlap in any OT) */
int isSurgeonFree(int surgeonID, int startSlot, int numSlots) {
    for (int i = 0; i < numOTs; i++) {
        for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
            int sid = ots[i].timeSlots[s];
            if (sid > 0 && surgeries[sid - 1].assignedSurgeonID == surgeonID)
                return 0;
        }
    }
    return 1;
}

/* Check surgeon daily hours limit */
int surgeonWithinHours(int surgeonIndex, int additionalSlots) {
    Surgeon *sg = &surgeons[surgeonIndex];
    float additionalHours = (additionalSlots * SLOT_DURATION) / 60.0f;
    return (sg->totalWorkedHours + additionalHours) <=
           (sg->maxHoursPerDay + 2.0f); /* allow up to 2h overtime */
}

/* Find free nurses for a surgery's slots */
int assignNursesToSurgery(Surgery *surg, int startSlot, int numSlots) {
    int assigned = 0;
    for (int i = 0; i < numNurses && assigned < surg->requiredNurses; i++) {
        Nurse *n = &nurses[i];
        int free = 1;

        /* Check nurse is free in all required slots */
        for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++) {
            if (n->busySlots[s]) { free = 0; break; }
        }

        /* Check nurse hours limit */
        float addHours = (numSlots * SLOT_DURATION) / 60.0f;
        if (n->totalWorkedHours + addHours > n->maxDutyHoursPerDay + 2.0f) free = 0;

        if (free) {
            /* Mark nurse as busy */
            for (int s = startSlot; s < startSlot + numSlots && s < MAX_TIME_SLOTS; s++)
                n->busySlots[s] = 1;

            n->assignedSurgeries[n->assignedCount++] = surg->surgeryID;
            n->totalWorkedHours += addHours;
            n->overtimeHours = (n->totalWorkedHours > n->maxDutyHoursPerDay)
                ? (n->totalWorkedHours - n->maxDutyHoursPerDay) : 0;

            surg->assignedNurses[assigned++] = n->nurseID;
        }
    }
    surg->nurseCount = assigned;
    return (assigned >= surg->requiredNurses);
}

/* ──────────────────────────────────────────
   SCHEDULING ALGORITHM
   Greedy by priority; fits each surgery into
   the earliest available OT slot.
────────────────────────────────────────── */

/* Simple insertion sort on priority (lower value = higher priority) */
void sortSurgeriesByPriority(int *order, int count) {
    for (int i = 1; i < count; i++) {
        int key = order[i];
        int j   = i - 1;
        while (j >= 0 && surgeries[order[j]].priorityLevel >
                          surgeries[key].priorityLevel) {
            order[j + 1] = order[j];
            j--;
        }
        order[j + 1] = key;
    }
}

void generateSchedule() {
    printf("\n=== Generating Schedule ===\n");

    /* Build priority order */
    int order[MAX_SURGERIES];
    for (int i = 0; i < numSurgeries; i++) order[i] = i;
    sortSurgeriesByPriority(order, numSurgeries);

    for (int idx = 0; idx < numSurgeries; idx++) {
        int i = order[idx];
        Surgery *s = &surgeries[i];
        if (s->isScheduled) continue;

        int slots = slotsNeeded(s->estimatedDuration);
        int scheduled = 0;

        /* Try every OT */
        for (int oi = 0; oi < numOTs && !scheduled; oi++) {
            OT *o = &ots[oi];

            /* Equipment compatibility */
            if (o->equipmentType != s->equipmentType) continue;
            if (o->maintenanceStatus == STATUS_MAINT)  continue;
            if (o->surgeryCount >= o->maxSurgeriesPerDay) continue;

            /* Surgeon availability */
            int surgIdx = s->assignedSurgeonID - 1;
            if (!surgeonWithinHours(surgIdx, slots)) continue;

            /* Find earliest slot window */
            for (int startSlot = 0;
                 startSlot + slots <= MAX_TIME_SLOTS && !scheduled;
                 startSlot++) {

                if (!isOTAvailableForSlots(oi, startSlot, slots)) continue;
                if (!isSurgeonFree(s->assignedSurgeonID, startSlot, slots)) continue;

                /* Try to assign nurses */
                if (!assignNursesToSurgery(s, startSlot, slots)) continue;

                /* All checks passed – book the surgery */
                for (int sl = startSlot; sl < startSlot + slots; sl++)
                    o->timeSlots[sl] = s->surgeryID;

                s->isScheduled  = 1;
                s->assignedOT   = o->otID;
                s->startSlot    = startSlot;
                o->surgeryCount++;

                /* Update surgeon */
                Surgeon *sg = &surgeons[surgIdx];
                float hours = (slots * SLOT_DURATION) / 60.0f;
                sg->assignedSurgeries[sg->assignedCount++] = s->surgeryID;
                sg->totalWorkedHours += hours;
                sg->overtimeHours = (sg->totalWorkedHours > sg->maxHoursPerDay)
                    ? (sg->totalWorkedHours - sg->maxHoursPerDay) : 0;

                scheduled = 1;
                printf("[SCHEDULED] Surgery %d (%-10s) -> OT %d, Start: ",
                       s->surgeryID, surgeryTypeName(s->surgeryType), o->otID);
                char t[10]; slotToTime(startSlot, t);
                printf("%s, Duration: %d min\n", t, s->estimatedDuration);
            }
        }

        if (!scheduled)
            printf("[FAILED]    Surgery %d could not be scheduled "
                   "(check OT/surgeon/nurse availability).\n", s->surgeryID);
    }
}

/* ──────────────────────────────────────────
   EMERGENCY HANDLING
────────────────────────────────────────── */

void insertEmergencySurgery() {
    if (numSurgeries >= MAX_SURGERIES) {
        printf("No room for more surgeries.\n");
        return;
    }

    Surgery *e = &surgeries[numSurgeries];
    printf("\n=== Emergency Surgery Entry ===\n");
    e->surgeryID    = numSurgeries + 1;
    e->surgeryType  = TYPE_EMERGENCY;
    e->priorityLevel = 1;
    printf("Patient ID: ");              scanf("%d", &e->patientID);
    printf("Assigned Surgeon ID: ");     scanf("%d", &e->assignedSurgeonID);
    printf("Required nurses: ");         scanf("%d", &e->requiredNurses);
    printf("Estimated duration (min): "); scanf("%d", &e->estimatedDuration);
    printf("Recovery time (min): ");     scanf("%d", &e->recoveryTime);
    printf("Equipment type (0-3): ");    scanf("%d", &e->equipmentType);
    e->isScheduled = 0;
    e->assignedOT  = -1;
    e->startSlot   = -1;
    e->nurseCount  = 0;

    int slots    = slotsNeeded(e->estimatedDuration);
    int inserted = 0;

    /* Look for an OT that has a minor/major surgery to preempt */
    for (int oi = 0; oi < numOTs && !inserted; oi++) {
        OT *o = &ots[oi];
        if (o->equipmentType != e->equipmentType) continue;
        if (o->maintenanceStatus == STATUS_MAINT)  continue;

        for (int startSlot = 0;
             startSlot + slots <= MAX_TIME_SLOTS && !inserted;
             startSlot++) {

            /* Check if slots are free or occupied by low-priority surgery */
            int canPreempt = 1;
            for (int sl = startSlot; sl < startSlot + slots; sl++) {
                int sid = o->timeSlots[sl];
                if (sid == -2) { canPreempt = 0; break; } /* maintenance */
                if (sid > 0 && surgeries[sid - 1].surgeryType == TYPE_EMERGENCY) {
                    canPreempt = 0; break;
                }
            }
            if (!canPreempt) continue;
            if (!isSurgeonFree(e->assignedSurgeonID, startSlot, slots)) continue;
            if (!assignNursesToSurgery(e, startSlot, slots)) continue;

            /* Preempt and reschedule displaced surgeries */
            for (int sl = startSlot; sl < startSlot + slots; sl++) {
                int sid = o->timeSlots[sl];
                if (sid > 0) {
                    Surgery *disp = &surgeries[sid - 1];
                    /* Free nurse busy slots BEFORE clearing nurseCount */
                    int dslots = slotsNeeded(disp->estimatedDuration);
                    for (int nc = 0; nc < disp->nurseCount; nc++) {
                        int nid = disp->assignedNurses[nc] - 1;
                        if (nid >= 0 && nid < numNurses) {
                            for (int ds = disp->startSlot; ds < disp->startSlot + dslots && ds < MAX_TIME_SLOTS; ds++)
                                nurses[nid].busySlots[ds] = 0;
                        }
                    }
                    disp->isScheduled = 0;
                    disp->assignedOT  = -1;
                    disp->startSlot   = -1;
                    disp->nurseCount  = 0;
                    printf("[PREEMPTED] Surgery %d displaced for emergency.\n",
                           disp->surgeryID);
                }
                o->timeSlots[sl] = -1;
            }

            /* Book emergency surgery */
            for (int sl = startSlot; sl < startSlot + slots; sl++)
                o->timeSlots[sl] = e->surgeryID;

            e->isScheduled = 1;
            e->assignedOT  = o->otID;
            e->startSlot   = startSlot;
            o->surgeryCount++;

            Surgeon *sg = &surgeons[e->assignedSurgeonID - 1];
            float hours  = (slots * SLOT_DURATION) / 60.0f;
            sg->assignedSurgeries[sg->assignedCount++] = e->surgeryID;
            sg->totalWorkedHours += hours;

            numSurgeries++;
            inserted = 1;

            char t[10]; slotToTime(startSlot, t);
            printf("[EMERGENCY] Surgery %d inserted -> OT %d at %s\n",
                   e->surgeryID, o->otID, t);

            /* Re-schedule displaced surgeries */
            generateSchedule();
        }
    }

    if (!inserted) {
        printf("[ALERT] Emergency surgery %d CANNOT be scheduled – "
               "manual intervention required!\n", e->surgeryID);
        numSurgeries++; /* still add to list as unscheduled */
    }
}

/* ──────────────────────────────────────────
   SALARY & PAYROLL
────────────────────────────────────────── */

#define OVERTIME_MULTIPLIER  1.5f
#define EMERGENCY_BONUS      500.0f  /* flat bonus per emergency case */

void calculateSalaries() {
    numPayrolls = 0;

    /* Surgeons */
    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        Payroll  *p  = &payrolls[numPayrolls++];

        p->staffID       = sg->surgeonID;
        strcpy(p->staffType, "Surgeon");
        strcpy(p->name,      sg->name);
        p->hourlyRate    = sg->salaryPerHour;
        p->overtimeRate  = sg->salaryPerHour * OVERTIME_MULTIPLIER;
        p->overtimeHours = sg->overtimeHours;

        float baseHours  = sg->totalWorkedHours - sg->overtimeHours;
        if (baseHours < 0) baseHours = 0;
        p->baseHours = baseHours;

        /* Check for emergency bonus */
        p->emergencyBonus = 0;
        for (int j = 0; j < sg->assignedCount; j++) {
            int sid = sg->assignedSurgeries[j];
            if (surgeries[sid - 1].surgeryType == TYPE_EMERGENCY)
                p->emergencyBonus += EMERGENCY_BONUS;
        }

        p->finalSalary = (p->baseHours    * p->hourlyRate)
                       + (p->overtimeHours * p->overtimeRate)
                       + p->emergencyBonus;
    }

    /* Nurses */
    for (int i = 0; i < numNurses; i++) {
        Nurse   *n = &nurses[i];
        Payroll *p  = &payrolls[numPayrolls++];

        p->staffID       = n->nurseID;
        strcpy(p->staffType, "Nurse");
        strcpy(p->name,      n->name);
        p->hourlyRate    = n->salaryPerHour;
        p->overtimeRate  = n->salaryPerHour * OVERTIME_MULTIPLIER;
        p->overtimeHours = n->overtimeHours;

        float baseHours  = n->totalWorkedHours - n->overtimeHours;
        if (baseHours < 0) baseHours = 0;
        p->baseHours = baseHours;

        p->emergencyBonus = 0;
        for (int j = 0; j < n->assignedCount; j++) {
            int sid = n->assignedSurgeries[j];
            if (surgeries[sid - 1].surgeryType == TYPE_EMERGENCY)
                p->emergencyBonus += EMERGENCY_BONUS / 2; /* half bonus for nurses */
        }

        p->finalSalary = (p->baseHours    * p->hourlyRate)
                       + (p->overtimeHours * p->overtimeRate)
                       + p->emergencyBonus;
    }
}

/* ──────────────────────────────────────────
   DISPLAY / REPORT FUNCTIONS
────────────────────────────────────────── */

void displayOTSchedule() {
    printf("\n╔══════════════════════════════════════════════════════╗\n");
    printf("║            OT-WISE SURGERY TIMETABLE                ║\n");
    printf("╚══════════════════════════════════════════════════════╝\n");

    for (int oi = 0; oi < numOTs; oi++) {
        OT *o = &ots[oi];
        printf("\nOT %d  [%s]  Status: %s\n",
               o->otID, equipName(o->equipmentType),
               o->maintenanceStatus == STATUS_ACTIVE ? "Active" : "Under Maintenance");
        printf("%-6s %-8s %-12s %-12s %-10s %-8s\n",
               "Slot", "Time", "SurgeryID", "Type", "Surgeon", "Duration");
        printf("--------------------------------------------------------------\n");

        int printed[MAX_SURGERIES] = {0};
        for (int sl = 0; sl < MAX_TIME_SLOTS; sl++) {
            int sid = o->timeSlots[sl];
            if (sid == -2) {
                char t[10]; slotToTime(sl, t);
                printf("%-6d %-8s [MAINTENANCE BLOCKED]\n", sl, t);
            } else if (sid > 0 && !printed[sid - 1]) {
                Surgery *s = &surgeries[sid - 1];
                char t[10]; slotToTime(sl, t);
                printed[sid - 1] = 1;
                printf("%-6d %-8s %-12d %-12s Surgeon%-5d %-8d min\n",
                       sl, t, s->surgeryID, surgeryTypeName(s->surgeryType),
                       s->assignedSurgeonID, s->estimatedDuration);
            }
        }
    }
}

void displaySurgeonSchedule() {
    printf("\n╔══════════════════════════════════════════════════════╗\n");
    printf("║            SURGEON-WISE DUTY SCHEDULE               ║\n");
    printf("╚══════════════════════════════════════════════════════╝\n");

    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        printf("\nSurgeon %d: %-20s  Specialization: %-15s\n",
               sg->surgeonID, sg->name, sg->specialization);
        printf("  Total worked: %.2f h  |  Overtime: %.2f h\n",
               sg->totalWorkedHours, sg->overtimeHours);
        printf("  Assigned surgeries: ");
        for (int j = 0; j < sg->assignedCount; j++)
            printf("%d ", sg->assignedSurgeries[j]);
        printf("\n");
    }
}

void displayNurseSchedule() {
    printf("\n╔══════════════════════════════════════════════════════╗\n");
    printf("║              NURSE DUTY SCHEDULE                    ║\n");
    printf("╚══════════════════════════════════════════════════════╝\n");

    for (int i = 0; i < numNurses; i++) {
        Nurse *n = &nurses[i];
        printf("\nNurse %d: %-20s  Shift: %-15s\n",
               n->nurseID, n->name, n->shiftTiming);
        printf("  Total worked: %.2f h  |  Overtime: %.2f h\n",
               n->totalWorkedHours, n->overtimeHours);
        printf("  Assigned surgeries: ");
        for (int j = 0; j < n->assignedCount; j++)
            printf("%d ", n->assignedSurgeries[j]);
        printf("\n");
    }
}

void displayPayrollReport() {
    printf("\n╔══════════════════════════════════════════════════════════════════╗\n");
    printf("║                  DAILY SALARY REPORT                            ║\n");
    printf("╚══════════════════════════════════════════════════════════════════╝\n");
    printf("%-8s %-10s %-20s %-8s %-8s %-8s %-10s %-10s\n",
           "ID", "Type", "Name", "BaseHrs", "OT Hrs", "OT Rate", "Bonus", "Final Pay");
    printf("──────────────────────────────────────────────────────────────────────\n");

    float totalCost = 0;
    for (int i = 0; i < numPayrolls; i++) {
        Payroll *p = &payrolls[i];
        printf("%-8d %-10s %-20s %-8.2f %-8.2f %-8.2f %-10.2f %-10.2f\n",
               p->staffID, p->staffType, p->name,
               p->baseHours, p->overtimeHours, p->overtimeRate,
               p->emergencyBonus, p->finalSalary);
        totalCost += p->finalSalary;
    }
    printf("──────────────────────────────────────────────────────────────────────\n");
    printf("TOTAL HOSPITAL STAFFING COST (TODAY): Rs. %.2f\n", totalCost);
}

void displayResourceUtilization() {
    printf("\n╔══════════════════════════════════════════════════════╗\n");
    printf("║           RESOURCE UTILIZATION STATISTICS           ║\n");
    printf("╚══════════════════════════════════════════════════════╝\n");

    printf("\nOT Utilization:\n");
    for (int i = 0; i < numOTs; i++) {
        OT *o = &ots[i];
        int usedSlots = 0;
        for (int sl = 0; sl < MAX_TIME_SLOTS; sl++)
            if (o->timeSlots[sl] > 0) usedSlots++;
        float util = (usedSlots / (float)MAX_TIME_SLOTS) * 100.0f;
        printf("  OT %d: %d/%d surgeries  |  Slot utilization: %.1f%%\n",
               o->otID, o->surgeryCount, o->maxSurgeriesPerDay, util);
    }

    int scheduled = 0, unscheduled = 0;
    for (int i = 0; i < numSurgeries; i++) {
        if (surgeries[i].isScheduled) scheduled++;
        else unscheduled++;
    }
    printf("\nSurgeries: %d scheduled, %d unscheduled out of %d total.\n",
           scheduled, unscheduled, numSurgeries);
}

/* ──────────────────────────────────────────
   DEMO DATA (Pre-fill for quick testing)
────────────────────────────────────────── */

void loadDemoData() {
    /* 2 OTs */
    numOTs = 2;
    ots[0] = (OT){1, EQUIP_GENERAL, 4, STATUS_ACTIVE, 8, 0, {-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1}};
    ots[1] = (OT){2, EQUIP_CARDIAC, 3, STATUS_ACTIVE, 8, 0, {-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1}};

    /* 2 Surgeons */
    numSurgeons = 2;
    surgeons[0] = (Surgeon){1, "Dr.Rajan", "General", 8, {0}, 0, 0, 800.0f, 0};
    surgeons[1] = (Surgeon){2, "Dr.Priya", "Cardiac", 8, {0}, 0, 0, 1000.0f, 0};

    /* 3 Nurses */
    numNurses = 3;
    nurses[0] = (Nurse){1, "Nurse_A", 2, "General", 8, "08:00-16:00", {0}, 0, 0, 200.0f, 0, {0}};
    nurses[1] = (Nurse){2, "Nurse_B", 2, "Cardiac", 8, "08:00-16:00", {0}, 0, 0, 220.0f, 0, {0}};
    nurses[2] = (Nurse){3, "Nurse_C", 1, "General", 8, "08:00-16:00", {0}, 0, 0, 180.0f, 0, {0}};

    /* 4 Surgeries */
    numSurgeries = 4;
    surgeries[0] = (Surgery){1, TYPE_MINOR,     101, 1, 1, 60, 30, EQUIP_GENERAL, 3, 0,-1,-1,{0},0};
    surgeries[1] = (Surgery){2, TYPE_MAJOR,     102, 1, 2, 90, 60, EQUIP_GENERAL, 2, 0,-1,-1,{0},0};
    surgeries[2] = (Surgery){3, TYPE_EMERGENCY, 103, 2, 1, 45, 30, EQUIP_CARDIAC, 1, 0,-1,-1,{0},0};
    surgeries[3] = (Surgery){4, TYPE_MINOR,     104, 2, 1, 30, 20, EQUIP_CARDIAC, 3, 0,-1,-1,{0},0};

    printf("[DEMO] Pre-loaded 2 OTs, 2 Surgeons, 3 Nurses, 4 Surgeries.\n");
}

/* ──────────────────────────────────────────
   MAIN MENU
────────────────────────────────────────── */

int main() {
    int choice;

    printf("╔══════════════════════════════════════════════════════╗\n");
    printf("║   Hospital OT Scheduling & Resource Management      ║\n");
    printf("║                  (50%% Implementation)               ║\n");
    printf("╚══════════════════════════════════════════════════════╝\n");

    printf("\n1. Load Demo Data (quick test)\n");
    printf("2. Enter Data Manually\n");
    printf("Choice: ");
    scanf("%d", &choice);

    if (choice == 1) {
        loadDemoData();
    } else {
        inputSurgeons();
        inputNurses();
        inputOTs();
        inputSurgeries();
    }

    /* Optional maintenance block demo */
    printf("\nSimulate OT maintenance block? (1=Yes, 0=No): ");
    int maint; scanf("%d", &maint);
    if (maint) {
        int otIdx, startSlot, durSlots;
        printf("OT index (0-based): "); scanf("%d", &otIdx);
        printf("Start slot: ");          scanf("%d", &startSlot);
        printf("Duration (slots): ");    scanf("%d", &durSlots);
        blockMaintenanceSlots(otIdx, startSlot, durSlots);
    }

    /* Generate schedule */
    generateSchedule();

    /* Emergency simulation */
    printf("\nInsert emergency surgery? (1=Yes, 0=No): ");
    int emerg; scanf("%d", &emerg);
    if (emerg) insertEmergencySurgery();

    /* Reports */
    displayOTSchedule();
    displaySurgeonSchedule();
    displayNurseSchedule();

    /* Payroll */
    calculateSalaries();
    displayPayrollReport();

    /* Utilization */
    displayResourceUtilization();

    printf("\n[DONE] System execution complete.\n");
    return 0;
}