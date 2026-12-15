/*
=========================
GTV Dev Hub - React App
=========================
*/

import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ActivityPanel from "./components/ActivityPanel";
import ProjectModal from "./components/ProjectModal";

import OverviewPage from "./pages/OverviewPage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import SimplePage from "./pages/SimplePage";
import ProjectGrid from "./components/ProjectGrid";
import NotFoundPage from "./pages/NotFoundPage";

import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";

import { useAuth } from "./context/useAuth";

import {
	createProject,
	projectRequest,
	deleteProject as deleteProjectFromApi,
	getProjects,
	updateProject as updateProjectFromApi,
} from "./services/projectsApi";

function App() {
	const { user, isAuthLoading } = useAuth();

	if (isAuthLoading) return <p role="status">Checking authentication...</p>;
	return <Dashboard key={user?.id ?? "guest"} />;
}

function Dashboard() {
	const [projects, setProjects] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [editingProject, setEditingProject] = useState(null);
	const [deleting, setDeleting] = useState(null);

	const [searchInput, setSearchInput] = useState("");
	const [searchQuery, setSearchQuery] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");

	const location = useLocation();
	const navigate = useNavigate();

	const { user, isAuthLoading, logout } = useAuth();

	/*
	=========================
	Load Projects From API
	=========================
	*/

	useEffect(() => {
		if (isAuthLoading) {
			return;
		}

		let active = true;
		async function loadProjectsFromApi() {
			setIsLoading(true);
			setLoadError("");

			try {
				const projectData = await getProjects();

				if (active) setProjects(projectData);
			} catch {
				if (active) setLoadError("Unable to connect to the backend API.");
			} finally {
				if (active) setIsLoading(false);
			}
		}

		loadProjectsFromApi();
		return () => { active = false; };
	}, [loadAttempt, isAuthLoading, user?.id]);

	function handleRetryProjects() {
		setLoadAttempt((currentAttempt) => currentAttempt + 1);
	}

	/*
	=========================
	create-auth protection
	=========================
	*/

	function handleOpenCreateModal() {
		if (!user) {
			navigate("/login");
			return;
		}

		setIsModalOpen(true);
	}

	/*
	=========================
	logout
	=========================
	*/

	function handleLogout() {
		logout();
		setIsModalOpen(false);
		setEditingProject(null);
		navigate("/overview");
	}

	/*
	=========================
	Project Actions
	=========================
	*/

	async function handleSave(data) {
		const saved = editingProject ? await updateProjectFromApi(editingProject.id, data) : await createProject(data);
		setProjects((items) => [saved, ...items.filter((item) => item.id !== saved.id)]);
		if (editingProject) handleRetryProjects();
		setEditingProject(null);
		setIsModalOpen(false);
		navigate("/project/" + saved.id);
	}

	async function handleDelete() {
		await deleteProjectFromApi(deleting);
		setProjects((items) => items.filter((item) => item.id !== deleting));
		setDeleting(null);
		handleRetryProjects();
	}

	async function handleAction(id, action, method) {
		const saved = await projectRequest(id + "/" + action, method);
		if (action === "fork") {
			setProjects((items) => [saved, ...items.map((item) => item.id === id ? { ...item, forks: item.forks + 1 } : item)]);
			navigate("/project/" + saved.id);
			return;
		}
		setProjects((items) => items.map((item) => item.id === saved.id ? saved : item));
	}

	function handleSelectProject(project) {
		navigate(`/project/${project.id}`);
	}

	/*
	=========================
	Search and Filter
	=========================
	*/

	function handleSearchSubmit() {
		setSearchQuery(searchInput.trim());
		navigate("/projects");
	}

	function handleClearSearch() {
		setSearchInput("");
		setSearchQuery("");
	}

	const visibleProjects = projects.filter((project) => {
		const matchesSearch =
			searchQuery === "" ||
			project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
			project.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
			project.language.toLowerCase().includes(searchQuery.toLowerCase());

		const matchesStatus =
			statusFilter === "all" || project.status === statusFilter;

		return matchesSearch && matchesStatus;
	});

	const sectionTitle = searchQuery
		? `Results for "${searchQuery}"`
		: "All Projects";

	const showSearch = location.pathname === "/projects";

	return (
		<div className="app">
			<Navbar
				showSearch={showSearch}
				searchValue={searchInput}
				onSearchChange={setSearchInput}
				onSearchSubmit={handleSearchSubmit}
				user={user}
				onLogout={handleLogout}
			/>

			<main className="main-layout">
				<Sidebar />

				{isLoading ? (
					<section className="content">
						<div className="api-state">
							<h2>Loading projects...</h2>
							<p>Please wait while GTV Dev Hub connects to the backend API.</p>
						</div>
					</section>
				) : loadError ? (
					<section className="content">
						<div className="api-state api-state-error">
							<h2>Backend connection failed</h2>
							<p>{loadError}</p>
							<button className="primary-btn" onClick={handleRetryProjects}>
								Retry
							</button>
						</div>
					</section>
				) : (
					<section className="content">
						<Routes>
							<Route path="/" element={<Navigate to="/overview" replace />} />

							<Route
								path="/overview"
								element={
									<OverviewPage
										projects={projects}
										onOpenCreateModal={handleOpenCreateModal}
										onDeleteProject={setDeleting}
										onSelectProject={handleSelectProject}
										currentUser={user}
									/>
								}
							/>

							<Route
								path="/projects"
								element={
									<ProjectsPage
										projects={visibleProjects}
										sectionTitle={sectionTitle}
										searchQuery={searchQuery}
										statusFilter={statusFilter}
										onStatusFilterChange={setStatusFilter}
										onClearSearch={handleClearSearch}
										onOpenCreateModal={handleOpenCreateModal}
										onDeleteProject={setDeleting}
										onSelectProject={handleSelectProject}
										currentUser={user}
									/>
								}
							/>

							<Route
								path="/project/:projectId"
								element={
									<ProjectDetailPage
										projects={projects}
										onEditProject={setEditingProject}
										onAction={handleAction}
										currentUser={user}
									/>
								}
							/>

							<Route path="/stars" element={
								<ProtectedRoute>
									<h1>Starred Projects</h1>
									{projects.some((item) => item.starred) ? (
										<ProjectGrid projects={projects.filter((item) => item.starred)} currentUser={user} onSelectProject={handleSelectProject} onDeleteProject={setDeleting} />
									) : <p>Star a project on its detail page to save it here.</p>}
								</ProtectedRoute>
							} />
							<Route path="/settings" element={<SimplePage title="Settings" />} />

							<Route
								path="/profile"
								element={
									<ProtectedRoute>
										<ProfilePage />
									</ProtectedRoute>
								}
							/>

							<Route path="/login" element={<LoginPage />} />
							<Route path="/register" element={<RegisterPage />} />

							<Route path="*" element={<NotFoundPage />} />
						</Routes>
					</section>
				)}

				<ActivityPanel projects={projects} />
			</main>

			{(isModalOpen || editingProject || deleting) && (
				<ProjectModal
					project={editingProject}
					deleteName={projects.find((item) => item.id === deleting)?.name}
					onSave={deleting ? handleDelete : handleSave}
					onClose={() => {
						setEditingProject(null);
						setDeleting(null);
						setIsModalOpen(false);
					}}
				/>
			)}
		</div>
	);
}

export default App;