import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  detectDevice,
  getOrInitDeviceId,
  getOrInitSessionId,
  regenerateSession,
} from "../services/deviceSessionService.js";

const DeviceSessionContext = createContext(null);

export function DeviceSessionProvider({ children }) {
  const [deviceId] = useState(() => getOrInitDeviceId());
  const [sessionId, setSessionId] = useState(() => getOrInitSessionId());
  const [physicalDevice, setPhysicalDevice] = useState(() => detectDevice());

  // Keep physical device traits synchronized on window resize
  useEffect(() => {
    const handleResize = () => {
      setPhysicalDevice(detectDevice());
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  const handleRegenerateSession = useCallback(() => {
    const newSid = regenerateSession();
    setSessionId(newSid);
    return newSid;
  }, []);

  const value = {
    sessionId,
    deviceId,
    physicalDevice,
    regenerateSession: handleRegenerateSession,
  };

  return (
    <DeviceSessionContext.Provider value={value}>
      {children}
    </DeviceSessionContext.Provider>
  );
}

export function useDeviceSession() {
  const ctx = useContext(DeviceSessionContext);
  if (!ctx) {
    throw new Error("useDeviceSession must be used within a DeviceSessionProvider");
  }
  return ctx;
}
