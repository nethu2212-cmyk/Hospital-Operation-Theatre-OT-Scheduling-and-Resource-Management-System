// Hospital OT Scheduling System - API Client
// Handles communication with C backend

class APIClient {
    constructor() {
        this.baseURL = 'http://localhost:8080/api';
        this.timeout = 10000; // 10 seconds timeout
    }

    // Generic HTTP request method
    async request(endpoint, method = 'GET', data = null) {
        const url = `${this.baseURL}${endpoint}`;
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (data && method !== 'GET') {
            options.body = JSON.stringify(data);
        }

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);

            const response = await fetch(url, {
                ...options,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            const responseData = await response.json();
            return responseData;

        } catch (error) {
            if (error.name === 'AbortError') {
                throw new Error('Request timeout. Please check if the backend server is running.');
            }
            throw error;
        }
    }

    // System status
    async getStatus() {
        return await this.request('/status');
    }

    // Demo data operations
    async loadDemoData() {
        return await this.request('/demo/load', 'POST');
    }

    async clearAllData() {
        return await this.request('/clear', 'POST');
    }

    // Schedule operations
    async generateSchedule() {
        return await this.request('/schedule/generate', 'POST');
    }

    async getSchedule() {
        return await this.request('/schedule');
    }

    // Surgeon operations
    async addSurgeon(surgeonData) {
        return await this.request('/surgeons', 'POST', surgeonData);
    }

    async getSurgeons() {
        return await this.request('/surgeons');
    }

    async deleteSurgeon(surgeonID) {
        return await this.request(`/surgeons/${surgeonID}`, 'DELETE');
    }

    // Nurse operations
    async addNurse(nurseData) {
        return await this.request('/nurses', 'POST', nurseData);
    }

    async getNurses() {
        return await this.request('/nurses');
    }

    async deleteNurse(nurseID) {
        return await this.request(`/nurses/${nurseID}`, 'DELETE');
    }

    // OT operations
    async addOT(otData) {
        return await this.request('/ots', 'POST', otData);
    }

    async getOTs() {
        return await this.request('/ots');
    }

    async deleteOT(otID) {
        return await this.request(`/ots/${otID}`, 'DELETE');
    }

    // Surgery operations
    async addSurgery(surgeryData) {
        return await this.request('/surgeries', 'POST', surgeryData);
    }

    async getSurgeries() {
        return await this.request('/surgeries');
    }

    async deleteSurgery(surgeryID) {
        return await this.request(`/surgeries/${surgeryID}`, 'DELETE');
    }

    // Emergency operations
    async insertEmergency(emergencyData) {
        return await this.request('/emergency', 'POST', emergencyData);
    }

    // Payroll operations
    async calculatePayroll() {
        return await this.request('/payroll');
    }

    // Maintenance operations
    async scheduleMaintenance(maintenanceData) {
        return await this.request('/maintenance/schedule', 'POST', maintenanceData);
    }

    // Health check
    async healthCheck() {
        try {
            const response = await this.request('/status');
            return { healthy: true, data: response };
        } catch (error) {
            return { healthy: false, error: error.message };
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIClient;
}
