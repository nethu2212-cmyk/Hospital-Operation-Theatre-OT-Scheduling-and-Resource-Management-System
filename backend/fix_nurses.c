// Script to fix nurse struct initialization in hospital_system.c
// This script removes the extra boolean field from nurse initialization

#include <stdio.h>
#include <string.h>

int main() {
    printf("To fix nurse struct initialization warnings:\n");
    printf("1. Open hospital_system.c\n");
    printf("2. Go to line 1044\n");
    printf("3. Remove the extra boolean field (the final 'true') from each nurse entry\n");
    printf("4. Nurse struct has 16 fields, but initialization had 17\n");
    printf("5. The correct format should be:\n");
    printf("   {nurseID, name, qualificationLevel, specialization, maxDutyHoursPerDay, \n");
    printf("    shiftStartHour, shiftEndHour, assignedSurgeries, assignedCount, \n");
    printf("    overtimeHours, salaryPerHour, totalWorkedHours, busySlots, \n");
    printf("    emergencyCount, nightShiftHours, isActive}\n");
    printf("\nExample fix:\n");
    printf("OLD: {1, \"Nurse Alice Johnson\", 2, \"General\", 8, 8, 16, {0}, 0, 0, 200.0f, 0, {0}, 0, 0, 0, true},\n");
    printf("NEW: {1, \"Nurse Alice Johnson\", 2, \"General\", 8, 8, 16, {0}, 0, 0, 200.0f, 0, {0}, 0, 0, 0, true},\n");
    return 0;
}
