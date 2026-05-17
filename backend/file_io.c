/*
 * ============================================================
 *   Hospital OT Scheduling System - File I/O Operations
 * ============================================================
 *  Data persistence and file operations
 * ============================================================
 */

#include "hospital_system.h"
#include <fcntl.h>
#include <unistd.h>

/* ──────────────────────────────────────────
   FILE I/O UTILITY FUNCTIONS
────────────────────────────────────────── */

void writeInt(FILE *file, int value) {
    fwrite(&value, sizeof(int), 1, file);
}

void writeFloat(FILE *file, float value) {
    fwrite(&value, sizeof(float), 1, file);
}

void writeString(FILE *file, const char *str, int maxLen) {
    fwrite(str, sizeof(char), maxLen, file);
}

int readInt(FILE *file) {
    int value;
    fread(&value, sizeof(int), 1, file);
    return value;
}

float readFloat(FILE *file) {
    float value;
    fread(&value, sizeof(float), 1, file);
    return value;
}

void readString(FILE *file, char *str, int maxLen) {
    fread(str, sizeof(char), maxLen, file);
    str[maxLen - 1] = '\0';
}

/* ──────────────────────────────────────────
   DATA PERSISTENCE FUNCTIONS
────────────────────────────────────────── */

bool saveDataToFile(const char *filename) {
    FILE *file = fopen(filename, "wb");
    if (!file) {
        printf("Error: Cannot open file %s for writing\n", filename);
        return false;
    }
    
    // Write header with magic number and version
    const char *magic = "HOTSV1";
    fwrite(magic, sizeof(char), 6, file);
    
    // Write counts
    writeInt(file, numSurgeries);
    writeInt(file, numOTs);
    writeInt(file, numSurgeons);
    writeInt(file, numNurses);
    writeInt(file, numPayrolls);
    
    // Write surgeries
    for (int i = 0; i < numSurgeries; i++) {
        Surgery *s = &surgeries[i];
        writeInt(file, s->surgeryID);
        writeInt(file, s->surgeryType);
        writeInt(file, s->patientID);
        writeInt(file, s->assignedSurgeonID);
        writeInt(file, s->requiredNurses);
        writeInt(file, s->estimatedDuration);
        writeInt(file, s->recoveryTime);
        writeInt(file, s->equipmentType);
        writeInt(file, s->priorityLevel);
        writeInt(file, s->isScheduled);
        writeInt(file, s->assignedOT);
        writeInt(file, s->startSlot);
        writeInt(file, s->nurseCount);
        fwrite(&s->createdTime, sizeof(time_t), 1, file);
        writeString(file, s->notes, sizeof(s->notes));
        
        // Write assigned nurses array
        for (int j = 0; j < MAX_NURSES; j++) {
            writeInt(file, s->assignedNurses[j]);
        }
    }
    
    // Write OTs
    for (int i = 0; i < numOTs; i++) {
        OT *o = &ots[i];
        writeInt(file, o->otID);
        writeInt(file, o->equipmentType);
        writeInt(file, o->maxSurgeriesPerDay);
        writeInt(file, o->maintenanceStatus);
        writeInt(file, o->dailyAvailHours);
        writeInt(file, o->surgeryCount);
        writeInt(file, o->equipmentHealth);
        writeInt(file, o->totalUsageHours);
        fwrite(&o->lastMaintenanceDate, sizeof(time_t), 1, file);
        writeString(file, o->maintenanceNotes, sizeof(o->maintenanceNotes));
        
        // Write time slots array
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            writeInt(file, o->timeSlots[j]);
        }
    }
    
    // Write surgeons
    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        writeInt(file, sg->surgeonID);
        writeString(file, sg->name, sizeof(sg->name));
        writeString(file, sg->specialization, sizeof(sg->specialization));
        writeInt(file, sg->maxHoursPerDay);
        writeInt(file, sg->assignedCount);
        writeFloat(file, sg->overtimeHours);
        writeFloat(file, sg->salaryPerHour);
        writeFloat(file, sg->totalWorkedHours);
        writeInt(file, sg->emergencyCount);
        writeInt(file, sg->nightShiftHours);
        fwrite(&sg->isActive, sizeof(bool), 1, file);
        
        // Write assigned surgeries array
        for (int j = 0; j < MAX_SURGERIES; j++) {
            writeInt(file, sg->assignedSurgeries[j]);
        }
    }
    
    // Write nurses
    for (int i = 0; i < numNurses; i++) {
        Nurse *n = &nurses[i];
        writeInt(file, n->nurseID);
        writeString(file, n->name, sizeof(n->name));
        writeInt(file, n->qualificationLevel);
        writeString(file, n->specialization, sizeof(n->specialization));
        writeInt(file, n->maxDutyHoursPerDay);
        writeInt(file, n->shiftStartHour);
        writeInt(file, n->shiftEndHour);
        writeInt(file, n->assignedCount);
        writeFloat(file, n->overtimeHours);
        writeFloat(file, n->salaryPerHour);
        writeFloat(file, n->totalWorkedHours);
        writeInt(file, n->emergencyCount);
        writeInt(file, n->nightShiftHours);
        fwrite(&n->isActive, sizeof(bool), 1, file);
        
        // Write busy slots array
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            writeInt(file, n->busySlots[j]);
        }
        
        // Write assigned surgeries array
        for (int j = 0; j < MAX_SURGERIES; j++) {
            writeInt(file, n->assignedSurgeries[j]);
        }
    }
    
    // Write payrolls
    for (int i = 0; i < numPayrolls; i++) {
        Payroll *p = &payrolls[i];
        writeInt(file, p->staffID);
        writeString(file, p->staffType, sizeof(p->staffType));
        writeString(file, p->name, sizeof(p->name));
        writeFloat(file, p->baseHours);
        writeFloat(file, p->hourlyRate);
        writeFloat(file, p->overtimeHours);
        writeFloat(file, p->overtimeRate);
        writeFloat(file, p->emergencyBonus);
        writeFloat(file, p->nightShiftBonus);
        writeFloat(file, p->finalSalary);
        fwrite(&p->calculationDate, sizeof(time_t), 1, file);
    }
    
    fclose(file);
    printf("Data saved successfully to %s\n", filename);
    return true;
}

bool loadDataFromFile(const char *filename) {
    FILE *file = fopen(filename, "rb");
    if (!file) {
        printf("Error: Cannot open file %s for reading\n", filename);
        return false;
    }
    
    // Check magic number
    char magic[7];
    fread(magic, sizeof(char), 6, file);
    magic[6] = '\0';
    if (strcmp(magic, "HOTSV1") != 0) {
        printf("Error: Invalid file format\n");
        fclose(file);
        return false;
    }
    
    // Clear existing data
    clearAllData();
    
    // Read counts
    numSurgeries = readInt(file);
    numOTs = readInt(file);
    numSurgeons = readInt(file);
    numNurses = readInt(file);
    numPayrolls = readInt(file);
    
    // Validate counts
    if (numSurgeries > MAX_SURGERIES || numOTs > MAX_OTS || 
        numSurgeons > MAX_SURGEONS || numNurses > MAX_NURSES) {
        printf("Error: Invalid data counts in file\n");
        fclose(file);
        return false;
    }
    
    // Read surgeries
    for (int i = 0; i < numSurgeries; i++) {
        Surgery *s = &surgeries[i];
        s->surgeryID = readInt(file);
        s->surgeryType = readInt(file);
        s->patientID = readInt(file);
        s->assignedSurgeonID = readInt(file);
        s->requiredNurses = readInt(file);
        s->estimatedDuration = readInt(file);
        s->recoveryTime = readInt(file);
        s->equipmentType = readInt(file);
        s->priorityLevel = readInt(file);
        s->isScheduled = readInt(file);
        s->assignedOT = readInt(file);
        s->startSlot = readInt(file);
        s->nurseCount = readInt(file);
        fread(&s->createdTime, sizeof(time_t), 1, file);
        readString(file, s->notes, sizeof(s->notes));
        
        // Read assigned nurses array
        for (int j = 0; j < MAX_NURSES; j++) {
            s->assignedNurses[j] = readInt(file);
        }
    }
    
    // Read OTs
    for (int i = 0; i < numOTs; i++) {
        OT *o = &ots[i];
        o->otID = readInt(file);
        o->equipmentType = readInt(file);
        o->maxSurgeriesPerDay = readInt(file);
        o->maintenanceStatus = readInt(file);
        o->dailyAvailHours = readInt(file);
        o->surgeryCount = readInt(file);
        o->equipmentHealth = readInt(file);
        o->totalUsageHours = readInt(file);
        fread(&o->lastMaintenanceDate, sizeof(time_t), 1, file);
        readString(file, o->maintenanceNotes, sizeof(o->maintenanceNotes));
        
        // Read time slots array
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            o->timeSlots[j] = readInt(file);
        }
    }
    
    // Read surgeons
    for (int i = 0; i < numSurgeons; i++) {
        Surgeon *sg = &surgeons[i];
        sg->surgeonID = readInt(file);
        readString(file, sg->name, sizeof(sg->name));
        readString(file, sg->specialization, sizeof(sg->specialization));
        sg->maxHoursPerDay = readInt(file);
        sg->assignedCount = readInt(file);
        sg->overtimeHours = readFloat(file);
        sg->salaryPerHour = readFloat(file);
        sg->totalWorkedHours = readFloat(file);
        sg->emergencyCount = readInt(file);
        sg->nightShiftHours = readInt(file);
        fread(&sg->isActive, sizeof(bool), 1, file);
        
        // Read assigned surgeries array
        for (int j = 0; j < MAX_SURGERIES; j++) {
            sg->assignedSurgeries[j] = readInt(file);
        }
    }
    
    // Read nurses
    for (int i = 0; i < numNurses; i++) {
        Nurse *n = &nurses[i];
        n->nurseID = readInt(file);
        readString(file, n->name, sizeof(n->name));
        n->qualificationLevel = readInt(file);
        readString(file, n->specialization, sizeof(n->specialization));
        n->maxDutyHoursPerDay = readInt(file);
        n->shiftStartHour = readInt(file);
        n->shiftEndHour = readInt(file);
        n->assignedCount = readInt(file);
        n->overtimeHours = readFloat(file);
        n->salaryPerHour = readFloat(file);
        n->totalWorkedHours = readFloat(file);
        n->emergencyCount = readInt(file);
        n->nightShiftHours = readInt(file);
        fread(&n->isActive, sizeof(bool), 1, file);
        
        // Read busy slots array
        for (int j = 0; j < MAX_TIME_SLOTS; j++) {
            n->busySlots[j] = readInt(file);
        }
        
        // Read assigned surgeries array
        for (int j = 0; j < MAX_SURGERIES; j++) {
            n->assignedSurgeries[j] = readInt(file);
        }
    }
    
    // Read payrolls
    for (int i = 0; i < numPayrolls; i++) {
        Payroll *p = &payrolls[i];
        p->staffID = readInt(file);
        readString(file, p->staffType, sizeof(p->staffType));
        readString(file, p->name, sizeof(p->name));
        p->baseHours = readFloat(file);
        p->hourlyRate = readFloat(file);
        p->overtimeHours = readFloat(file);
        p->overtimeRate = readFloat(file);
        p->emergencyBonus = readFloat(file);
        p->nightShiftBonus = readFloat(file);
        p->finalSalary = readFloat(file);
        fread(&p->calculationDate, sizeof(time_t), 1, file);
    }
    
    fclose(file);
    printf("Data loaded successfully from %s\n", filename);
    return true;
}

/* ──────────────────────────────────────────
   CSV EXPORT FUNCTIONS
────────────────────────────────────────── */

bool exportPayrollToCSV(const char *filename) {
    FILE *file = fopen(filename, "w");
    if (!file) {
        printf("Error: Cannot open file %s for writing\n", filename);
        return false;
    }
    
    // Calculate payroll first
    calculateSalaries();
    
    // Write CSV header
    fprintf(file, "Staff ID,Type,Name,Base Hours,Hourly Rate,Overtime Hours,Overtime Rate,Emergency Bonus,Night Shift Bonus,Final Salary\n");
    
    // Write payroll data
    for (int i = 0; i < numPayrolls; i++) {
        Payroll *p = &payrolls[i];
        fprintf(file, "%d,%s,\"%s\",%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f\n",
                p->staffID, p->staffType, p->name,
                p->baseHours, p->hourlyRate, p->overtimeHours, p->overtimeRate,
                p->emergencyBonus, p->nightShiftBonus, p->finalSalary);
    }
    
    fclose(file);
    printf("Payroll exported to CSV: %s\n", filename);
    return true;
}

bool exportScheduleToCSV(const char *filename) {
    FILE *file = fopen(filename, "w");
    if (!file) {
        printf("Error: Cannot open file %s for writing\n", filename);
        return false;
    }
    
    // Write CSV header
    fprintf(file, "OT ID,Equipment,Time,Surgery ID,Type,Patient ID,Surgeon ID,Duration\n");
    
    // Write schedule data
    for (int i = 0; i < numOTs; i++) {
        OT *o = &ots[i];
        
        for (int slot = 0; slot < MAX_TIME_SLOTS; slot++) {
            int surgeryID = o->timeSlots[slot];
            if (surgeryID > 0) {
                Surgery *s = &surgeries[surgeryID - 1];
                char timeBuf[10];
                slotToTime(slot, timeBuf, sizeof(timeBuf));
                
                fprintf(file, "%d,%s,%s,%d,%s,%d,%d,%d\n",
                        o->otID, equipName(o->equipmentType), timeBuf,
                        s->surgeryID, surgeryTypeName(s->surgeryType),
                        s->patientID, s->assignedSurgeonID, s->estimatedDuration);
            } else if (o->timeSlots[slot] == -2) {
                char timeBuf[10];
                slotToTime(slot, timeBuf, sizeof(timeBuf));
                
                fprintf(file, "%d,%s,%s,MAINTENANCE,BLOCKED,0,0,0\n",
                        o->otID, equipName(o->equipmentType), timeBuf);
            }
        }
    }
    
    fclose(file);
    printf("Schedule exported to CSV: %s\n", filename);
    return true;
}

/* ──────────────────────────────────────────
   AUTO-SAVE FUNCTIONALITY
────────────────────────────────────────── */

bool autoSaveData(void) {
    char filename[MAX_FILENAME_LEN];
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    
    // Create filename with timestamp
    strftime(filename, sizeof(filename), "hospital_data_%Y%m%d_%H%M%S.dat", tm_info);
    
    return saveDataToFile(filename);
}

bool autoSaveSchedule(void) {
    char filename[MAX_FILENAME_LEN];
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    
    // Create filename with timestamp
    strftime(filename, sizeof(filename), "schedule_%Y%m%d_%H%M%S.csv", tm_info);
    
    return exportScheduleToCSV(filename);
}

/* ──────────────────────────────────────────
   BACKUP AND RESTORE FUNCTIONS
────────────────────────────────────────── */

bool createBackup(void) {
    char backupFile[MAX_FILENAME_LEN];
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    
    strftime(backupFile, sizeof(backupFile), "backup_%Y%m%d_%H%M%S.dat", tm_info);
    
    return saveDataToFile(backupFile);
}

bool restoreFromBackup(const char *backupFile) {
    return loadDataFromFile(backupFile);
}

/* ──────────────────────────────────────────
   CONFIGURATION MANAGEMENT
────────────────────────────────────────── */

typedef struct {
    int defaultMaxSurgeriesPerOT;
    int defaultMaxHoursPerDay;
    float defaultSalaryMultiplier;
    int autoSaveInterval; // in minutes
    bool enableAutoSave;
    char hospitalName[100];
    char adminEmail[100];
} Config;

Config systemConfig = {
    .defaultMaxSurgeriesPerOT = 4,
    .defaultMaxHoursPerDay = 8,
    .defaultSalaryMultiplier = 1.0f,
    .autoSaveInterval = 30,
    .enableAutoSave = true,
    .hospitalName = "Hospital OT Scheduling System",
    .adminEmail = "admin@hospital.com"
};

bool saveConfig(const char *filename) {
    FILE *file = fopen(filename, "wb");
    if (!file) return false;
    
    fwrite(&systemConfig, sizeof(Config), 1, file);
    fclose(file);
    
    printf("Configuration saved to %s\n", filename);
    return true;
}

bool loadConfig(const char *filename) {
    FILE *file = fopen(filename, "rb");
    if (!file) return false;
    
    fread(&systemConfig, sizeof(Config), 1, file);
    fclose(file);
    
    printf("Configuration loaded from %s\n", filename);
    return true;
}

/* ──────────────────────────────────────────
   LOGGING FUNCTIONS
────────────────────────────────────────── */

typedef enum {
    LOG_INFO,
    LOG_WARNING,
    LOG_ERROR,
    LOG_DEBUG
} LogLevel;

void writeLog(LogLevel level, const char *message) {
    FILE *file = fopen("hospital_system.log", "a");
    if (!file) return;
    
    time_t now = time(NULL);
    struct tm *tm_info = localtime(&now);
    char timestamp[20];
    strftime(timestamp, sizeof(timestamp), "%Y-%m-%d %H:%M:%S", tm_info);
    
    const char *levelStr;
    switch (level) {
        case LOG_INFO: levelStr = "INFO"; break;
        case LOG_WARNING: levelStr = "WARNING"; break;
        case LOG_ERROR: levelStr = "ERROR"; break;
        case LOG_DEBUG: levelStr = "DEBUG"; break;
        default: levelStr = "UNKNOWN"; break;
    }
    
    fprintf(file, "[%s] %s: %s\n", timestamp, levelStr, message);
    fclose(file);
}

void logInfo(const char *message) {
    writeLog(LOG_INFO, message);
}

void logWarning(const char *message) {
    writeLog(LOG_WARNING, message);
}

void logError(const char *message) {
    writeLog(LOG_ERROR, message);
}

void logDebug(const char *message) {
    writeLog(LOG_DEBUG, message);
}
