import { useState } from "react";
import { Navigate, NavLink, useNavigate } from "react-router";

import { useAuth } from "../context/useAuth";

function RegisterPage() {
	const [username, setUsername] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [errorMessage, setErrorMessage] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const { user, register } = useAuth();
	const navigate = useNavigate();

	if (user) {
		return <Navigate to="/overview" replace />;
	}

	async function handleSubmit(e) {
		e.preventDefault();

		setErrorMessage("");

		if (password !== confirmPassword) {
			setErrorMessage("Passwords do not match.");
			return;
		}

		setIsSubmitting(true);

		try {
			await register({
				username,
				email,
				password,
			});

			navigate("/overview", {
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
			<h1>Create Account</h1>
			<p>Create an account to publish and manage your own projects.</p>

			<form className="auth-form" onSubmit={handleSubmit}>
				<label>
					Username
					<input
						type="text" autoComplete="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_\x2D]+"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						required
					/>
				</label>

				<label>
					Email
					<input
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						required
					/>
				</label>

				<label>
					Password
					<input
						type="password" autoComplete="new-password" minLength={8} maxLength={128}
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
					/>
				</label>

				<label>
					Confirm Password
					<input
						type="password" autoComplete="new-password" minLength={8} maxLength={128}
						value={confirmPassword}
						onChange={(e) => setConfirmPassword(e.target.value)}
						required
					/>
				</label>

				{errorMessage && <p className="auth-error" role="alert">{errorMessage}</p>}

				<button className="primary-btn" type="submit" disabled={isSubmitting}>
					{isSubmitting ? "Creating Account..." : "Create Account"}
				</button>
			</form>

			<p className="auth-switch">
				Already have an account? <NavLink to="/login">Sign in</NavLink>
			</p>
		</div>
	);
}

export default RegisterPage;