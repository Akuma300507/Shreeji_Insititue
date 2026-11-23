/**
 * Utility to export data to an Excel-compatible CSV file.
 * Includes UTF-8 BOM (\uFEFF) so Microsoft Excel natively opens
 * special characters, accents, and Indian Rupee / names without corruption.
 */

export function exportAdmissionsToExcel(admissions, filename = "Shreeji_Institute_Admissions") {
  if (!admissions || admissions.length === 0) {
    alert("No admission records to export.");
    return false;
  }

  const headers = [
    "Academic Year",
    "Student ID / Roll No",
    "Admission Date",
    "Applicant Full Name",
    "Relation",
    "Father's / Husband's Name",
    "Date of Birth",
    "Gender",
    "Category",
    "Complete Address",
    "Pincode",
    "Contact No",
    "E-Mail",
    "Program Name",
    "Batch Timing",
    "Training Start Date",
    "SSC Board / Univ",
    "SSC Year",
    "SSC %",
    "HSC Board / Univ",
    "HSC Year",
    "HSC %",
    "Degree Board / Univ",
    "Degree Year",
    "Degree %",
    "Total Course Fees (Rs)",
    "Paid Fees (Rs)",
    "Pending Balance (Rs)",
    "Login Email",
    "Login Password",
    "Has Passport Photo",
    "Admitted By Staff",
  ];

  const escapeCell = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = admissions.map((adm) => {
    const totalFee = Number(adm.totalFee || adm.courseTotalFees || 0);
    const paidFee = Number(adm.paidFees || adm.paidFee || 0);
    const pendingFee = Math.max(0, totalFee - paidFee);

    const ssc = adm.qualifications?.ssc || {};
    const hsc = adm.qualifications?.hsc || {};
    const degree = adm.qualifications?.degree || {};

    return [
      escapeCell(adm.academicYear || (adm.admissionDate ? adm.admissionDate.slice(0, 4) : "2026")),
      escapeCell(adm.studentId || adm.rollNumber || adm.applicationNumber || "—"),
      escapeCell(adm.admissionDate || adm.registrationDate || "—"),
      escapeCell(adm.fullName || adm.name || "—"),
      escapeCell(adm.relationType || "Father"),
      escapeCell(adm.parentName || adm.fatherOrHusbandName || "—"),
      escapeCell(adm.dob || "—"),
      escapeCell(adm.gender || "—"),
      escapeCell(adm.category || "General"),
      escapeCell(adm.address || adm.area || "—"),
      escapeCell(adm.pincode || "—"),
      escapeCell(adm.contactNo || adm.mobile || "—"),
      escapeCell(adm.email || "—"),
      escapeCell(adm.programName || adm.className || adm.classOrCourse || "—"),
      escapeCell(adm.batchTiming || adm.preferredTiming || "—"),
      escapeCell(adm.trainingStartDate || "—"),
      escapeCell(ssc.board || adm.sscBoard || "—"),
      escapeCell(ssc.year || adm.sscYear || "—"),
      escapeCell(ssc.percentage ? `${ssc.percentage}%` : adm.sscPercentage || "—"),
      escapeCell(hsc.board || adm.hscBoard || "—"),
      escapeCell(hsc.year || adm.hscYear || "—"),
      escapeCell(hsc.percentage ? `${hsc.percentage}%` : adm.hscPercentage || "—"),
      escapeCell(degree.board || adm.degreeBoard || "—"),
      escapeCell(degree.year || adm.degreeYear || "—"),
      escapeCell(degree.percentage ? `${degree.percentage}%` : adm.degreePercentage || "—"),
      escapeCell(totalFee),
      escapeCell(paidFee),
      escapeCell(pendingFee),
      escapeCell(adm.generatedCredentials?.email || adm.email || "—"),
      escapeCell(adm.generatedCredentials?.password || adm.password || "—"),
      escapeCell(adm.photo ? "Yes" : "No"),
      escapeCell(adm.admittedByStaff || "Staff"),
    ].join(",");
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
