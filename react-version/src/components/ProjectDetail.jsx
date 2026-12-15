import Workspace from "./Workspace";
import { Link } from "react-router";
import { useState } from "react";
/*
=========================
Project Detail Component
=========================
*/

function ProjectDetail({ project, currentUser, onBack, onEdit, onAction }) {
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);

	async function act(action, method) {
		setBusy(true);
		setError("");
		try {
			await onAction(project.id, action, method);
		} catch (error) {
			setError(error.message);
		} finally {
			setBusy(false);
		}
	}

	const isOwner = project.ownerId !== null && project.ownerId === currentUser?.id;

	return (
		<div className="project-detail">
			<h1>{project.name}</h1>

			{project.parentId && <Link to={"/project/" + project.parentId}>Forked from {project.parentName}</Link>}
			<p>{project.description}</p>

			<p className="project-owner">
				{project.ownerUsername ? `Owner: ${project.ownerUsername}` : "Read-only legacy project"}
			</p>

			{!currentUser && <p><Link to="/login">Sign in</Link> to star or fork this project.</p>}
			{currentUser && !isOwner && project.ownerId && <p>You can open and comment on issues. The owner manages branches, pull requests and releases.</p>}
			<div className="project-status">
				<span className={`status-badge ${project.status.toLowerCase()}`}>
					{project.status}
				</span>

				<span>{project.visibility}</span>
			</div>

			<div className="project-meta">
				<span>{project.language}</span>
				<span>⭐ {project.stars}</span>
				<span>🍴 {project.forks}</span>
			</div>

			{error && <p role="alert">{error}</p>}
			<div className="detail-actions">
				{currentUser && (
					<button className="secondary-btn" disabled={busy} onClick={() => act("star", project.starred ? "DELETE" : "PUT")}>
						{project.starred ? "Unstar" : "Star"}
					</button>
				)}
				{currentUser && <button className="secondary-btn" disabled={busy} onClick={() => act("fork", "POST")}>Fork</button>}
				{isOwner && (
					<button className="primary-btn" onClick={onEdit}>
						Edit Project
					</button>
				)}

				<button className="secondary-btn back-btn" onClick={onBack}>
					Back to Projects
				</button>
			</div>
			<h2>README</h2>
			<pre>{project.readme || "No README yet."}</pre>
			<Workspace project={project} user={currentUser} owner={isOwner} />
		</div>
	);
}

export default ProjectDetail;