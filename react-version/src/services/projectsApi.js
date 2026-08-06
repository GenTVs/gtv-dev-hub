const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

async function handleResponse(response) {
	const data = await response.json();

	if (!response.ok) {
		throw new Error(data.message || "The API request failed.");
	}

	return data;
}

export async function getProjects() {
	const response = await fetch(`${API_BASE_URL}/projects`);

	return handleResponse(response);
}

export async function getProjectById(projectId) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`);

	return handleResponse(response);
}

export async function createProject(projectData) {
	const response = await fetch(`${API_BASE_URL}/projects`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(projectData),
	});

	return handleResponse(response);
}

export async function updateProject(projectId, projectData) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
		method: "PUT",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(projectData),
	});

	return handleResponse(response);
}

export async function deleteProject(projectId) {
	const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
		method: "DELETE",
	});

	return handleResponse(response);
}