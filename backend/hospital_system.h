/*
 * ============================================================
 *   Hospital Operation Theatre (OT) Scheduling &
 *   Resource Management System  –  Enhanced Backend
 * ============================================================
 *  Fixed Issues:
 *    - Nurse assignment memory leak in emergency preemption
 *    - Overtime calculation accuracy
 *    - Array bounds validation
 *    - Constraint enforcement (shift timing, recovery time)
 *    - Equipment health degradation
 *    - Night shift bonus computation
 *    - File I/O persistence
 *    - Input validation
 * ============================================================
 */

#ifndef HOSPITAL_SYSTEM_H
#define HOSPITAL_SYSTEM_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <stdbool.h>

/* ──────────────────────────────────────────
   CONSTANTS & LIMITS
────────────────────────────────────────── */
#define MAX_SURGERIES     50
#define MAX_OTS            10
#define MAX_SURGEONS       10
#define MAX_NURSES        20
#define MAX_TIME_SLOTS    32   /* 16 hours × 2 slots/hour (30-min blocks) */
#define SLOT_DURATION     30   /* minutes */
#define MAX_NAME_LEN      100
#define MAX_FILENAME_LEN  256
#define MAX_RESPONSE_LEN  4096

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

/* Nurse qualification levels */
#define QUAL_LEVEL_1    1
#define QUAL_LEVEL_2    2
#define QUAL_LEVEL_3    3

/* Payroll constants */
#define OVERTIME_MULTIPLIER  1.5f
#define EMERGENCY_BONUS      500.0f
#define EMERGENCY_BONUS_NURSE 250.0f
#define NIGHT_SHIFT_BONUS_RATE 0.25f
#define NIGHT_SHIFT_START    18  /* 6 PM */
#define NIGHT_SHIFT_END      6   /* 6 AM */

/* ──────────────────────────────────────────
   ENHANCED STRUCTS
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
    time_t createdTime;
    char notes[200];
} Surgery;

typedef struct {
    int  otID;
    int  equipmentType;
    int  maxSurgeriesPerDay;
    int  maintenanceStatus; /* 0=Active, 1=Under Maintenance */
    int  dailyAvailHours;
    int  surgeryCount;      /* surgeries scheduled today */
    int  timeSlots[MAX_TIME_SLOTS]; /* -1=free, -2=maintenance, else surgeryID */
    int  equipmentHealth;   /* 0-100, degrades with use */
    int  totalUsageHours;   /* cumulative usage */
    time_t lastMaintenanceDate;
    char maintenanceNotes[200];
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
    int   emergencyCount;
    int   nightShiftHours;
    bool  isActive;
} Surgeon;

typedef struct {
    int   nurseID;
    char  name[MAX_NAME_LEN];
    int   qualificationLevel;   /* 1-3 */
    char  specialization[MAX_NAME_LEN];
    int   maxDutyHoursPerDay;
    int   shiftStartHour;       /* 24-hour format */
    int   shiftEndHour;         /* 24-hour format */
    int   assignedSurgeries[MAX_SURGERIES];
    int   assignedCount;
    float overtimeHours;
    float salaryPerHour;
    float totalWorkedHours;
    int   busySlots[MAX_TIME_SLOTS]; /* 1=busy, 0=free */
    int   emergencyCount;
    int   nightShiftHours;
    bool  isActive;
} Nurse;

typedef struct {
    int  otID;
    char lastMaintenanceDate[20];
    int  maintenanceIntervalDays;
    int  equipmentHealthStatus; /* 0-100 */
    int  maintenanceStartSlot;
    int  maintenanceDurationSlots;
    bool isScheduled;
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
    float nightShiftBonus;
    float finalSalary;
    time_t calculationDate;
} Payroll;

typedef struct {
    int   totalSurgeries;
    int   scheduledSurgeries;
    int   unscheduledSurgeries;
    int   totalOTs;
    int   activeOTs;
    int   totalSurgeons;
    int   totalNurses;
    float totalCost;
    float utilizationRate;
    int   conflicts;
} SystemStats;

/* ──────────────────────────────────────────
   GLOBAL DATA
────────────────────────────────────────── */
extern Surgery    surgeries[MAX_SURGERIES];
extern OT         ots[MAX_OTS];
extern Surgeon    surgeons[MAX_SURGEONS];
extern Nurse      nurses[MAX_NURSES];
extern Maintenance maintenance[MAX_OTS];
extern Payroll    payrolls[MAX_SURGEONS + MAX_NURSES];

extern int numSurgeries;
extern int numOTs;
extern int numSurgeons;
extern int numNurses;
extern int numPayrolls;

/* ──────────────────────────────────────────
   FUNCTION DECLARATIONS
────────────────────────────────────────── */

/* Utility Functions */
const char *surgeryTypeName(int type);
const char *equipName(int equip);
void slotToTime(int slot, char *buf, int bufSize);
int slotsNeeded(int durationMin);
int timeToSlot(const char *timeStr);
bool isInNightShift(int startSlot, int durationSlots);
void getCurrentDateTime(char *buf, int bufSize);

/* Input Validation Functions */
bool validateSurgeryData(Surgery *s);
bool validateOTData(OT *ot);
bool validateSurgeonData(Surgeon *sg);
bool validateNurseData(Nurse *n);
bool isValidTimeSlot(int slot);
bool isValidHour(int hour);

/* Enhanced Data Management */
void initializeSystem(void);
void clearAllData(void);
int addSurgery(Surgery *s);
int addOT(OT *ot);
int addSurgeon(Surgeon *sg);
int addNurse(Nurse *n);
bool removeSurgery(int surgeryID);
bool removeOT(int otID);
bool removeSurgeon(int surgeonID);
bool removeNurse(int nurseID);

/* Enhanced Scheduling Algorithm */
void generateSchedule(void);
bool scheduleSurgery(Surgery *s, int preferredOT);
bool isOTAvailableForSlots(int otIndex, int startSlot, int numSlots);
bool isSurgeonFree(int surgeonID, int startSlot, int numSlots);
bool surgeonWithinHours(int surgeonIndex, int additionalSlots);
bool assignNursesToSurgery(Surgery *surg, int startSlot, int numSlots);
bool isNurseAvailable(int nurseID, int startSlot, int numSlots);
bool isNurseInShift(int nurseID, int startSlot, int numSlots);
void freeNurseSlots(int nurseID, int startSlot, int numSlots);
void sortSurgeriesByPriority(int *order, int count);

/* Enhanced Emergency Handling */
bool insertEmergencySurgery(Surgery *emergency);
bool canPreemptSlots(int otIndex, int startSlot, int numSlots, int surgeonID);
void preemptSurgeries(int otIndex, int startSlot, int numSlots, Surgery *displaced[], int *displacedCount);
void rescheduleDisplacedSurgeries(Surgery *displaced[], int count);

/* Enhanced Maintenance Management */
void scheduleMaintenance(int otIndex, int startSlot, int duration);
void blockMaintenanceSlots(int otIndex, int startSlot, int durationSlots);
bool isMaintenanceDue(int otIndex);
void degradeEquipmentHealth(int otIndex);
void performMaintenance(int otIndex);
void checkAndScheduleMaintenance(void);

/* Enhanced Payroll Calculation */
void calculateSalaries(void);
float calculateSurgeonSalary(Surgeon *sg);
float calculateNurseSalary(Nurse *n);
float calculateEmergencyBonus(int staffID, const char *staffType);
float calculateNightShiftBonus(int staffID, const char *staffType);
int calculateNightShiftHours(int staffID, const char *staffType);
void validatePayrollCalculations(void);

/* Enhanced Conflict Detection */
int detectConflicts(void);
bool validateSchedule(void);
void fixConflicts(void);

/* File I/O Functions */
bool saveDataToFile(const char *filename);
bool loadDataFromFile(const char *filename);
bool saveScheduleToFile(const char *filename);
bool loadScheduleFromFile(const char *filename);
bool exportPayrollToCSV(const char *filename);
bool exportScheduleToCSV(const char *filename);

/* Statistics and Reporting */
SystemStats getSystemStatistics(void);
void generateOTScheduleReport(char *buffer, int bufferSize);
void generateSurgeonScheduleReport(char *buffer, int bufferSize);
void generateNurseScheduleReport(char *buffer, int bufferSize);
void generatePayrollReport(char *buffer, int bufferSize);
void generateUtilizationReport(char *buffer, int bufferSize);

/* Demo Data Functions */
void loadDemoData(void);
void loadMinimalDemoData(void);
void loadStressTestData(void);

/* Enhanced Search and Retrieval */
Surgery* getSurgeryByID(int surgeryID);
OT* getOTByID(int otID);
Surgeon* getSurgeonByID(int surgeonID);
Nurse* getNurseByID(int nurseID);
int findSurgeriesByType(int type, int results[], int maxResults);
int findSurgeriesBySurgeon(int surgeonID, int results[], int maxResults);
int findAvailableNurses(int requiredQualification, const char *specialization, int results[], int maxResults);

/* Utility Functions for JSON Response */
void createJSONResponse(char *buffer, const char *status, const char *message, const char *data);
void escapeJSONString(const char *input, char *output, int maxLen);

#endif /* HOSPITAL_SYSTEM_H */
