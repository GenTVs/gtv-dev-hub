import { useAuth } from "../context/AuthContext";

function ProfilePage() {
	const { user } = useAuth();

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
					<strong>{new Date(user.createdAt).toLocaleString()}</strong>
				</div>
			</div>
		</div>
	);
}

export default ProfilePage;