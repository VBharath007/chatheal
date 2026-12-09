"use client";

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { api } from "./api";

export type SocialProvider = "google" | "facebook" | "apple";

type FirebaseWebConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
};

const envConfig: FirebaseWebConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

let cachedConfig: FirebaseWebConfig | null =
  envConfig.apiKey && envConfig.authDomain && envConfig.projectId
    ? envConfig
    : null;

async function resolveFirebaseConfig(): Promise<FirebaseWebConfig> {
  if (cachedConfig) return cachedConfig;
  try {
    const remote = await api("/auth/social/config");
    if (remote?.apiKey && remote?.authDomain && remote?.projectId) {
      cachedConfig = remote;
      return remote;
    }
  } catch {}
  throw new Error(
    "Google, Facebook & Apple Sign-In requires Firebase Web configuration (NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID).",
  );
}

export async function signInWithSocialProvider(
  providerName: SocialProvider,
): Promise<{ idToken: string; provider: SocialProvider }> {
  const firebaseConfig = await resolveFirebaseConfig();
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);

  let provider;
  if (providerName === "google") {
    provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
  } else if (providerName === "facebook") {
    provider = new FacebookAuthProvider();
    provider.addScope("email");
  } else {
    provider = new OAuthProvider("apple.com");
    provider.addScope("email");
    provider.addScope("name");
  }

  const cred = await signInWithPopup(auth, provider);
  const idToken = await cred.user.getIdToken();
  return { idToken, provider: providerName };
}
