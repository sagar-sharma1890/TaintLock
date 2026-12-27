import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

// Set to false only when you need a temporary local preview without sign-in.
const AUTH_REQUIRED = true;
const DEMO_EMAIL = "xyz@gmail.com";

const isDemoEmail = (email) => String(email || "").trim().toLowerCase() === DEMO_EMAIL;
const isDemoUser = (user) => isDemoEmail(user?.email);
const canUsePrototype = (user) => Boolean(user && (user.emailVerified || isDemoUser(user)));

async function startAuth() {
const authPage = document.querySelector("[data-auth-page]");
const protectedPage = document.querySelector("[data-protected-page]");
if (!authPage && !protectedPage) return;

const status = document.getElementById("auth-message");
const authForm = document.getElementById("auth-form");
const controls = document.getElementById("auth-mode-controls");
const passwordField = document.getElementById("auth-password");
const emailField = document.getElementById("auth-email");
const forgotButton = document.getElementById("forgot-password");
const backButton = document.getElementById("back-to-signin");
const submitLabel = document.getElementById("auth-submit-label");
const title = document.getElementById("auth-title");
const description = document.getElementById("auth-description");

const showStatus = (message, kind = "info") => {
  if (!status) return;
  status.textContent = message;
  status.dataset.kind = kind;
  status.hidden = false;
};

const clearStatus = () => {
  if (!status) return;
  status.textContent = "";
  status.hidden = true;
};

const friendlyError = (error) => {
  switch (error?.code) {
    case "auth/invalid-api-key":
      return "The Firebase Web API key is invalid. Check firebase-config.js.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in is not enabled in Firebase Authentication.";
    case "auth/unauthorized-domain":
      return "Add this site's hostname to Firebase Authentication's Authorized domains.";
    case "auth/email-already-in-use":
      return "An account already uses this email. Switch to Sign in or reset its password.";
    case "auth/weak-password":
      return "Choose a stronger password that meets the Firebase project's password policy.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "The email or password is incorrect.";
    case "auth/too-many-requests":
      return "Firebase temporarily rate-limited repeated requests. Wait before retrying. If you already submitted Create account, the account may exist even if the verification step failed; try Sign in once with the same email and password after the cooldown.";
    case "auth/network-request-failed":
      return "Firebase could not be reached. Check your connection and try again.";
    default:
      return error?.message || "Account access failed. Please try again.";
  }
};

if (!AUTH_REQUIRED) {
  if (authPage) {
    controls.hidden = true;
    emailField.closest(".form-field").hidden = true;
    passwordField.closest(".form-field").hidden = true;
    emailField.required = false;
    passwordField.required = false;
    emailField.autocomplete = "off";
    passwordField.autocomplete = "off";
    forgotButton.hidden = true;
    backButton.hidden = true;
    title.textContent = "Preview access";
    description.textContent = "Authentication is temporarily off while the site is in preview.";
    submitLabel.textContent = "Sign in";
    const badge = authPage.querySelector(".demo-badge");
    if (badge) badge.textContent = "PREVIEW";
    authForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      window.location.assign("download.html");
    });
    showStatus("Preview mode is on. Click Sign in to open the download page.", "info");
  }

  if (protectedPage) {
    document.getElementById("current-user-email").textContent = "Preview mode";
    document.getElementById("sign-out").hidden = true;
    protectedPage.hidden = false;
  }
  return;
}

const { initializeApp } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js");
const {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut
} = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");

let mode = "signin";
let creatingAccount = false;

const setMode = (nextMode) => {
  mode = nextMode;
  if (!authForm || !controls || !passwordField) return;

  controls.hidden = nextMode === "recovery";
  passwordField.closest(".form-field").hidden = nextMode === "recovery";
  passwordField.required = nextMode !== "recovery";
  passwordField.autocomplete = nextMode === "signup" ? "new-password" : "current-password";
  forgotButton.hidden = nextMode !== "signin";
  backButton.hidden = nextMode !== "recovery";
  title.textContent = nextMode === "signup" ? "Create your account" :
    nextMode === "recovery" ? "Reset your password" : "Welcome to TaintLock";
  description.textContent = nextMode === "signup" ? "Create an account with your email and password." :
    nextMode === "recovery" ? "We’ll email you a secure password reset link." :
      "Sign in to continue to the TaintLock browser prototype.";
  submitLabel.textContent = nextMode === "signup" ? "Create account" :
    nextMode === "recovery" ? "Send reset link" : "Sign in";

  controls.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.authMode === nextMode));
  });
  clearStatus();
};

controls?.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.authMode));
});
forgotButton?.addEventListener("click", () => {
  if (isDemoEmail(emailField?.value)) {
    showStatus("Password reset is unavailable for the unverified demo address. Use the password chosen when the demo account was created.", "info");
    return;
  }
  setMode("recovery");
});
backButton?.addEventListener("click", () => setMode("signin"));
setMode("signin");

if (!isFirebaseConfigured) {
  authForm?.addEventListener("submit", (event) => event.preventDefault());
  if (authPage) {
    showStatus("Firebase is not connected yet. Add your Firebase Web App values to firebase-config.js.", "error");
  }
  if (protectedPage) {
    window.location.replace("signin.html?setup=firebase");
  }
  return;
}

let auth;
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  await setPersistence(auth, browserLocalPersistence);
} catch (error) {
  if (authPage) {
    showStatus(friendlyError(error), "error");
    authForm?.addEventListener("submit", (event) => event.preventDefault());
  }
  if (protectedPage) {
    window.location.replace("signin.html?setup=firebase");
  }
  return;
}

const emailActionSettings = (modeValue) => ({
  url: new URL(`signin.html?mode=${modeValue}`, window.location.href).href
});

if (authPage) {
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "verified") {
    showStatus("Your email is verified. Sign in to continue.", "success");
  } else if (params.get("mode") === "reset") {
    showStatus("Your password reset is complete. Sign in with your new password.", "success");
  } else if (params.get("verify") === "required") {
    showStatus("Verify your email using the link we sent before signing in.", "info");
  }

  authForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearStatus();

    const email = emailField.value.trim();
    const password = passwordField.value;
    const submit = authForm.querySelector("button[type=submit]");
    submit.disabled = true;

    try {
      if (mode === "signup") {
        creatingAccount = true;
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        try {
          if (!isDemoUser(credential.user)) {
            await sendEmailVerification(credential.user, emailActionSettings("verified"));
          }
        } finally {
          await signOut(auth);
        }
        setMode("signin");
        emailField.value = email;
        showStatus(
          isDemoEmail(email)
            ? "Demo account created. This demo address does not receive email; sign in here with the password you chose."
            : "Account created. Check your inbox for the verification link, then sign in here.",
          "success"
        );
      } else if (mode === "recovery") {
        await sendPasswordResetEmail(auth, email, emailActionSettings("reset"));
        showStatus("If an account exists for that address, Firebase sent a password reset link. Open it to choose a new password, then return here.", "success");
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        if (!credential.user.emailVerified && !isDemoUser(credential.user)) {
          let verificationError;
          try {
            await sendEmailVerification(credential.user, emailActionSettings("verified"));
          } catch (error) {
            verificationError = error;
          }
          await signOut(auth);
          if (verificationError) throw verificationError;
          showStatus("Your email is not verified yet. We sent a fresh verification link; check your inbox.", "info");
          return;
        }
        window.location.assign("download.html");
        return;
      }
    } catch (error) {
      showStatus(friendlyError(error), "error");
    } finally {
      creatingAccount = false;
      submit.disabled = false;
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (canUsePrototype(user) && !creatingAccount) {
      window.location.replace("download.html");
    }
  });
}

if (protectedPage) {
  const emailLabel = document.getElementById("current-user-email");
  const signOutButton = document.getElementById("sign-out");

  onAuthStateChanged(auth, async (user) => {
    if (!canUsePrototype(user)) {
      if (user) await signOut(auth).catch(() => {});
      window.location.replace("signin.html?verify=required");
      return;
    }

    emailLabel.textContent = user.email || "Signed in";
    signOutButton.hidden = false;
    protectedPage.hidden = false;
  });

  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    try {
      await signOut(auth);
      window.location.replace("signin.html");
    } catch (error) {
      signOutButton.disabled = false;
      emailLabel.textContent = friendlyError(error);
    }
  });
}
}

void startAuth().catch(() => {});
