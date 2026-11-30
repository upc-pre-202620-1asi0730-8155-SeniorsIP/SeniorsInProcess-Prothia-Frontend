import { SignInResource } from "./sign-in.resource.js";

/**
 * Maps authentication endpoint responses into IAM infrastructure resources.
 *
 * @class SignInAssembler
 */
export class SignInAssembler {
    /**
     * @param {import('axios').AxiosResponse<Object>} response - HTTP response from sign-in endpoint.
     * @returns {SignInResource|null} Parsed resource when the response is successful; otherwise null.
     */
    static toResourceFromResponse(response) {
        if (!response || (response.status !== 200 && response.status !== 201)) {
            return null;
        }
        if (!response.data || typeof response.data !== 'object') {
            return null;
        }
        return new SignInResource(response.data);
    }
}
