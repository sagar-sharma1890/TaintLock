(() => {
  const settings = window.TAINTLOCK_SUPABASE_CONFIG || {};
  const projectUrl = typeof settings.url === "string" ? settings.url.trim() : "";
  const publishableKey = typeof settings.publishableKey === "string" ? settings.publishableKey.trim() : "";
  const validProjectUrl = (() => {
    try {
      const parsed = new URL(projectUrl);
      return parsed.protocol === "https:" ||
        (parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname));
    } catch (error) {
      return false;
    }
  })();
  const isBrowserSafeKey = (key) => {
    if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
    const encodedPayload = key.split(".")[1];
    if (!encodedPayload) return false;
    try {
      const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
      const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
      return payload.role === "anon";
    } catch (error) {
      return false;
    }
  };
  const configured = validProjectUrl && isBrowserSafeKey(publishableKey);
  const clientLibraryLoaded = typeof window.supabase?.createClient === "function";
  const authPage = document.querySelector("[data-auth-page]");
  const protectedPage = document.querySelector("[data-protected-page]");

  if (!authPage && !protectedPage) return;

  const status = document.getElementById("auth-message");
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
  const userFacingAuthError = (error, fallback = "Account access failed. Please try again.") => {
    const message = error?.message || fallback;
    const code = error?.code || "";
    if (/over_email_send_rate_limit/i.test(code) || /email.*rate limit|rate limit.*email/i.test(message)) {
      return "Supabase temporarily blocked another authentication email. Check your inbox for an earlier confirmation message and avoid retrying. The built-in email service allows 2 messages per hour for the whole project; configure custom SMTP in Supabase Auth settings for reliable demo emails.";
    }
    return message;
  };

  if (!configured || !clientLibraryLoaded) {
    if (authPage) {
      document.getElementById("auth-form")?.addEventListener("submit", (event) => event.preventDefault());
      document.getElementById("password-reset-form")?.addEventListener("submit", (event) => event.preventDefault());
      showStatus(clientLibraryLoaded
        ? "Supabase is not connected yet. Add a valid project URL and browser-safe publishable key in supabase-config.js."
        : "The Supabase client did not load. Check the network connection and reload this page.", "error");
    }
    if (protectedPage) {
      window.location.replace("signin.html?next=download.html");
    }
    return;
  }

  const client = window.supabase.createClient(projectUrl, publishableKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });

  if (authPage) {
    const authForm = document.getElementById("auth-form");
    const resetForm = document.getElementById("password-reset-form");
    const controls = document.getElementById("auth-mode-controls");
    const passwordField = document.getElementById("auth-password");
    const forgotButton = document.getElementById("forgot-password");
    const backButton = document.getElementById("back-to-signin");
    const submitLabel = document.getElementById("auth-submit-label");
    const title = document.getElementById("auth-title");
    const description = document.getElementById("auth-description");
    const emailField = document.getElementById("auth-email");
    let mode = "signin";

    const openResetForm = () => {
      authForm.hidden = true;
      controls.hidden = true;
      resetForm.hidden = false;
      title.textContent = "Choose a new password";
      description.textContent = "Set a new password for your TaintLock account.";
      clearStatus();
    };

    const setMode = (nextMode) => {
      mode = nextMode;
      authForm.hidden = false;
      resetForm.hidden = true;
      controls.hidden = nextMode === "recovery";
      passwordField.closest(".form-field").hidden = nextMode === "recovery";
      passwordField.required = nextMode !== "recovery";
      passwordField.autocomplete = nextMode === "signup" ? "new-password" : "current-password";
      forgotButton.hidden = nextMode !== "signin";
      backButton.hidden = nextMode !== "recovery";
      title.textContent = nextMode === "signup" ? "Create your account" :
        nextMode === "recovery" ? "Reset your password" : "Welcome to TaintLock";
      description.textContent = nextMode === "signup" ? "Create an account with your email and password." :
        nextMode === "recovery" ? "We’ll email you a secure password reset link." : "Sign in to continue to the TaintLock browser prototype.";
      submitLabel.textContent = nextMode === "signup" ? "Create account" :
        nextMode === "recovery" ? "Send reset link" : "Sign in";
      controls.querySelectorAll("[data-auth-mode]").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.authMode === nextMode));
      });
      clearStatus();
    };

    controls.querySelectorAll("[data-auth-mode]").forEach((button) => {
      button.addEventListener("click", () => setMode(button.dataset.authMode));
    });

    forgotButton.addEventListener("click", () => setMode("recovery"));
    backButton.addEventListener("click", () => setMode("signin"));

    authForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearStatus();
      const email = emailField.value.trim();
      const password = passwordField.value;
      const submit = authForm.querySelector("button[type=submit]");
      submit.disabled = true;

      try {
        if (mode === "signup") {
          const { data, error } = await client.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: new URL("signin.html", window.location.href).href }
          });
          if (error) throw error;
          if (data.session) {
            window.location.assign("download.html");
            return;
          }
          showStatus("Check your inbox for the confirmation link, then sign in here.");
        } else if (mode === "recovery") {
          const { error } = await client.auth.resetPasswordForEmail(email, {
            redirectTo: new URL("signin.html?mode=reset", window.location.href).href
          });
          if (error) throw error;
          showStatus("If an account exists for that address, Supabase will send a password reset link.");
        } else {
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
          window.location.assign("download.html");
          return;
        }
      } catch (error) {
        showStatus(userFacingAuthError(error), "error");
      } finally {
        submit.disabled = false;
      }
    });

    resetForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearStatus();
      const password = document.getElementById("new-password").value;
      const confirmation = document.getElementById("confirm-password").value;
      if (password !== confirmation) {
        showStatus("The passwords do not match.", "error");
        return;
      }

      const submit = resetForm.querySelector("button[type=submit]");
      submit.disabled = true;
      try {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await client.auth.signOut({ scope: "local" });
        window.location.assign("signin.html?password-updated=1");
      } catch (error) {
        showStatus(userFacingAuthError(error, "Could not update the password. Request a new reset link and try again."), "error");
      } finally {
        submit.disabled = false;
      }
    });

    const resetRequested = new URLSearchParams(window.location.search).get("mode") === "reset";
    client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (resetRequested && event === "INITIAL_SESSION")) {
        openResetForm();
      } else if (!resetRequested && session && (event === "INITIAL_SESSION" || event === "SIGNED_IN")) {
        window.location.replace("download.html");
      }
    });

    if (resetRequested) {
      openResetForm();
    } else {
      setMode("signin");
      if (new URLSearchParams(window.location.search).has("password-updated")) {
        showStatus("Your password was updated. Sign in with the new password.");
      }
    }
  }

  if (protectedPage) {
    const emailLabel = document.getElementById("current-user-email");
    const signOutButton = document.getElementById("sign-out");

    const redirectToSignIn = () => window.location.replace("signin.html?next=download.html");
    client.auth.getUser().then(({ data, error }) => {
      if (error || !data.user) {
        redirectToSignIn();
        return;
      }
      emailLabel.textContent = data.user.email || "Signed in";
      signOutButton.hidden = false;
      protectedPage.hidden = false;
    }).catch(redirectToSignIn);

    client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") redirectToSignIn();
    });

    signOutButton.addEventListener("click", async () => {
      signOutButton.disabled = true;
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) {
        signOutButton.disabled = false;
        emailLabel.textContent = "Sign out failed. Try again.";
        return;
      }
      redirectToSignIn();
    });
  }
})();
