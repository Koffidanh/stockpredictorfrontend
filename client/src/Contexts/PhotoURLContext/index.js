import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import { API } from '../../utils/API';

const PhotoURLContext = createContext(null);
export const usePhotoURL = () => useContext(PhotoURLContext);
export const PhotoURLContextProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [photoURLImage, setPhotoURLImage] = useState([]);
  useEffect(() => {
    let active = true;
    if (!currentUser) { setPhotoURLImage([]); return; }
    API.getUser(currentUser.uid)
      .then((res) => { if (active) setPhotoURLImage(res.data); })
      .catch((error) => console.error('Unable to load profile image:', error.response?.status || error.message));
    return () => { active = false; };
  }, [currentUser?.uid]);
  return <PhotoURLContext.Provider value={[photoURLImage, setPhotoURLImage]}>{children}</PhotoURLContext.Provider>;
};
