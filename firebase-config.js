// Firebase Web App configuration is public and safe to use in browser code.
// Copy these values from Firebase Console > Project settings > Your apps.
// Never put a service-account key or other private server credential here.
export const firebaseConfig = {
  apiKey: "AIzaSyDFYeAf2wvrTY6hXTsU-b7MBFzak0SLRyo",
  authDomain: "taintlock-1890.firebaseapp.com",
  projectId: "taintlock-1890",
  appId: "1:67305198530:web:4d4b4a135856671af63c5b"
};

export const isFirebaseConfigured = ["apiKey", "authDomain", "projectId", "appId"]
  .every((key) => {
    const value = firebaseConfig[key];
    return typeof value === "string" && value.trim() && !value.includes("YOUR_");
  });
