/*
=========================
Project Grid Component
=========================
*/

import ProjectCard from "./ProjectCard";

function ProjectGrid({ projects, currentUser, onDeleteProject }) {
	if (projects.length === 0) {
		return (
			<div className="empty-state">
				<h3>No projects found.</h3>
				<p>Try another search or create a project.</p>
			</div>
		);
	}

	return (
		<div className="project-grid">
			{projects.map((project) => {
				return (
					<ProjectCard
						key={project.id}
						project={project}
						currentUser={currentUser}
						onDeleteProject={onDeleteProject}
					/>
				);
			})}
		</div>
	);
}

export default ProjectGrid;