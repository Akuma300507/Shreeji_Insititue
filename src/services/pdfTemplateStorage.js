// Service to persist and manage the uploaded admission form PDF template.
// Keeps the uploaded PDF in IndexedDB (with localStorage fallback) so it
// stays permanently saved until explicitly removed by the user.

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { apiGet, apiPut, apiDelete, getAuthToken } from "./apiClient.js";

const DB_NAME = "shreeji_admission_pdf_db";
const STORE_NAME = "pdf_templates";
const TEMPLATE_KEY = "admission_template";

function openDb() {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      resolve(null);
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

/** Save an uploaded PDF File permanently */
export async function savePdfTemplate(file) {
  const buffer = await file.arrayBuffer();
  const meta = {
    name: file.name,
    size: file.size,
    type: file.type,
    updatedAt: Date.now(),
  };

  // Also prepare base64 and sync to MongoDB if authenticated
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  if (getAuthToken()) {
    apiPut("/pdf-template", { meta, base64Data: base64 }).catch((err) =>
      console.warn("Could not sync PDF template to MongoDB:", err.message)
    );
  }

  const db = await openDb();
  if (db) {
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put({ buffer, meta }, TEMPLATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      localStorage.setItem("shreeji_pdf_template_meta", JSON.stringify(meta));
      window.dispatchEvent(new Event("shreeji_pdf_template_changed"));
      return meta;
    } catch (err) {
      console.warn("IndexedDB save failed, falling back to localStorage", err);
    }
  }

  // Fallback to base64 localStorage
  localStorage.setItem("shreeji_pdf_template_base64", base64);
  localStorage.setItem("shreeji_pdf_template_meta", JSON.stringify(meta));
  window.dispatchEvent(new Event("shreeji_pdf_template_changed"));
  return meta;
}

/** Retrieve the stored custom PDF template */
export async function getPdfTemplate() {
  const metaRaw = localStorage.getItem("shreeji_pdf_template_meta");
  const meta = metaRaw ? JSON.parse(metaRaw) : null;

  if (meta) {
    const db = await openDb();
    if (db) {
      try {
        const res = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readonly");
          const store = tx.objectStore(STORE_NAME);
          const req = store.get(TEMPLATE_KEY);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (res && res.buffer) {
          return { buffer: res.buffer, meta };
        }
      } catch (err) {
        console.warn("IndexedDB read failed", err);
      }
    }

    const base64 = localStorage.getItem("shreeji_pdf_template_base64");
    if (base64) {
      const resp = await fetch(base64);
      const buffer = await resp.arrayBuffer();
      return { buffer, meta };
    }
  }

  // Fallback to MongoDB cloud template if authenticated (cross-device sync)
  if (getAuthToken()) {
    try {
      const res = await apiGet("/pdf-template");
      if (res?.template?.base64Data && res?.template?.meta) {
        const resp = await fetch(res.template.base64Data);
        const buffer = await resp.arrayBuffer();
        localStorage.setItem("shreeji_pdf_template_meta", JSON.stringify(res.template.meta));
        return { buffer, meta: res.template.meta };
      }
    } catch {
      // ignore if unauthenticated or missing
    }
  }

  return null;
}

/** Remove the stored PDF template */
export async function removePdfTemplate() {
  if (getAuthToken()) {
    apiDelete("/pdf-template").catch(() => {});
  }
  localStorage.removeItem("shreeji_pdf_template_meta");
  localStorage.removeItem("shreeji_pdf_template_base64");
  const db = await openDb();
  if (db) {
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.delete(TEMPLATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn("IndexedDB delete failed", err);
    }
  }
  window.dispatchEvent(new Event("shreeji_pdf_template_changed"));
}

/** Subscribe to changes in the active PDF template */
export function watchPdfTemplate(callback) {
  const handler = async () => {
    const current = await getPdfTemplate();
    callback(current);
  };
  window.addEventListener("shreeji_pdf_template_changed", handler);
  handler();
  return () => window.removeEventListener("shreeji_pdf_template_changed", handler);
}

/**
 * Overlay student registration details and staff-filled details onto
 * the uploaded PDF template.
 */
export async function fillPdfAdmissionForm(pdfBuffer, data) {
  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const pages = pdfDoc.getPages();
  const firstPage = pages[0];
  const { height } = firstPage.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const color = rgb(0, 0, 0);

  const draw = (text, x, y, size = 10, isBold = true) => {
    if (!text && text !== 0) return;
    firstPage.drawText(String(text), {
      x,
      y,
      size,
      font: isBold ? fontBold : fontRegular,
      color,
    });
  };

  // Form No (top)
  draw(data.formNo || "9363", 140, height - 150, 10.5);

  // Admission Date
  draw(data.admissionDate || "", 140, height - 177, 9);

  // Date of Birth
  draw(data.dob || "", 440, height - 177, 9);

  // Full Name of Applicant
  draw((data.fullName || "").toUpperCase(), 195, height - 198, 9.5);

  // Father's or Husband's Name
  if (data.guardianType === "Husband") {
    draw("✓", 108, height - 219, 10);
  } else {
    draw("✓", 53, height - 219, 10);
  }
  draw((data.parentName || "").toUpperCase(), 235, height - 219, 9.5);

  // Program Name
  draw((data.programName || "").toUpperCase(), 165, height - 240, 9.5);

  // Category
  draw((data.category || "General").toUpperCase(), 85, height - 261, 8.5);

  // Gender Checkbox
  if ((data.gender || "").toLowerCase() === "female") {
    draw("✓", 468, height - 261, 10);
  } else {
    draw("✓", 422, height - 261, 10);
  }

  // Address
  draw((data.addressLine1 || "").toUpperCase(), 165, height - 282, 8.5);
  if (data.addressLine2) {
    draw((data.addressLine2 || "").toUpperCase(), 60, height - 302, 8.5);
  }

  // Pin Code, Contact No, Email
  draw(data.pinCode || "", 105, height - 324, 8.5);
  draw(data.contactNo || "", 275, height - 324, 8.5);
  draw(data.email || "", 395, height - 324, 8);

  // Qualifying Examination Table
  // SSC
  draw(data.sscBoard || "", 170, height - 378, 8.5);
  draw(data.sscYear || "", 345, height - 378, 8.5);
  draw(data.sscPercentage || "", 435, height - 378, 8.5);

  // HSC / Inter
  draw(data.hscBoard || "", 170, height - 396, 8.5);
  draw(data.hscYear || "", 345, height - 396, 8.5);
  draw(data.hscPercentage || "", 435, height - 396, 8.5);

  // Degree
  draw(data.degreeBoard || "", 170, height - 414, 8.5);
  draw(data.degreeYear || "", 345, height - 414, 8.5);
  draw(data.degreePercentage || "", 435, height - 414, 8.5);

  // Declaration Date
  draw(data.declarationDate || "", 90, height - 558, 8.5);

  // OFFICE USE ONLY
  // Form No (bottom)
  draw(data.formNo || "9363", 140, height - 578, 9.5);

  // Student Name
  draw((data.fullName || "").toUpperCase(), 145, height - 601, 9);

  // Training Start Date
  draw(data.trainingStartDate || "", 440, height - 601, 8.5);

  // Program Name (bottom)
  draw((data.programName || "").toUpperCase(), 145, height - 621, 9);

  // Batch Time
  draw(data.batchTime || "", 365, height - 621, 8);

  // Fees
  draw(`Rs. ${data.courseTotalFees || ""}`, 160, height - 642, 8.5);
  draw(`Rs. ${data.paidFees || "0"}`, 280, height - 642, 8.5);
  draw(data.feesDate || "", 410, height - 642, 8.5);

  // Staff Sign
  draw(data.staffSign || "", 300, height - 662, 8.5);

  return await pdfDoc.save();
}
