import { useState } from "react";
import { Navigate, NavLink, useLocation, useNavigate } from "react-router";

import { useAuth } from "../context/useAuth";

function LoginPage() {
	const [identifier, setIdentifier] = useState("");
	const [password, setPassword] = useState("");
	const [errorMessage, setErrorMessage] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const { user, login } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();

	if (user) {
		return <Navigate to="/overview" replace />;
	}

	async function handleSubmit(e) {
		e.preventDefault();

		setErrorMessage("");
		setIsSubmitting(true);

		try {
			await login({
				identifier,
				password,
			});

			navigate(location.state?.from || "/overview", {
				replace: true,
			});
		} catch (error) {
			setErrorMessage(error.message);
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<div className="auth-card">
			<h1>Sign In</h1>
			<p>Sign in to create and manage your GTV Dev Hub projects.</p>

			<form className="auth-form" onSubmit={handleSubmit}>
				<label>
					Username or Email
					<input
						type="text" autoComplete="username"
						value={identifier}
						onChange={(e) => setIdentifier(e.target.value)}
						required
					/>
				</label>

				<label>
					Password
					<input
						type="password" autoComplete="current-password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
					/>
				</label>

				{errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}

				<button className="primary-btn" type="submit" disabled={isSubmitting}>
					{isSubmitting ? "Signing In..." : "Sign In"}
				</button>
			</form>

			<p className="auth-switch">
				No account yet? <NavLink to="/register">Create one</NavLink>
			</p>
		</div>
	);
}

export default LoginPage;