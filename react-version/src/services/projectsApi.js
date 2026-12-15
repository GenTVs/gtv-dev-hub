import { getAuthToken } from "../utils/authStorage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

export async function projectRequest(path, method = "GET", data) {
	const token = getAuthToken();
	const headers = {};

	if (data !== undefined) headers["Content-Type"] = "application/json";
	if (token) headers.Authorization = "Bearer " + token;

	const url = API_BASE_URL + "/projects" + (path ? "/" + path : "");
	const response = await fetch(url, {
		method,
		headers,
		body: JSON.stringify(data)
	});

	if (response.status === 401 && token && token === getAuthToken()) {
		window.dispatchEvent(new Event("sessionExpired"));
	}

	const result = await response.json();
	if (!response.ok) throw new Error(result.message || "The API request failed.");
	return result;
}

export function getProjects() {
	return projectRequest("");
}

export function createProject(data) {
	return projectRequest("", "POST", data);
}

export function updateProject(id, data) {
	return projectRequest(id, "PUT", data);
}

export function deleteProject(id) {
	return projectRequest(id, "DELETE");
}
