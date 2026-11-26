/**
 * Device Session Service
 * 
 * Provides unique session & device identification, hardware/browser fingerprinting,
 * real-time device category detection (mobile, tablet, laptop/desktop), and session tracking.
 */

const STORAGE_KEYS = {
  DEVICE_ID: "shreeji_unique_device_id",
  SESSION_ID: "shreeji_unique_session_id",
  DEVICE_SESSIONS: "shreeji_device_sessions",
  DEVICE_SIM_MODE: "shreeji_device_sim_mode", // "auto" | "mobile" | "tablet" | "laptop"
  DEVICE_ORIENTATION: "shreeji_device_orientation", // "portrait" | "landscape"
};

/**
 * Detects the current client's physical device category, OS, browser, and hardware traits.
 */
export function detectDevice() {
  if (typeof window === "undefined") {
    return {
      type: "laptop",
      name: "Server / Headless",
      os: "Unknown",
      browser: "Unknown",
      width: 1440,
      height: 900,
      pixelRatio: 1,
      isTouch: false,
      orientation: "landscape",
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const ua = navigator.userAgent || "";
  const isTouch = Boolean(
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    navigator.msMaxTouchPoints > 0
  );

  // OS detection
  let os = "Unknown OS";
  if (/Windows/i.test(ua)) os = "Windows PC / Laptop";
  else if (/Macintosh|Mac OS X/i.test(ua) && !isTouch) os = "macOS (MacBook/iMac)";
  else if (/iPhone|iPod/i.test(ua)) os = "iOS (iPhone)";
  else if (/iPad/i.test(ua) || (isTouch && /Macintosh/i.test(ua))) os = "iPadOS (Apple iPad)";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Linux/i.test(ua)) os = "Linux";

  // Browser detection
  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Google Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Apple Safari";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Opera|OPR\//i.test(ua)) browser = "Opera";

  // Device Category: mobile, tablet, laptop/desktop
  let type = "laptop";
  let name = "Laptop / Desktop Workstation";

  const isMobileUa = /Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTabletUa = /iPad|Tablet|Nexus 7|Nexus 10|SM-T|Tab/i.test(ua);

  if (isTabletUa || (isTouch && width >= 600 && width <= 1024)) {
    type = "tablet";
    name = os.includes("iPad") ? "Apple iPad (Tablet)" : `${os} Tablet`;
  } else if (isMobileUa || width < 768) {
    type = "mobile";
    name = os.includes("iPhone") ? "Apple iPhone (Mobile)" : `${os} Smartphone`;
  } else {
    type = "laptop";
    name = os.includes("Mac") ? "MacBook Laptop" : `${os}`;
  }

  const orientation = width >= height ? "landscape" : "portrait";

  return {
    type, // "mobile" | "tablet" | "laptop"
    name,
    os,
    browser,
    width,
    height,
    pixelRatio: window.devicePixelRatio || 1,
    isTouch,
    orientation,
  };
}

/**
 * Returns or creates a persistent unique Device ID for this client/browser.
 */
export function getOrInitDeviceId() {
  if (typeof window === "undefined" || !window.localStorage) {
    return "DEV-SRV-0001";
  }
  let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
  if (!id) {
    const rand1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const rand2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    id = `DEV-${rand1}-${rand2}`;
    localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
  }
  return id;
}

/**
 * Returns or creates a unique Session ID for the active browser session.
 */
export function getOrInitSessionId() {
  if (typeof window === "undefined") return "SES-2026-DEFAULT";
  let sid = null;
  try {
    sid = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);
    if (!sid) {
      sid = localStorage.getItem(STORAGE_KEYS.SESSION_ID);
    }
  } catch {}

  if (!sid) {
    const yr = new Date().getFullYear();
    const token = Math.random().toString(36).substring(2, 8).toUpperCase();
    sid = `SES-${yr}-${token}`;
    try {
      sessionStorage.setItem(STORAGE_KEYS.SESSION_ID, sid);
      localStorage.setItem(STORAGE_KEYS.SESSION_ID, sid);
    } catch {}
  }
  return sid;
}

/**
 * Regenerates a brand new unique session token.
 */
export function regenerateSession() {
  const yr = new Date().getFullYear();
  const token = Math.random().toString(36).substring(2, 8).toUpperCase();
  const newSid = `SES-${yr}-${token}`;
  try {
    sessionStorage.setItem(STORAGE_KEYS.SESSION_ID, newSid);
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, newSid);
  } catch {}
  return newSid;
}

/**
 * Records or refreshes the active session in local store.
 */
export function recordSessionActivity(user = null) {
  if (typeof window === "undefined" || !window.localStorage) return null;

  const sessionId = getOrInitSessionId();
  const deviceId = getOrInitDeviceId();
  const device = detectDevice();
  const now = Date.now();

  let allSessions = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEVICE_SESSIONS);
    allSessions = raw ? JSON.parse(raw) : [];
  } catch {
    allSessions = [];
  }

  const existingIdx = allSessions.findIndex((s) => s.sessionId === sessionId);
  const sessionRecord = {
    sessionId,
    deviceId,
    userId: user?.id || user?.email || "guest",
    userName: user?.name || "Guest Visitor",
    userRole: user?.role || "visitor",
    institute: user?.institute || "general",
    deviceType: device.type,
    deviceName: device.name,
    os: device.os,
    browser: device.browser,
    resolution: `${device.width}x${device.height}`,
    isCurrentDevice: true,
    ipAddress: "103.24.89.12 (Ahmedabad, IN)",
    startedAt: existingIdx !== -1 ? allSessions[existingIdx].startedAt : now,
    lastActive: now,
  };

  if (existingIdx !== -1) {
    allSessions[existingIdx] = { ...allSessions[existingIdx], ...sessionRecord };
  } else {
    // Keep max 10 recent sessions
    allSessions = [sessionRecord, ...allSessions.slice(0, 9)];
  }

  try {
    localStorage.setItem(STORAGE_KEYS.DEVICE_SESSIONS, JSON.stringify(allSessions));
  } catch {}

  return sessionRecord;
}

/**
 * Retrieves all recorded device sessions.
 */
export function getAllDeviceSessions() {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const currentSid = getOrInitSessionId();
    const raw = localStorage.getItem(STORAGE_KEYS.DEVICE_SESSIONS);
    const list = raw ? JSON.parse(raw) : [];
    return list.map((s) => ({
      ...s,
      isCurrentDevice: s.sessionId === currentSid,
    }));
  } catch {
    return [];
  }
}

/**
 * Terminates a specific device session.
 */
export function terminateDeviceSession(sessionId) {
  if (typeof window === "undefined" || !window.localStorage) return false;
  try {
    const list = getAllDeviceSessions();
    const filtered = list.filter((s) => s.sessionId !== sessionId);
    localStorage.setItem(STORAGE_KEYS.DEVICE_SESSIONS, JSON.stringify(filtered));

    // If current session was terminated, generate a fresh one
    const currentSid = getOrInitSessionId();
    if (sessionId === currentSid) {
      regenerateSession();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Gets the stored simulated device mode ("auto" | "mobile" | "tablet" | "laptop").
 */
export function getSavedSimulatedDevice() {
  if (typeof window === "undefined" || !window.localStorage) return "auto";
  return localStorage.getItem(STORAGE_KEYS.DEVICE_SIM_MODE) || "auto";
}

/**
 * Saves the simulated device mode.
 */
export function setSavedSimulatedDevice(mode) {
  if (typeof window === "undefined" || !window.localStorage) return;
  localStorage.setItem(STORAGE_KEYS.DEVICE_SIM_MODE, mode);
}

/**
 * Gets saved simulated orientation ("portrait" | "landscape").
 */
export function getSavedOrientation() {
  if (typeof window === "undefined" || !window.localStorage) return "portrait";
  return localStorage.getItem(STORAGE_KEYS.DEVICE_ORIENTATION) || "portrait";
}

/**
 * Saves simulated orientation.
 */
export function setSavedOrientation(orient) {
  if (typeof window === "undefined" || !window.localStorage) return;
  localStorage.setItem(STORAGE_KEYS.DEVICE_ORIENTATION, orient);
}
