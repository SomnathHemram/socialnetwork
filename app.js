// app.js (ES module)

// 1) Firebase SDK imports (modular)
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp,
  collection, addDoc, query, orderBy, onSnapshot, limit
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import {
  getStorage, ref, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";

// 2) TODO: paste your Firebase web config here
const firebaseConfig = {
  apiKey: "AIzaSyC2oJGAAS0yJLyN2bIquoyNJIuF2eJVU9w",
  authDomain: "socialnetwork-3572e.firebaseapp.com",
 projectId: "socialnetwork-3572e",
  storageBucket: "socialnetwork-3572e.firebasestorage.app",
  messagingSenderId: "972185002081",
  appId: "1:972185002081:web:0b91a001d3c7d3a2654a20",
  
};

// 3) Init Firebase services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// 4) UI elements
const authModal = document.getElementById("authModal");
const appRoot = document.getElementById("app");
const googleBtn = document.getElementById("googleBtn");
const logoutBtn = document.getElementById("logoutBtn");
const postBtn = document.getElementById("postBtn");
const postInput = document.getElementById("postInput");
const newsFeed = document.getElementById("newsFeed");
const editProfileBtn = document.getElementById("editProfileBtn");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const cancelProfileBtn = document.getElementById("cancelProfileBtn");

const userAvatar = document.getElementById("userAvatar");
const userName = document.getElementById("userName");
const bioDisplay = document.getElementById("bioDisplay");

const profileModal = document.getElementById("profileModal");
const avatarFile = document.getElementById("avatarFile");
const avatarInput = document.getElementById("avatarInput");
const bioInput = document.getElementById("bioInput");

// 5) Auth handlers
googleBtn?.addEventListener("click", async () => {
  const provider = new GoogleAuthProvider();
  await signInWithPopup(auth, provider);
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
});

// 6) App state
let feedUnsub = null;

// 7) Auth state listener
onAuthStateChanged(auth, async (user) => {
  if (user) {
    authModal.classList.add("hidden");
    appRoot.classList.remove("hidden");

    // Ensure user doc exists
    await ensureUserDoc(user);

    // Load profile UI
    await applyProfile(user.uid);

    // Start feed listener
    startFeed();

    // Optional: migrate old local posts once
    await migrateLocalPosts(user);
  } else {
    appRoot.classList.add("hidden");
    authModal.classList.remove("hidden");
    // Stop feed listener
    if (feedUnsub) { feedUnsub(); feedUnsub = null; }
  }
});

// 8) Ensure user profile doc exists
async function ensureUserDoc(user) {
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      displayName: user.displayName || "Anonymous",
      avatar: user.photoURL || "",
      bio: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
}

// 9) Render profile
async function applyProfile(uid) {
  const userRef = doc(db, "users", uid);
  const snap = await getDoc(userRef);

  const data = snap.data() || {};
  userName.textContent = data.displayName || "User";
  const avatar = data.avatar || "https://via.placeholder.com/100?text=User";
  userAvatar.src = avatar;

  if (data.bio) {
    bioDisplay.innerHTML = `<p>${escapeHtml(data.bio)}</p>`;
    bioDisplay.classList.remove("hidden");
  } else {
    bioDisplay.classList.add("hidden");
  }
}

// 10) Edit profile modal
editProfileBtn?.addEventListener("click", async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const snap = await getDoc(doc(db, "users", uid));
  const data = snap.data() || {};
  avatarInput.value = data.avatar || "";
  bioInput.value = data.bio || "";
  avatarFile.value = "";
  profileModal.classList.remove("hidden");
});
cancelProfileBtn?.addEventListener("click", () => {
  profileModal.classList.add("hidden");
});

// 11) Save profile
saveProfileBtn?.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return;

  let avatarUrl = avatarInput.value.trim();
  // If a file is chosen, upload it
  if (avatarFile.files?.[0]) {
    const fileRef = ref(storage, `avatars/${user.uid}`);
    await uploadBytes(fileRef, avatarFile.files[0]);
    avatarUrl = await getDownloadURL(fileRef);
  }

  await updateDoc(doc(db, "users", user.uid), {
    avatar: avatarUrl,
    bio: bioInput.value.slice(0, 300), // small limit
    updatedAt: serverTimestamp()
  });

  await applyProfile(user.uid);
  profileModal.classList.add("hidden");
});

// 12) Posts: add + realtime render
postBtn?.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return;
  const text = postInput.value.trim();
  if (!text) return;

  const uSnap = await getDoc(doc(db, "users", user.uid));
  const u = uSnap.data() || {};

  await addDoc(collection(db, "posts"), {
    uid: user.uid,
    author: u.displayName || user.displayName || "User",
    avatar: u.avatar || user.photoURL || "",
    content: text.slice(0, 1000),
    createdAt: serverTimestamp()
  });

  postInput.value = "";
});

function startFeed() {
  if (feedUnsub) { feedUnsub(); }
  const q = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(100));
  feedUnsub = onSnapshot(q, (snap) => {
    newsFeed.innerHTML = "";
    snap.forEach(docSnap => {
      const p = docSnap.data();
      const el = document.createElement("div");
      el.className = "p-4 bg-white dark:bg-gray-700 rounded-lg shadow";
      const time = p.createdAt?.toDate?.() ? p.createdAt.toDate().toLocaleString() : "Just now";
      el.innerHTML = `
        <div class="flex items-start gap-3">
          <img src="${escapeAttr(p.avatar || 'https://via.placeholder.com/40?text=U')}"
               class="w-10 h-10 rounded-full object-cover border border-white" alt="Avatar"/>
          <div class="flex-1">
            <div class="flex items-center gap-2">
              <strong>${escapeHtml(p.author || 'User')}</strong>
              <small class="text-sm text-gray-400">${time}</small>
            </div>
            <p class="mt-2 whitespace-pre-wrap break-words">${escapeHtml(p.content || '')}</p>
          </div>
        </div>
      `;
      newsFeed.appendChild(el);
    });
  });
}

// 13) LocalStorage → Firestore migration (runs once per user)
async function migrateLocalPosts(user) {
  try {
    const migratedKey = `migratedPosts_${user.uid}`;
    if (localStorage.getItem(migratedKey)) return;

    const old = JSON.parse(localStorage.getItem("connecthubPosts") || "[]");
    if (!old.length) {
      localStorage.setItem(migratedKey, "1");
      return;
    }

    const uSnap = await getDoc(doc(db, "users", user.uid));
    const u = uSnap.data() || {};
    for (const post of old.slice(0, 200)) {
      await addDoc(collection(db, "posts"), {
        uid: user.uid,
        author: u.displayName || user.displayName || post.user || "User",
        avatar: u.avatar || user.photoURL || "",
        content: String(post.content || "").slice(0, 1000),
        createdAt: serverTimestamp()
      });
    }
    localStorage.setItem(migratedKey, "1");
    // Optional: clear old local posts
    // localStorage.removeItem("connecthubPosts");
  } catch (e) {
    console.warn("Migration skipped:", e);
  }
}

// 14) Simple XSS-safe helpers
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function escapeAttr(str) { return escapeHtml(str).replaceAll("`", "&#x60;"); }
