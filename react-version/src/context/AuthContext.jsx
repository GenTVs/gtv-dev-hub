import {
	createContext,
	useContext,
	useEffect,
	useState,
} from "react";

import { getCurrentUser, loginUser, registerUser } from "../services/authApi";
import { getAuthToken, removeAuthToken, saveAuthToken } from "../utils/authStorage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
	const [user, setUser] = useState(null);
	const [token, setToken] = useState(getAuthToken);
	const [isAuthLoading, setIsAuthLoading] = useState(true);

	useEffect(() => {
		if (!token) {
			setUser(null);
			setIsAuthLoading(false);
			return;
		}

		let isActive = true;

		async function restoreAuthentication() {
			setIsAuthLoading(true);

			try {
				const currentUser = await getCurrentUser(token);

				if (isActive) {
					setUser(currentUser);
				}
			} catch (error) {
				console.error("Failed to restore authentication:", error);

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

export function useAuth() {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error("useAuth must be used inside AuthProvider.");
	}

	return context;
}