/*
 * ============================================================
 *   Hospital OT Scheduling System - Web Server
 * ============================================================
 *  REST API Server using libmicrohttpd for C backend
 * ============================================================
 */

#include "hospital_system.h"
#include <microhttpd.h>
#include <json-c/json.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>

#define PORT 8080
#define MAX_REQUEST_SIZE 8192

struct MHD_Daemon *daemon;

/* ──────────────────────────────────────────
   HTTP RESPONSE HELPERS
────────────────────────────────────────── */

struct ResponseData {
    char *data;
    size_t size;
    int status_code;
};

void send_response(struct MHD_Connection *connection, const char *data, int status_code, const char *content_type) {
    struct MHD_Response *response;
    struct ResponseData *resp_data = malloc(sizeof(struct ResponseData));
    
    resp_data->data = strdup(data);
    resp_data->size = strlen(data);
    resp_data->status_code = status_code;
    
    response = MHD_create_response_from_buffer(resp_data->size, resp_data->data, MHD_RESPMEM_MUST_FREE);
    if (!response) {
        free(resp_data->data);
        free(resp_data);
        MHD_queue_response(connection, MHD_HTTP_INTERNAL_SERVER_ERROR, NULL);
        return;
    }
    
    MHD_add_response_header(response, "Content-Type", content_type);
    MHD_add_response_header(response, "Access-Control-Allow-Origin", "*");
    MHD_add_response_header(response, "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    MHD_add_response_header(response, "Access-Control-Allow-Headers", "Content-Type");
    
    MHD_queue_response(connection, status_code, response);
    MHD_destroy_response(response);
}

void send_json_response(struct MHD_Connection *connection, const char *status, const char *message, const char *data, int http_status) {
    char buffer[MAX_RESPONSE_LEN];
    createJSONResponse(buffer, status, message, data);
    send_response(connection, buffer, http_status, "application/json");
}

void send_cors_response(struct MHD_Connection *connection) {
    struct MHD_Response *response = MHD_create_response_from_buffer(0, "", MHD_RESPMEM_PERSISTENT);
    MHD_add_response_header(response, "Access-Control-Allow-Origin", "*");
    MHD_add_response_header(response, "Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    MHD_add_response_header(response, "Access-Control-Allow-Headers", "Content-Type");
    MHD_queue_response(connection, MHD_HTTP_OK, response);
    MHD_destroy_response(response);
}

/* ──────────────────────────────────────────
   JSON PARSING HELPERS
────────────────────────────────────────── */

json_object* parse_request_data(struct MHD_Connection *connection) {
    const char *content_length_str = MHD_lookup_connection_value(connection, MHD_HEADER_KIND, "Content-Length");
    if (!content_length_str) return NULL;
    
    size_t content_length = atoi(content_length_str);
    if (content_length == 0 || content_length > MAX_REQUEST_SIZE) return NULL;
    
    char *data = malloc(content_length + 1);
    if (!data) return NULL;
    
    // Read the request data
    // Note: In a real implementation, you'd need to properly read from the connection
    // For simplicity, we'll assume the data is available
    // This is a placeholder - actual implementation would need proper POST data reading
    
    json_object *obj = json_tokener_parse(data);
    free(data);
    return obj;
}

/* ──────────────────────────────────────────
   API ENDPOINT HANDLERS
────────────────────────────────────────── */

// GET /api/status - System status
int handle_status(struct MHD_Connection *connection) {
    SystemStats stats = getSystemStatistics();
    
    char json_data[MAX_RESPONSE_LEN];
    snprintf(json_data, MAX_RESPONSE_LEN,
        "{"
        "\"totalSurgeries\":%d,"
        "\"scheduledSurgeries\":%d,"
        "\"unscheduledSurgeries\":%d,"
        "\"totalOTs\":%d,"
        "\"activeOTs\":%d,"
        "\"totalSurgeons\":%d,"
        "\"totalNurses\":%d,"
        "\"utilizationRate\":%.2f,"
        "\"conflicts\":%d,"
        "\"totalCost\":%.2f"
        "}",
        stats.totalSurgeries, stats.scheduledSurgeries, stats.unscheduledSurgeries,
        stats.totalOTs, stats.activeOTs, stats.totalSurgeons, stats.totalNurses,
        stats.utilizationRate, stats.conflicts, stats.totalCost);
    
    send_json_response(connection, "success", "System status retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/demo/load - Load demo data
int handle_load_demo(struct MHD_Connection *connection) {
    loadDemoData();
    
    SystemStats stats = getSystemStatistics();
    char json_data[MAX_RESPONSE_LEN];
    snprintf(json_data, MAX_RESPONSE_LEN,
        "{"
        "\"ots\":%d,"
        "\"surgeons\":%d,"
        "\"nurses\":%d,"
        "\"surgeries\":%d"
        "}",
        stats.totalOTs, stats.totalSurgeons, stats.totalNurses, stats.totalSurgeries);
    
    send_json_response(connection, "success", "Demo data loaded successfully", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/clear - Clear all data
int handle_clear_data(struct MHD_Connection *connection) {
    clearAllData();
    send_json_response(connection, "success", "All data cleared successfully", "{}", MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/schedule/generate - Generate schedule
int handle_generate_schedule(struct MHD_Connection *connection) {
    generateSchedule();
    
    SystemStats stats = getSystemStatistics();
    char json_data[MAX_RESPONSE_LEN];
    snprintf(json_data, MAX_RESPONSE_LEN,
        "{"
        "\"scheduled\":%d,"
        "\"failed\":%d,"
        "\"utilizationRate\":%.2f,"
        "\"conflicts\":%d"
        "}",
        stats.scheduledSurgeries, stats.unscheduledSurgeries,
        stats.utilizationRate, stats.conflicts);
    
    send_json_response(connection, "success", "Schedule generated successfully", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// GET /api/schedule - Get current schedule
int handle_get_schedule(struct MHD_Connection *connection) {
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numOTs; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char ot_info[512];
        snprintf(ot_info, sizeof(ot_info),
            "{"
            "\"otID\":%d,"
            "\"equipment\":\"%s\","
            "\"status\":\"%s\","
            "\"schedule\":[",
            ots[i].otID, equipName(ots[i].equipmentType),
            ots[i].maintenanceStatus == STATUS_ACTIVE ? "Active" : "Under Maintenance");
        
        strcat(json_data, ot_info);
        
        // Add schedule details
        int schedule_first = 1;
        for (int slot = 0; slot < MAX_TIME_SLOTS; slot++) {
            if (ots[i].timeSlots[slot] > 0) {
                if (!schedule_first) strcat(json_data, ",");
                schedule_first = 0;
                
                Surgery *s = &surgeries[ots[i].timeSlots[slot] - 1];
                char time_buf[10];
                slotToTime(slot, time_buf, sizeof(time_buf));
                
                char slot_info[256];
                snprintf(slot_info, sizeof(slot_info),
                    "{"
                    "\"time\":\"%s\","
                    "\"surgeryID\":%d,"
                    "\"type\":\"%s\","
                    "\"patientID\":%d,"
                    "\"surgeonID\":%d,"
                    "\"duration\":%d"
                    "}",
                    time_buf, s->surgeryID, surgeryTypeName(s->surgeryType),
                    s->patientID, s->assignedSurgeonID, s->estimatedDuration);
                
                strcat(json_data, slot_info);
            }
        }
        
        strcat(json_data, "]}");
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "Schedule retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/surgeons - Add surgeon
int handle_add_surgeon(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    Surgeon surgeon = {0};
    json_object *name_obj, *specialization_obj, *maxHours_obj, *salary_obj;
    
    if (json_object_object_get_ex(obj, "name", &name_obj) &&
        json_object_object_get_ex(obj, "specialization", &specialization_obj) &&
        json_object_object_get_ex(obj, "maxHoursPerDay", &maxHours_obj) &&
        json_object_object_get_ex(obj, "salaryPerHour", &salary_obj)) {
        
        strncpy(surgeon.name, json_object_get_string(name_obj), MAX_NAME_LEN - 1);
        strncpy(surgeon.specialization, json_object_get_string(specialization_obj), MAX_NAME_LEN - 1);
        surgeon.maxHoursPerDay = json_object_get_int(maxHours_obj);
        surgeon.salaryPerHour = json_object_get_double(salary_obj);
        
        int result = addSurgeon(&surgeon);
        if (result >= 0) {
            char json_data[256];
            snprintf(json_data, sizeof(json_data), "{\"surgeonID\":%d}", surgeons[result].surgeonID);
            send_json_response(connection, "success", "Surgeon added successfully", json_data, MHD_HTTP_CREATED);
        } else {
            send_json_response(connection, "error", "Failed to add surgeon", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

// GET /api/surgeons - Get all surgeons
int handle_get_surgeons(struct MHD_Connection *connection) {
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numSurgeons; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char surgeon_info[512];
        snprintf(surgeon_info, sizeof(surgeon_info),
            "{"
            "\"surgeonID\":%d,"
            "\"name\":\"%s\","
            "\"specialization\":\"%s\","
            "\"maxHoursPerDay\":%d,"
            "\"salaryPerHour\":%.2f,"
            "\"totalWorkedHours\":%.2f,"
            "\"overtimeHours\":%.2f,"
            "\"assignedSurgeries\":%d,"
            "\"isActive\":%s"
            "}",
            surgeons[i].surgeonID, surgeons[i].name, surgeons[i].specialization,
            surgeons[i].maxHoursPerDay, surgeons[i].salaryPerHour,
            surgeons[i].totalWorkedHours, surgeons[i].overtimeHours,
            surgeons[i].assignedCount, surgeons[i].isActive ? "true" : "false");
        
        strcat(json_data, surgeon_info);
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "Surgeons retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/nurses - Add nurse
int handle_add_nurse(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    Nurse nurse = {0};
    json_object *name_obj, *qualification_obj, *specialization_obj;
    json_object *maxHours_obj, *shiftStart_obj, *shiftEnd_obj, *salary_obj;
    
    if (json_object_object_get_ex(obj, "name", &name_obj) &&
        json_object_object_get_ex(obj, "qualificationLevel", &qualification_obj) &&
        json_object_object_get_ex(obj, "specialization", &specialization_obj) &&
        json_object_object_get_ex(obj, "maxDutyHoursPerDay", &maxHours_obj) &&
        json_object_object_get_ex(obj, "shiftStartHour", &shiftStart_obj) &&
        json_object_object_get_ex(obj, "shiftEndHour", &shiftEnd_obj) &&
        json_object_object_get_ex(obj, "salaryPerHour", &salary_obj)) {
        
        strncpy(nurse.name, json_object_get_string(name_obj), MAX_NAME_LEN - 1);
        nurse.qualificationLevel = json_object_get_int(qualification_obj);
        strncpy(nurse.specialization, json_object_get_string(specialization_obj), MAX_NAME_LEN - 1);
        nurse.maxDutyHoursPerDay = json_object_get_int(maxHours_obj);
        nurse.shiftStartHour = json_object_get_int(shiftStart_obj);
        nurse.shiftEndHour = json_object_get_int(shiftEnd_obj);
        nurse.salaryPerHour = json_object_get_double(salary_obj);
        
        int result = addNurse(&nurse);
        if (result >= 0) {
            char json_data[256];
            snprintf(json_data, sizeof(json_data), "{\"nurseID\":%d}", nurses[result].nurseID);
            send_json_response(connection, "success", "Nurse added successfully", json_data, MHD_HTTP_CREATED);
        } else {
            send_json_response(connection, "error", "Failed to add nurse", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

// GET /api/nurses - Get all nurses
int handle_get_nurses(struct MHD_Connection *connection) {
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numNurses; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char nurse_info[512];
        snprintf(nurse_info, sizeof(nurse_info),
            "{"
            "\"nurseID\":%d,"
            "\"name\":\"%s\","
            "\"qualificationLevel\":%d,"
            "\"specialization\":\"%s\","
            "\"maxDutyHoursPerDay\":%d,"
            "\"shiftStartHour\":%d,"
            "\"shiftEndHour\":%d,"
            "\"salaryPerHour\":%.2f,"
            "\"totalWorkedHours\":%.2f,"
            "\"overtimeHours\":%.2f,"
            "\"assignedSurgeries\":%d,"
            "\"isActive\":%s"
            "}",
            nurses[i].nurseID, nurses[i].name, nurses[i].qualificationLevel,
            nurses[i].specialization, nurses[i].maxDutyHoursPerDay,
            nurses[i].shiftStartHour, nurses[i].shiftEndHour, nurses[i].salaryPerHour,
            nurses[i].totalWorkedHours, nurses[i].overtimeHours,
            nurses[i].assignedCount, nurses[i].isActive ? "true" : "false");
        
        strcat(json_data, nurse_info);
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "Nurses retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/ots - Add OT
int handle_add_ot(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    OT ot = {0};
    json_object *equipment_obj, *maxSurgeries_obj, *hours_obj;
    
    if (json_object_object_get_ex(obj, "equipmentType", &equipment_obj) &&
        json_object_object_get_ex(obj, "maxSurgeriesPerDay", &maxSurgeries_obj) &&
        json_object_object_get_ex(obj, "dailyAvailHours", &hours_obj)) {
        
        ot.equipmentType = json_object_get_int(equipment_obj);
        ot.maxSurgeriesPerDay = json_object_get_int(maxSurgeries_obj);
        ot.dailyAvailHours = json_object_get_int(hours_obj);
        ot.maintenanceStatus = STATUS_ACTIVE;
        
        int result = addOT(&ot);
        if (result >= 0) {
            char json_data[256];
            snprintf(json_data, sizeof(json_data), "{\"otID\":%d}", ots[result].otID);
            send_json_response(connection, "success", "OT added successfully", json_data, MHD_HTTP_CREATED);
        } else {
            send_json_response(connection, "error", "Failed to add OT", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

// GET /api/ots - Get all OTs
int handle_get_ots(struct MHD_Connection *connection) {
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numOTs; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char ot_info[512];
        snprintf(ot_info, sizeof(ot_info),
            "{"
            "\"otID\":%d,"
            "\"equipment\":\"%s\","
            "\"maxSurgeriesPerDay\":%d,"
            "\"dailyAvailHours\":%d,"
            "\"surgeryCount\":%d,"
            "\"equipmentHealth\":%d,"
            "\"maintenanceStatus\":\"%s\""
            "}",
            ots[i].otID, equipName(ots[i].equipmentType),
            ots[i].maxSurgeriesPerDay, ots[i].dailyAvailHours,
            ots[i].surgeryCount, ots[i].equipmentHealth,
            ots[i].maintenanceStatus == STATUS_ACTIVE ? "Active" : "Under Maintenance");
        
        strcat(json_data, ot_info);
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "OTs retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/surgeries - Add surgery
int handle_add_surgery(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    Surgery surgery = {0};
    json_object *patient_obj, *type_obj, *surgeon_obj, *nurses_obj;
    json_object *duration_obj, *recovery_obj, *equipment_obj;
    
    if (json_object_object_get_ex(obj, "patientID", &patient_obj) &&
        json_object_object_get_ex(obj, "surgeryType", &type_obj) &&
        json_object_object_get_ex(obj, "assignedSurgeonID", &surgeon_obj) &&
        json_object_object_get_ex(obj, "requiredNurses", &nurses_obj) &&
        json_object_object_get_ex(obj, "estimatedDuration", &duration_obj) &&
        json_object_object_get_ex(obj, "recoveryTime", &recovery_obj) &&
        json_object_object_get_ex(obj, "equipmentType", &equipment_obj)) {
        
        surgery.patientID = json_object_get_int(patient_obj);
        surgery.surgeryType = json_object_get_int(type_obj);
        surgery.assignedSurgeonID = json_object_get_int(surgeon_obj);
        surgery.requiredNurses = json_object_get_int(nurses_obj);
        surgery.estimatedDuration = json_object_get_int(duration_obj);
        surgery.recoveryTime = json_object_get_int(recovery_obj);
        surgery.equipmentType = json_object_get_int(equipment_obj);
        
        int result = addSurgery(&surgery);
        if (result >= 0) {
            char json_data[256];
            snprintf(json_data, sizeof(json_data), "{\"surgeryID\":%d}", surgeries[result].surgeryID);
            send_json_response(connection, "success", "Surgery added successfully", json_data, MHD_HTTP_CREATED);
        } else {
            send_json_response(connection, "error", "Failed to add surgery", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

// GET /api/surgeries - Get all surgeries
int handle_get_surgeries(struct MHD_Connection *connection) {
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numSurgeries; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char time_buf[10] = "Not Scheduled";
        if (surgeries[i].isScheduled && surgeries[i].startSlot >= 0) {
            slotToTime(surgeries[i].startSlot, time_buf, sizeof(time_buf));
        }
        
        char surgery_info[512];
        snprintf(surgery_info, sizeof(surgery_info),
            "{"
            "\"surgeryID\":%d,"
            "\"patientID\":%d,"
            "\"type\":\"%s\","
            "\"assignedSurgeonID\":%d,"
            "\"requiredNurses\":%d,"
            "\"estimatedDuration\":%d,"
            "\"recoveryTime\":%d,"
            "\"equipment\":\"%s\","
            "\"priorityLevel\":%d,"
            "\"isScheduled\":%s,"
            "\"assignedOT\":%d,"
            "\"startTime\":\"%s\""
            "}",
            surgeries[i].surgeryID, surgeries[i].patientID,
            surgeryTypeName(surgeries[i].surgeryType), surgeries[i].assignedSurgeonID,
            surgeries[i].requiredNurses, surgeries[i].estimatedDuration,
            surgeries[i].recoveryTime, equipName(surgeries[i].equipmentType),
            surgeries[i].priorityLevel, surgeries[i].isScheduled ? "true" : "false",
            surgeries[i].assignedOT, time_buf);
        
        strcat(json_data, surgery_info);
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "Surgeries retrieved", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/emergency - Insert emergency surgery
int handle_emergency(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    Surgery emergency = {0};
    json_object *patient_obj, *surgeon_obj, *nurses_obj;
    json_object *duration_obj, *recovery_obj, *equipment_obj;
    
    if (json_object_object_get_ex(obj, "patientID", &patient_obj) &&
        json_object_object_get_ex(obj, "assignedSurgeonID", &surgeon_obj) &&
        json_object_object_get_ex(obj, "requiredNurses", &nurses_obj) &&
        json_object_object_get_ex(obj, "estimatedDuration", &duration_obj) &&
        json_object_object_get_ex(obj, "recoveryTime", &recovery_obj) &&
        json_object_object_get_ex(obj, "equipmentType", &equipment_obj)) {
        
        emergency.patientID = json_object_get_int(patient_obj);
        emergency.assignedSurgeonID = json_object_get_int(surgeon_obj);
        emergency.requiredNurses = json_object_get_int(nurses_obj);
        emergency.estimatedDuration = json_object_get_int(duration_obj);
        emergency.recoveryTime = json_object_get_int(recovery_obj);
        emergency.equipmentType = json_object_get_int(equipment_obj);
        
        bool success = insertEmergencySurgery(&emergency);
        if (success) {
            char json_data[256];
            snprintf(json_data, sizeof(json_data), "{\"surgeryID\":%d}", emergency.surgeryID);
            send_json_response(connection, "success", "Emergency surgery scheduled successfully", json_data, MHD_HTTP_CREATED);
        } else {
            send_json_response(connection, "error", "Failed to schedule emergency surgery", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

// GET /api/payroll - Calculate and get payroll
int handle_payroll(struct MHD_Connection *connection) {
    calculateSalaries();
    
    char json_data[MAX_RESPONSE_LEN] = "[";
    int first = 1;
    
    for (int i = 0; i < numPayrolls; i++) {
        if (!first) strcat(json_data, ",");
        first = 0;
        
        char payroll_info[512];
        snprintf(payroll_info, sizeof(payroll_info),
            "{"
            "\"staffID\":%d,"
            "\"staffType\":\"%s\","
            "\"name\":\"%s\","
            "\"baseHours\":%.2f,"
            "\"hourlyRate\":%.2f,"
            "\"overtimeHours\":%.2f,"
            "\"overtimeRate\":%.2f,"
            "\"emergencyBonus\":%.2f,"
            "\"nightShiftBonus\":%.2f,"
            "\"finalSalary\":%.2f"
            "}",
            payrolls[i].staffID, payrolls[i].staffType, payrolls[i].name,
            payrolls[i].baseHours, payrolls[i].hourlyRate,
            payrolls[i].overtimeHours, payrolls[i].overtimeRate,
            payrolls[i].emergencyBonus, payrolls[i].nightShiftBonus,
            payrolls[i].finalSalary);
        
        strcat(json_data, payroll_info);
    }
    
    strcat(json_data, "]");
    send_json_response(connection, "success", "Payroll calculated", json_data, MHD_HTTP_OK);
    return MHD_YES;
}

// POST /api/maintenance/schedule - Schedule maintenance
int handle_maintenance_schedule(struct MHD_Connection *connection, const char *request_data) {
    json_object *obj = json_tokener_parse(request_data);
    if (!obj) {
        send_json_response(connection, "error", "Invalid JSON", "{}", MHD_HTTP_BAD_REQUEST);
        return MHD_YES;
    }
    
    json_object *ot_obj, *start_obj, *duration_obj;
    
    if (json_object_object_get_ex(obj, "otID", &ot_obj) &&
        json_object_object_get_ex(obj, "startSlot", &start_obj) &&
        json_object_object_get_ex(obj, "duration", &duration_obj)) {
        
        int otID = json_object_get_int(ot_obj);
        int startSlot = json_object_get_int(start_obj);
        int duration = json_object_get_int(duration_obj);
        
        int otIndex = otID - 1;
        if (otIndex >= 0 && otIndex < numOTs) {
            scheduleMaintenance(otIndex, startSlot, duration);
            send_json_response(connection, "success", "Maintenance scheduled successfully", "{}", MHD_HTTP_OK);
        } else {
            send_json_response(connection, "error", "Invalid OT ID", "{}", MHD_HTTP_BAD_REQUEST);
        }
    } else {
        send_json_response(connection, "error", "Missing required fields", "{}", MHD_HTTP_BAD_REQUEST);
    }
    
    json_object_put(obj);
    return MHD_YES;
}

/* ──────────────────────────────────────────
   MAIN REQUEST HANDLER
────────────────────────────────────────── */

enum MHD_Result request_handler(void *cls, struct MHD_Connection *connection,
                               const char *url, const char *method,
                               const char *version, const char *upload_data,
                               size_t *upload_data_size, void **con_cls) {
    
    static int dummy;
    const char *page = cls;
    
    // Handle CORS preflight
    if (strcmp(method, "OPTIONS") == 0) {
        send_cors_response(connection);
        return MHD_YES;
    }
    
    if (&dummy != *con_cls) {
        *con_cls = &dummy;
        return MHD_YES;
    }
    
    *con_cls = NULL;
    
    // Read POST data if present
    char *request_data = NULL;
    if (*upload_data_size > 0) {
        request_data = malloc(*upload_data_size + 1);
        memcpy(request_data, upload_data, *upload_data_size);
        request_data[*upload_data_size] = '\0';
        *upload_data_size = 0;
    }
    
    // Route the request
    if (strcmp(method, "GET") == 0) {
        if (strcmp(url, "/api/status") == 0) {
            return handle_status(connection);
        } else if (strcmp(url, "/api/schedule") == 0) {
            return handle_get_schedule(connection);
        } else if (strcmp(url, "/api/surgeons") == 0) {
            return handle_get_surgeons(connection);
        } else if (strcmp(url, "/api/nurses") == 0) {
            return handle_get_nurses(connection);
        } else if (strcmp(url, "/api/ots") == 0) {
            return handle_get_ots(connection);
        } else if (strcmp(url, "/api/surgeries") == 0) {
            return handle_get_surgeries(connection);
        } else if (strcmp(url, "/api/payroll") == 0) {
            return handle_payroll(connection);
        }
    } else if (strcmp(method, "POST") == 0) {
        if (strcmp(url, "/api/demo/load") == 0) {
            return handle_load_demo(connection);
        } else if (strcmp(url, "/api/clear") == 0) {
            return handle_clear_data(connection);
        } else if (strcmp(url, "/api/schedule/generate") == 0) {
            return handle_generate_schedule(connection);
        } else if (strcmp(url, "/api/surgeons") == 0) {
            return handle_add_surgeon(connection, request_data);
        } else if (strcmp(url, "/api/nurses") == 0) {
            return handle_add_nurse(connection, request_data);
        } else if (strcmp(url, "/api/ots") == 0) {
            return handle_add_ot(connection, request_data);
        } else if (strcmp(url, "/api/surgeries") == 0) {
            return handle_add_surgery(connection, request_data);
        } else if (strcmp(url, "/api/emergency") == 0) {
            return handle_emergency(connection, request_data);
        } else if (strcmp(url, "/api/maintenance/schedule") == 0) {
            return handle_maintenance_schedule(connection, request_data);
        }
    }
    
    // Free request data
    if (request_data) {
        free(request_data);
    }
    
    // 404 Not Found
    send_json_response(connection, "error", "Endpoint not found", "{}", MHD_HTTP_NOT_FOUND);
    return MHD_YES;
}

/* ──────────────────────────────────────────
   SERVER INITIALIZATION AND CLEANUP
────────────────────────────────────────── */

int start_web_server(void) {
    daemon = MHD_start_daemon(MHD_USE_INTERNAL_POLLING_THREAD, PORT, NULL, NULL,
                             &request_handler, NULL, MHD_OPTION_END);
    
    if (!daemon) {
        fprintf(stderr, "Failed to start web server on port %d\n", PORT);
        return 1;
    }
    
    printf("Hospital OT Scheduling System Web Server started on port %d\n", PORT);
    printf("API endpoints available at http://localhost:%d/api/\n", PORT);
    return 0;
}

void stop_web_server(void) {
    if (daemon) {
        MHD_stop_daemon(daemon);
        daemon = NULL;
        printf("Web server stopped\n");
    }
}

/* ──────────────────────────────────────────
   MAIN FUNCTION
────────────────────────────────────────── */

int main(void) {
    printf("Starting Hospital OT Scheduling System Web Server...\n");
    
    // Initialize the hospital system
    initializeSystem();
    
    // Start the web server
    if (start_web_server() != 0) {
        return 1;
    }
    
    printf("Server is running. Press Ctrl+C to stop.\n");
    
    // Keep the server running
    while (1) {
        sleep(1);
    }
    
    // Cleanup (never reached in this simple implementation)
    stop_web_server();
    return 0;
}
