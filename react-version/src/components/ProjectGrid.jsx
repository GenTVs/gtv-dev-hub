/*
=========================
Project Grid Component
=========================
*/

import ProjectCard from "./ProjectCard";

function ProjectGrid({ projects, currentUser, onDeleteProject, onSelectProject }) {
	if (projects.length === 0) {
		return (
			<div className="empty-state">
				<h3>No projects found.</h3>
				<p>Try another search keyword or status filter.</p>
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
						onSelectProject={onSelectProject}
					/>
				);
			})}
		</div>
	);
}

export default ProjectGrid;