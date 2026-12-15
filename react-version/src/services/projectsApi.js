import { getAuthToken } from "../utils/authStorage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

function createRequestHeaders(includeJson = false) {
	const headers = {};
	const token = getAuthToken();

	if (includeJson) {
		headers["Content-Type"] = "application/json";
	}

	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}

	return headers;
}

async function handleResponse(response) {
	const data = await response.json();

	if (!response.ok) {
		throw new Error(data.message || "The API request failed.");
	}

	return data;
}

export async function getProjects() {
	const response = await fetch(`${API_BASE_URL}/projects`, {
		headers: createRequestHeaders(),
	});

	return handleResponse(response);
}

export async function getProjectById(projectId) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
		headers: createRequestHeaders(),
	});

	return handleResponse(response);
}

export async function createProject(projectData) {
	const response = await fetch(`${API_BASE_URL}/projects`, {
		method: "POST",
		headers: createRequestHeaders(true),
		body: JSON.stringify(projectData),
	});

	return handleResponse(response);
}

export async function updateProject(projectId, projectData) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
		method: "PUT",
		headers: createRequestHeaders(true),
		body: JSON.stringify(projectData),
	});

	return handleResponse(response);
}

export async function deleteProject(projectId) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
		method: "DELETE",
		headers: createRequestHeaders(),
	});

	return handleResponse(response);
}
export async function projectRequest(path, method = "GET", data) {
	const response = await fetch(API_BASE_URL + "/projects/" + path, {
		method,
		headers: createRequestHeaders(data !== undefined),
		body: JSON.stringify(data)
	});

	return handleResponse(response);
}
