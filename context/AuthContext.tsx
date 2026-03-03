"use client";

/* ──────────────────────────────────────────────────────────
 *  AuthContext.tsx — Firebase authentication state provider
 *
 *  Provides:
 *    • user object (Firebase User | null)
 *    • loading state
 *    • loginWithGoogle()
 *    • loginWithEmail(email, password)
 *    • signupWithEmail(email, password, displayName)
 *    • logout()
 *
 *  Persistent session via Firebase Auth state observer.
 *  Writes user profile to Firestore on first login.
 * ────────────────────────────────────────────────────────── */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { FirestoreUser } from "@/lib/types";

// ── Types ─────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

// ── Context ───────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Google Provider (singleton) ───────────────────────────

const googleProvider = new GoogleAuthProvider();

// ── Helper: Upsert user profile in Firestore ──────────────

async function upsertUserProfile(user: User): Promise<void> {
  const userRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    // First-time login — create profile
    const profile: FirestoreUser = {
      uid: user.uid,
      displayName: user.displayName ?? "Anonymous",
      email: user.email ?? "",
      photoURL: user.photoURL ?? null,
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
    };
    await setDoc(userRef, profile);
  } else {
    // Returning user — update last login
    await setDoc(userRef, { lastLoginAt: Date.now() }, { merge: true });
  }
}

// ── Provider Component ────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen to auth state changes (persistent session)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);

      // Upsert Firestore profile on login
      if (firebaseUser) {
        try {
          await upsertUserProfile(firebaseUser);
        } catch (err) {
          console.error("[Auth] Failed to upsert user profile:", err);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // ── Google Sign-In ───────────────────────────────────────

  const loginWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await upsertUserProfile(result.user);
    } catch (err) {
      console.error("[Auth] Google sign-in failed:", err);
      throw err;
    }
  }, []);

  // ── Email/Password Login ─────────────────────────────────

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await upsertUserProfile(result.user);
    } catch (err) {
      console.error("[Auth] Email login failed:", err);
      throw err;
    }
  }, []);

  // ── Email/Password Signup ────────────────────────────────

  const signupWithEmail = useCallback(
    async (email: string, password: string, displayName: string) => {
      try {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        // Set display name on the Firebase Auth profile
        await updateProfile(result.user, { displayName });
        await upsertUserProfile(result.user);
      } catch (err) {
        console.error("[Auth] Email signup failed:", err);
        throw err;
      }
    },
    []
  );

  // ── Logout ───────────────────────────────────────────────

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("[Auth] Logout failed:", err);
      throw err;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithGoogle,
        loginWithEmail,
        signupWithEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}
