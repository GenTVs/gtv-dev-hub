/*
=========================
Sidebar Component
=========================
*/

import { NavLink } from "react-router";

function Sidebar() {
	return (
		<aside className="sidebar">
			<h3 className="sidebar-title">Dashboard</h3>

			<ul className="sidebar-menu">
				<li>
					<NavLink to="/overview">Overview</NavLink>
				</li>

				<li>
					<NavLink to="/projects">Projects</NavLink>
				</li>

				<li>
					<NavLink to="/stars">Stars</NavLink>
				</li>

				<li>
					<NavLink to="/profile">Profile</NavLink>
				</li>
			</ul>
		</aside>
	);
}

export default Sidebar;