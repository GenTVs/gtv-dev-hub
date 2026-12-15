import { Link } from "react-router";
import { useAuth } from "../context/useAuth";

function ProfilePage({ projects }) {
	const { user } = useAuth();

	const owned = projects.filter((item) => item.ownerId === user.id);

	return (
		<div className="profile-card">
			<h1>{user.username}</h1>

			<div className="profile-details">
				<div>
					<span>Username</span>
					<strong>{user.username}</strong>
				</div>

				<div>
					<span>Email</span>
					<strong>{user.email}</strong>
				</div>

				<div>
					<span>Member Since</span>
					<strong>{new Date(user.createdAt.includes(" ") ? user.createdAt.replace(" ", "T") + "Z" : user.createdAt).toLocaleString()}</strong>
				</div>
			</div>
			<h2>Your projects ({owned.length})</h2>
			{!owned.length && <p>Create a project or fork one to see it here.</p>}
			{owned.map((item) => (
				<p key={item.id}><Link to={"/project/" + item.id}>{item.name}</Link> · {item.visibility}</p>
			))}
			<Link to="/stars">Starred projects ({projects.filter((item) => item.starred).length})</Link>
		</div>
	);
}

export default ProfilePage;