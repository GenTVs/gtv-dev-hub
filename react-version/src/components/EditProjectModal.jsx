/*
=========================
Edit Project Modal Component
=========================
*/

import { useState } from "react";

function EditProjectModal({ project, onUpdateProject, onClose }) {
	const [projectName, setProjectName] = useState(project.name);
	const [projectDesc, setProjectDesc] = useState(project.description);
	const [projectStatus, setProjectStatus] = useState(project.status);
	const [projectVisibility, setProjectVisibility] = useState(project.visibility);

	async function handleSubmit() {
		if (!projectName.trim() || !projectDesc.trim()) {
			alert("Please fill in project name and description.");
			return;
		}

		await onUpdateProject({
			...project,
			name: projectName,
			description: projectDesc,
			status: projectStatus,
			visibility: projectVisibility,
		});
	}

	return (
		<div className="modal-overlay">
			<div className="modal">
				<h2>Edit Project</h2>

				<input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} />

				<textarea value={projectDesc} onChange={(e) => setProjectDesc(e.target.value)} />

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
						Save Changes
					</button>

					<button className="secondary-btn" onClick={onClose}>
						Cancel
					</button>
				</div>
			</div>
		</div>
	);
}

export default EditProjectModal;