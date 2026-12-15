/*
=========================
Project Detail Page
=========================
*/

import { useNavigate, useParams } from "react-router";

import ProjectDetail from "../components/ProjectDetail";
import SimplePage from "./SimplePage";

function ProjectDetailPage({ projects, currentUser, onEditProject, onAction }) {
	const { projectId } = useParams();
	const navigate = useNavigate();

	const selectedProject = projects.find((project) => {
		return String(project.id) === String(projectId);
	});

	if (!selectedProject) {
		return <SimplePage title="Project Not Found" />;
	}

	return (
		<ProjectDetail
			key={selectedProject.id}
			project={selectedProject}
			onAction={onAction}
			currentUser={currentUser}
			onBack={() => navigate("/projects")}
			onEdit={() => onEditProject(selectedProject)}
		/>
	);
}

export default ProjectDetailPage;