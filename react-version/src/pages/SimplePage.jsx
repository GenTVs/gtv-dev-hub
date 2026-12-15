import { Link } from "react-router";
/*
=========================
Simple Page Component
=========================
*/

function SimplePage({ title }) {
	return (
		<div className="simple-page">
			<h1>{title}</h1>
			<Link className="primary-btn" to="/projects">Explore projects</Link>
		</div>
	);
}

export default SimplePage;