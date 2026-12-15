import { useEffect, useState } from "react";

import { getCurrentUser, loginUser, registerUser } from "../services/authApi";
import { getAuthToken, removeAuthToken, saveAuthToken } from "../utils/authStorage";

import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
	const [user, setUser] = useState(null);
	const [token, setToken] = useState(getAuthToken);
	const [isAuthLoading, setIsAuthLoading] = useState(Boolean(token));

	useEffect(() => {
		if (!token || user) return;

		let isActive = true;

		async function restoreAuthentication() {
			try {
				const currentUser = await getCurrentUser(token);

				if (isActive) {
					setUser(currentUser);
				}
			} catch {
				if (isActive) {
					removeAuthToken();
					setToken(null);
					setUser(null);
				}
			} finally {
				if (isActive) {
					setIsAuthLoading(false);
				}
			}
		}

		restoreAuthentication();

		return () => {
			isActive = false;
		};
	}, [token, user]);

	useEffect(() => {
		function syncSession() {
			if (token !== getAuthToken()) window.location.reload();
		}

		window.addEventListener("sessionExpired", logout);
		window.addEventListener("storage", syncSession);
		return () => {
			window.removeEventListener("sessionExpired", logout);
			window.removeEventListener("storage", syncSession);
		};
	}, [token]);

	async function login(credentials) {
		const data = await loginUser(credentials);

		saveAuthToken(data.token);
		setToken(data.token);
		setUser(data.user);

		return data.user;
	}

	async function register(userData) {
		const data = await registerUser(userData);

		saveAuthToken(data.token);
		setToken(data.token);
		setUser(data.user);

		return data.user;
	}

	function logout() {
		removeAuthToken();
		setToken(null);
		setUser(null);
	}

	return (
		<AuthContext.Provider
			value={{
				user,
				token,
				isAuthLoading,
				login,
				register,
				logout,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}
