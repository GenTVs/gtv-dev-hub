/*
=========================
Project Card Component
=========================
*/

import { Link } from "react-router";
import { formatUpdatedAt } from "../utils/formatUpdatedAt";

function ProjectCard({ project, currentUser, onDeleteProject }) {
	const isOwner = project.ownerId !== null && project.ownerId === currentUser?.id;

	return (
		<div className="project-card">
			<div className="project-header">
				<h3 className="project-title"><Link to={"/project/" + project.id}>{project.name}</Link></h3>

				<span className={`project-visibility ${project.visibility.toLowerCase()}`}>
					{project.visibility}
				</span>
			</div>

			<p className="project-desc">{project.description}</p>

			<p className="project-owner">
				{project.ownerUsername ? `Owner: ${project.ownerUsername}` : "Legacy project"}
			</p>

			<div className="project-status">
				<span className={`status-badge ${project.status.toLowerCase()}`}>
					{project.status}
				</span>

				<span className="updated-text">{formatUpdatedAt(project.updatedAt)}</span>
			</div>

			<div className="project-meta">
				<span>{project.language}</span>
				<span>⭐ {project.stars}</span>
				<span>🍴 {project.forks}</span>
			</div>

			{isOwner && (
				<button
					className="delete-project-btn"
					onClick={() => onDeleteProject(project.id)}
				>
					Delete
				</button>
			)}
		</div>
	);
}

export default ProjectCard;