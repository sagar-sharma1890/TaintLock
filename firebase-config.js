// Firebase Web App configuration is public and safe to use in browser code.
// Copy these values from Firebase Console > Project settings > Your apps.
// Never put a service-account key or other private server credential here.
export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_WEB_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_FIREBASE_WEB_APP_ID"
};

export const isFirebaseConfigured = ["apiKey", "authDomain", "projectId", "appId"]
  .every((key) => {
    const value = firebaseConfig[key];
    return typeof value === "string" && value.trim() && !value.includes("YOUR_");
  });
