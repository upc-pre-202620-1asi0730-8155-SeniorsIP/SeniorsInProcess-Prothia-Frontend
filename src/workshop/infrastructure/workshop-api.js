import { BaseApi } from "../../shared/infrastructure/base-api.js";
import { BaseEndpoint } from "../../shared/infrastructure/base-endpoint.js";

const workshopApiUrl               = import.meta.env.VITE_WORKSHOP_API_URL || import.meta.env.VITE_PROTHIA_PLATFORM_API_URL_1 || import.meta.env.VITE_PROTHIA_PLATFORM_API_URL;
const prosthesesEndpointPath       = import.meta.env.VITE_PROSTHESES_ENDPOINT_PATH || "/prostheses";
const mechanicalAlertsEndpointPath = import.meta.env.VITE_MECHANICAL_ALERTS_ENDPOINT_PATH || "/mechanical-alerts";
const maintenancesEndpointPath     = import.meta.env.VITE_MAINTENANCES_ENDPOINT_PATH || import.meta.env.VITE_MAINTENANCE_SCHEDULES_ENDPOINT_PATH || "/maintenance-schedules";

/**
 * Infrastructure gateway for Workshop / Profiles & Asset bounded-context endpoints.
 *
 * @class WorkshopApi
 * @extends BaseApi
 */
export class WorkshopApi extends BaseApi {
    /** @type {BaseEndpoint} */
    #prosthesesEndpoint;
    /** @type {BaseEndpoint} */
    #mechanicalAlertsEndpoint;
    /** @type {BaseEndpoint} */
    #maintenancesEndpoint;

    constructor() {
        super(workshopApiUrl);
        this.#prosthesesEndpoint = new BaseEndpoint(this, prosthesesEndpointPath);
        this.#mechanicalAlertsEndpoint = new BaseEndpoint(this, mechanicalAlertsEndpointPath);
        this.#maintenancesEndpoint = new BaseEndpoint(this, maintenancesEndpointPath);
    }

    getProstheses() {
        return this.#prosthesesEndpoint.getAll();
    }

    getProsthesisById(id) {
        return this.#prosthesesEndpoint.getById(id);
    }

    createProsthesis(resource) {
        return this.#prosthesesEndpoint.create(resource);
    }

    associateProsthesis(id, patientName, clinicName) {
        return this.http.put(`${prosthesesEndpointPath}/${id}/associations`, { patientName, clinicName });
    }

    getMechanicalAlerts() {
        return this.#mechanicalAlertsEndpoint.getAll();
    }

    resolveMechanicalAlert(id) {
        return this.http.put(`${mechanicalAlertsEndpointPath}/${id}/resolutions`);
    }

    getMaintenances() {
        return this.#maintenancesEndpoint.getAll();
    }

    getMaintenanceSchedules() {
        return this.#maintenancesEndpoint.getAll();
    }

    createMaintenance(resource) {
        return this.#maintenancesEndpoint.create(resource);
    }

    completeMaintenance(id, notes) {
        return this.http.put(`${maintenancesEndpointPath}/${id}/completions`, { notes: notes || '' });
    }
}
