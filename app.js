
window.onload = () => {
  const user = localStorage.getItem("connecthubUser");
  if (user) {
    showApp(user);
  } else {
    document.getElementById("authModal").classList.remove("hidden");
  }
};

function loginUser() {
  const username = document.getElementById("username").value.trim();
  if (username) {
    localStorage.setItem("connecthubUser", username);
    document.getElementById("authModal").classList.add("hidden");
    showApp(username);
  }
}

function logoutUser() {
  localStorage.removeItem("connecthubUser");
  location.reload();
}

function showApp(username) {
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("userName").innerText = username;
  applyProfile();
  loadPosts();
}

function addPost() {
  const postText = document.getElementById("postInput").value.trim();
  if (!postText) return;

  const username = localStorage.getItem("connecthubUser");
  const posts = JSON.parse(localStorage.getItem("connecthubPosts") || "[]");

  const newPost = {
    user: username,
    content: postText,
    time: new Date().toLocaleString()
  };

  posts.unshift(newPost);
  localStorage.setItem("connecthubPosts", JSON.stringify(posts));
  document.getElementById("postInput").value = "";
  loadPosts();
}

function loadPosts() {
  const posts = JSON.parse(localStorage.getItem("connecthubPosts") || "[]");
  const feed = document.getElementById("newsFeed");
  feed.innerHTML = "";

  posts.forEach(post => {
    const div = document.createElement("div");
    div.className = "p-4 bg-white dark:bg-gray-700 rounded-lg shadow";
    div.innerHTML = `
      <strong>${post.user}</strong><br>
      <small class="text-sm text-gray-400">${post.time}</small>
      <p class="mt-2">${post.content}</p>
    `;
    feed.appendChild(div);
  });
}

function openProfileEditor() {
  const profile = JSON.parse(localStorage.getItem("connecthubProfile") || "{}");
  document.getElementById("avatarInput").value = profile.avatar || "";
  document.getElementById("bioInput").value = profile.bio || "";
  document.getElementById("profileModal").classList.remove("hidden");
}

function closeProfileEditor() {
  document.getElementById('profileModal').classList.add('hidden');
}

function saveProfile() {
  const avatarUrl = document.getElementById('avatarInput').value;
  const bio = document.getElementById('bioInput').value;

  const profile = { avatar: avatarUrl, bio: bio };
  localStorage.setItem("connecthubProfile", JSON.stringify(profile));

  document.getElementById('userAvatar').src = avatarUrl;

  const bioCard = document.getElementById("bioDisplay");
  if (bio) {
    bioCard.innerHTML = `<p>${bio}</p>`;
    bioCard.classList.remove("hidden");
  } else {
    bioCard.classList.add("hidden");
  }

  closeProfileEditor();
}

function applyProfile() {
  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem("connecthubProfile")) || {};
  } catch (e) {
    localStorage.removeItem("connecthubProfile");
    profile = {};
  }

  const avatar = profile.avatar || "https://via.placeholder.com/100?text=User";
  const bio = profile.bio || "";

  document.getElementById("userAvatar").src = avatar;

  const bioCard = document.getElementById("bioDisplay");
  if (bio) {
    bioCard.innerHTML = `<p>${bio}</p>`;
    bioCard.classList.remove("hidden");
  } else {
    bioCard.classList.add("hidden");
  }
}
