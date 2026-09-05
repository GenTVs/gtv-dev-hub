/*
=========================
Project Modal Component
=========================
*/

import { useState } from "react";

function ProjectModal({ onCreateProject, onClose }) {
	const [projectName, setProjectName] = useState("");
	const [projectDesc, setProjectDesc] = useState("");
	const [projectStatus, setProjectStatus] = useState("Planning");
	const [projectVisibility, setProjectVisibility] = useState("Public");

	async function handleSubmit() {
		if (!projectName.trim() || !projectDesc.trim()) {
			alert("Please fill in project name and description.");
			return;
		}

		await onCreateProject({
			name: projectName,
			description: projectDesc,
			language: "JavaScript",
			status: projectStatus,
			visibility: projectVisibility,
			stars: 0,
			forks: 0,
		});
	}

	return (
		<div className="modal-overlay">
			<div className="modal">
				<h2>Create New Project</h2>

				<input
					type="text"
					placeholder="Project name"
					value={projectName}
					onChange={(e) => setProjectName(e.target.value)}
				/>

				<textarea
					placeholder="Description"
					value={projectDesc}
					onChange={(e) => setProjectDesc(e.target.value)}
				/>

				<select value={projectStatus} onChange={(e) => setProjectStatus(e.target.value)}>
					<option value="Planning">Planning</option>
					<option value="Active">Active</option>
					<option value="Beta">Beta</option>
				</select>

				<select value={projectVisibility} onChange={(e) => setProjectVisibility(e.target.value)}>
					<option value="Public">Public</option>
					<option value="Private">Private</option>
				</select>

				<div className="modal-actions">
					<button className="primary-btn" onClick={handleSubmit}>
						Create
					</button>

					<button className="secondary-btn" onClick={onClose}>
						Cancel
					</button>
				</div>
			</div>
		</div>
	);
}

export default ProjectModal;