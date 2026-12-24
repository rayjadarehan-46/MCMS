const API_BASE_URL = import.meta.env.VITE_API_URL;

export async function apiRequest(endpoint, options = {}) {
    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...options.headers,
            },
        });
    } catch (error) {
        console.error("API Network Error:", error);

        throw new Error(
            "Cannot connect to backend. Check whether the server is running."
        );
    }

    const responseText = await response.text();

    let data = {};

    try {
        data = responseText ? JSON.parse(responseText) : {};
    } catch {
        data = { message: responseText };
    }

    if (!response.ok) {
        console.error("Request URL:", `${API_BASE_URL}${endpoint}`);
        console.error("Status:", response.status);
        console.error("Raw response:", responseText);

        throw new Error(data.message || responseText || `HTTP ${response.status}`);
    }

    return data;
}