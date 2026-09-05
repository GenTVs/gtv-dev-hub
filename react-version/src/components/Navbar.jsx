/*
=========================
Navbar Component
=========================
*/

import { NavLink } from "react-router";

function Navbar({
	showSearch,
	searchValue,
	onSearchChange,
	onSearchSubmit,
	user,
	onLogout,
}) {
	function handleKeyDown(e) {
		if (e.key === "Enter") {
			onSearchSubmit();
		}
	}

	return (
		<nav className="navbar">
			<div className="nav-left">
				<h2 className="logo">GTV Dev Hub</h2>
			</div>

			<div className="nav-center">
				{showSearch && (
					<input
						className="search-input"
						type="text"
						placeholder="Search projects..."
						value={searchValue}
						onChange={(e) => onSearchChange(e.target.value)}
						onKeyDown={handleKeyDown}
					/>
				)}
			</div>

			<div className="nav-right">
				<NavLink to="/overview">Home</NavLink>
				<NavLink to="/projects">Explore</NavLink>

				{user ? (
					<>
						<NavLink to="/profile">{user.username}</NavLink>

						<button className="nav-link-button" onClick={onLogout}>
							Logout
						</button>
					</>
				) : (
					<>
						<NavLink to="/login">Login</NavLink>
						<NavLink to="/register">Register</NavLink>
					</>
				)}
			</div>
		</nav>
	);
}

export default Navbar;