import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import firebase from 'firebase/compat/app';
import { auth, provider } from '../../firebase';
import { API } from '../../utils/API';
import Loading from '../../Components/Loading';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loginError, setLoginError] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(
      (user) => { setCurrentUser(user); setAuthLoading(false); },
      (error) => { console.error('Auth state error', error); setCurrentUser(null); setAuthLoading(false); },
    );
    return unsubscribe;
  }, []);

  const ensureBackendUser = async (user) => {
    const payload = {
      uid: user.uid,
      userName: user.displayName || '',
      profileImage: user.photoURL ? [user.photoURL] : [],
    };
    // Idempotent endpoint: creates missing user, returns existing user.
    return (await API.saveUser(payload)).data;
  };

  const signupWithGoogle = async () => {
    setActionLoading(true);
    setLoginError(null);
    try {
      const result = await auth.signInWithPopup(provider);
      if (!result.user) throw new Error('Google did not return a user');
      await ensureBackendUser(result.user);
      navigate('/dashboard');
      return result;
    } catch (error) {
      console.error('Google login / backend initialization failed:', error.response?.status, error.response?.data || error.message);
      setLoginError(error.response?.data?.message || error.message || 'Unable to sign in');
      throw error;
    } finally {
      setActionLoading(false);
    }
  };

  // Legacy methods retained for components that still import them.
  // Remove these once all email/password UI has been retired.
  const signup = async (name, email, password) => {
    setActionLoading(true);
    try {
      const result = await auth.createUserWithEmailAndPassword(email, password);
      await result.user.updateProfile({ displayName: name });
      await ensureBackendUser(result.user);
      return result;
    } finally { setActionLoading(false); }
  };
  const login = (email, password) => auth.signInWithEmailAndPassword(email, password);
  const logout = async () => { await auth.signOut(); navigate('/'); };
  const resetPassword = (email) => auth.sendPasswordResetEmail(email);
  const updateEmail = (email) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    return auth.currentUser.updateEmail(email);
  };
  const updatePassword = (password) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    return auth.currentUser.updatePassword(password);
  };
  const updatePhotoURL = (image) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    return auth.currentUser.updateProfile({ photoURL: image });
  };
  const updateDisplayName = (name) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    return auth.currentUser.updateProfile({ displayName: name });
  };
  const reauthenticate = (password) => {
    const user = auth.currentUser;
    if (!user?.email) throw new Error('No email/password account');
    return user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, password));
  };
  const changePassword = async (oldPassword, newPassword) => {
    await reauthenticate(oldPassword);
    return auth.currentUser.updatePassword(newPassword);
  };
  const deleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('No authenticated user');
    await API.removeUser(user.uid);
    await user.delete();
    navigate('/');
  };

  const value = {
    currentUser, loggedIn: Boolean(currentUser),
    loading: authLoading || actionLoading, loginError,
    signupWithGoogle, signup, login, logout, resetPassword,
    updateEmail, updatePassword, updatePhotoURL, updateDisplayName,
    reauthenticate, changePassword, deleteAccount,
    updatedLoginStatus: () => {}, // auth state is controlled by Firebase
  };
  if (authLoading) return <Loading />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
