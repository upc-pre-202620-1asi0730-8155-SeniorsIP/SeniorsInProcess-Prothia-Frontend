/**
 * Parses RFC 9457 ProblemDetails and ASP.NET Core ValidationProblemDetails
 * from Axios error responses into a consistent, UI-safe structure.
 *
 * @param {any} error - Caught error (AxiosError or Error).
 * @returns {{ status: number|null, title: string, detail: string, errors: Object<string, string[]>|null, message: string }}
 */
export function parseProblemDetails(error) {
    const response = error?.response;
    const status = response?.status ?? error?.status ?? null;
    const data = response?.data;

    let title = '';
    let detail = '';
    let fieldErrors = null;

    if (data && typeof data === 'object') {
        title = typeof data.title === 'string' ? data.title : '';
        detail = typeof data.detail === 'string' ? data.detail : '';
        if (data.errors && typeof data.errors === 'object') {
            fieldErrors = data.errors;
        }
        if (!detail && typeof data.message === 'string') {
            detail = data.message;
        }
    } else if (typeof data === 'string' && data.trim()) {
        detail = data.trim();
    }

    let flattenedErrors = '';
    if (fieldErrors) {
        const parts = [];
        for (const value of Object.values(fieldErrors)) {
            if (Array.isArray(value)) {
                parts.push(...value.map(String));
            } else if (value) {
                parts.push(String(value));
            }
        }
        flattenedErrors = parts.filter(Boolean).join(' ');
    }

    const message =
        detail ||
        flattenedErrors ||
        title ||
        (error?.message && typeof error.message === 'string' ? error.message : '') ||
        (status ? `HTTP error ${status}` : 'Unexpected error');

    return {
        status,
        title: title || 'Error',
        detail: detail || flattenedErrors || message,
        errors: fieldErrors,
        message
    };
}

/**
 * Attaches normalized RFC 9457 `problemDetails` and `userMessage` properties
 * to an Error instance without mutating original response data.
 *
 * @param {any} error - Error to normalize.
 * @returns {Error} Normalized error instance.
 */
export function normalizeHttpError(error) {
    const problemDetails = parseProblemDetails(error);
    const target = error instanceof Error ? error : new Error(problemDetails.message);
    target.problemDetails = problemDetails;
    target.userMessage = problemDetails.message;
    if (error?.response && !target.response) {
        target.response = error.response;
    }
    if (problemDetails.status != null && target.status == null) {
        target.status = problemDetails.status;
    }
    return target;
}
