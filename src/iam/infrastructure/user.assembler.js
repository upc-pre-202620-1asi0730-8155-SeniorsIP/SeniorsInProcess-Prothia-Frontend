import { User } from "../domain/user.entity.js";

/**
 * Maps IAM infrastructure resources into domain entities.
 *
 * @class UserAssembler
 */
export class UserAssembler {
    /**
     * @param {Object} resource - User resource payload.
     * @returns {User} User entity.
     */
    static toEntityFromResource(resource) {
        return new User({ ...(resource || {}) });
    }

    /**
     * @param {import('axios').AxiosResponse<Array<Object>|Object>} response - HTTP response containing user resources.
     * @returns {User[]} Collection of user entities.
     */
    static toEntitiesFromResponse(response) {
        if (!response || (response.status !== 200 && response.status !== 201)) {
            return [];
        }
        const data = response.data;
        const resources = Array.isArray(data)
            ? data
            : (Array.isArray(data?.users) ? data.users : []);

        return resources.map((resource) => this.toEntityFromResource(resource));
    }
}
