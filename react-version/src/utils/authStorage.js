const AUTH_TOKEN_KEY = "gtv-dev-hub-auth-token";

export function getAuthToken() {
	return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function saveAuthToken(token) {
	localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function removeAuthToken() {
	localStorage.removeItem(AUTH_TOKEN_KEY);
}