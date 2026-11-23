import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

/**
 * Generates an official 1-page A4 Admission Form PDF for an individual student.
 * Fits strictly onto 1 page (A4: 595.28 x 841.89 pt).
 */
export async function generateStudentAdmissionFormPdf(student, options = {}) {
  const pdfDoc = await PDFDocument.create();
  await appendStudentAdmissionPage(pdfDoc, student, options);
  const pdfBytes = await pdfDoc.save();

  const stdName = (student.name || student.fullName || "Student").replace(/\s+/g, "_");
  const rollNo = (student.rollNumber || student.studentId || "STD").replace(/[^a-zA-Z0-9_-]/g, "");
  const fileName = `Admission_Form_${rollNo}_${stdName}.pdf`;
  downloadPdfBlob(pdfBytes, fileName);
  return pdfBytes;
}

/**
 * Generates a combined multi-page PDF where every student gets exactly 1 page.
 */
export async function generateAllStudentsAdmissionFormsPdf(students, options = {}) {
  if (!Array.isArray(students) || students.length === 0) {
    alert("No students to export.");
    return;
  }

  const pdfDoc = await PDFDocument.create();
  for (let i = 0; i < students.length; i++) {
    await appendStudentAdmissionPage(pdfDoc, students[i], {
      ...options,
      pageNumber: i + 1,
      totalPages: students.length,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const yearTag = options.academicYear && options.academicYear !== "all" ? `_${options.academicYear}` : "";
  const fileName = `Shreeji_Admission_Forms_All${yearTag}.pdf`;
  downloadPdfBlob(pdfBytes, fileName);
  return pdfBytes;
}

/**
 * Appends a single A4 Admission Form page for a student into a PDFDocument.
 */
async function appendStudentAdmissionPage(pdfDoc, student, options = {}) {
  // A4 dimensions in points
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const page = pdfDoc.addPage([pageWidth, pageHeight]);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const primaryRed = rgb(0.85, 0.15, 0.15); // #D92626
  const darkHeading = rgb(0.12, 0.16, 0.22);
  const textBody = rgb(0.2, 0.25, 0.3);
  const textMuted = rgb(0.45, 0.5, 0.55);
  const borderGrey = rgb(0.78, 0.82, 0.86);
  const bgSoft = rgb(0.96, 0.97, 0.98);
  const emeraldGreen = rgb(0.08, 0.55, 0.28);

  const margin = 32;
  const contentWidth = pageWidth - margin * 2;

  // Outer Page Border
  page.drawRectangle({
    x: margin - 6,
    y: margin - 6,
    width: contentWidth + 12,
    height: pageHeight - (margin * 2 - 12),
    borderWidth: 1.5,
    borderColor: primaryRed,
  });

  // Inner decorative border
  page.drawRectangle({
    x: margin - 3,
    y: margin - 3,
    width: contentWidth + 6,
    height: pageHeight - (margin * 2 - 6),
    borderWidth: 0.5,
    borderColor: borderGrey,
  });

  let currentY = pageHeight - margin - 12;

  // Top Institute Header Banner
  page.drawRectangle({
    x: margin,
    y: currentY - 54,
    width: contentWidth,
    height: 54,
    color: rgb(0.98, 0.98, 0.99),
    borderWidth: 1,
    borderColor: borderGrey,
  });

  page.drawText("SHREEJI INSTITUTE", {
    x: margin + 14,
    y: currentY - 17,
    size: 15,
    font: fontBold,
    color: primaryRed,
  });

  page.drawText("COMMERCE & COMPUTER EDUCATION CENTRE", {
    x: margin + 14,
    y: currentY - 30,
    size: 9,
    font: fontBold,
    color: darkHeading,
  });

  page.drawText("Govt. Recognized & ISO Certified  |  Ahmedabad, Gujarat  |  Helpline: +91 98765 43210", {
    x: margin + 14,
    y: currentY - 44,
    size: 7.5,
    font: fontRegular,
    color: textMuted,
  });

  // Form Title Bar
  currentY -= 62;
  page.drawRectangle({
    x: margin,
    y: currentY - 18,
    width: contentWidth,
    height: 20,
    color: primaryRed,
  });

  const formTitle = "STUDENT ADMISSION & ENROLLMENT FORM";
  const titleWidth = fontBold.widthOfTextAtSize(formTitle, 10);
  page.drawText(formTitle, {
    x: margin + (contentWidth - titleWidth) / 2,
    y: currentY - 13.5,
    size: 10,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  currentY -= 24;

  // Meta Bar: Roll No, Academic Session, Department, Date
  const yearText = student.academicYear || options.academicYear || "2026";
  const rawDate = student.admissionDate || student.createdAt;
  const admDate = rawDate ? new Date(rawDate).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB");

  page.drawRectangle({
    x: margin,
    y: currentY - 20,
    width: contentWidth,
    height: 22,
    color: bgSoft,
    borderWidth: 0.8,
    borderColor: borderGrey,
  });

  page.drawText(`Roll No: ${student.rollNumber || student.studentId || "Not Assigned"}`, {
    x: margin + 8,
    y: currentY - 14,
    size: 8.5,
    font: fontBold,
    color: darkHeading,
  });

  page.drawText(`Session: ${yearText} – ${Number(yearText) + 1 || "2027"}`, {
    x: margin + 160,
    y: currentY - 14,
    size: 8.5,
    font: fontBold,
    color: darkHeading,
  });

  page.drawText(`Dept: ${(student.institute || "commerce").toUpperCase()}`, {
    x: margin + 330,
    y: currentY - 14,
    size: 8.5,
    font: fontBold,
    color: primaryRed,
  });

  page.drawText(`Date: ${admDate}`, {
    x: margin + contentWidth - 85,
    y: currentY - 14,
    size: 8,
    font: fontRegular,
    color: textBody,
  });

  currentY -= 26;

  // SECTION 1: CANDIDATE PERSONAL INFORMATION
  // Dedicated Photo Box on top right (width 82, height 96)
  const photoWidth = 82;
  const photoHeight = 96;
  const photoX = margin + contentWidth - photoWidth - 4;
  const photoY = currentY - photoHeight + 8;

  page.drawRectangle({
    x: photoX,
    y: photoY,
    width: photoWidth,
    height: photoHeight,
    borderWidth: 1,
    borderColor: borderGrey,
    color: rgb(0.97, 0.97, 0.97),
  });

  page.drawText("Affix Recent", {
    x: photoX + 16,
    y: photoY + 58,
    size: 7.5,
    font: fontRegular,
    color: textMuted,
  });
  page.drawText("Passport Size", {
    x: photoX + 14,
    y: photoY + 46,
    size: 7.5,
    font: fontRegular,
    color: textMuted,
  });
  page.drawText("Photograph", {
    x: photoX + 18,
    y: photoY + 34,
    size: 7.5,
    font: fontRegular,
    color: textMuted,
  });

  // Section 1 Header (spans from left margin up to photo box with clear margin)
  const section1Width = photoX - margin - 10;
  page.drawRectangle({
    x: margin,
    y: currentY - 14,
    width: section1Width,
    height: 16,
    color: rgb(0.92, 0.94, 0.97),
    borderWidth: 0.5,
    borderColor: borderGrey,
  });
  page.drawText("1. CANDIDATE PERSONAL INFORMATION", {
    x: margin + 6,
    y: currentY - 11,
    size: 8.5,
    font: fontBold,
    color: darkHeading,
  });

  currentY -= 18;

  // Personal Rows inside section 1
  const studentName = (student.name || student.fullName || "—").toUpperCase();
  const gender = student.gender || "Male";
  const dob = student.dob || "—";
  const category = student.category || "General";
  const stdId = student.studentId || student.rollNumber || "—";
  const mobile = student.mobile || student.contactNo || "—";
  const email = student.email || "—";
  const rawAddr = (student.address || student.area || "Ahmedabad, Gujarat").toUpperCase();
  const address = rawAddr.length > 58 ? rawAddr.slice(0, 56) + "..." : rawAddr;

  // Row 1: Full Name
  page.drawText("Full Name:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(studentName, { x: margin + 74, y: currentY - 8, size: 8, font: fontBold, color: darkHeading });
  currentY -= 15;

  // Row 2: Gender & DOB
  page.drawText("Gender:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(gender, { x: margin + 74, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  page.drawText("Date of Birth:", { x: margin + 195, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(dob, { x: margin + 265, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  currentY -= 15;

  // Row 3: Category & Student ID
  page.drawText("Category:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(category, { x: margin + 74, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  page.drawText("Student ID:", { x: margin + 195, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(stdId, { x: margin + 265, y: currentY - 8, size: 8, font: fontBold, color: primaryRed });
  currentY -= 15;

  // Row 4: Contact & Email
  page.drawText("Contact No:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(mobile, { x: margin + 74, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  page.drawText("Email ID:", { x: margin + 195, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(email, { x: margin + 265, y: currentY - 8, size: 7.5, font: fontRegular, color: darkHeading });
  currentY -= 15;

  // Row 5: Address
  page.drawText("Address:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(address, { x: margin + 74, y: currentY - 8, size: 7.5, font: fontRegular, color: darkHeading });
  
  // Align currentY below photo box
  currentY = Math.min(currentY - 14, photoY - 8);

  const drawFullSectionHeader = (y, title) => {
    page.drawRectangle({
      x: margin,
      y: y - 14,
      width: contentWidth,
      height: 16,
      color: rgb(0.92, 0.94, 0.97),
      borderWidth: 0.5,
      borderColor: borderGrey,
    });
    page.drawText(title, {
      x: margin + 6,
      y: y - 11,
      size: 8.5,
      font: fontBold,
      color: darkHeading,
    });
    return y - 18;
  };

  // SECTION 2: PARENT / GUARDIAN INFORMATION
  currentY = drawFullSectionHeader(currentY, "2. PARENT / GUARDIAN INFORMATION");

  const parentName = (student.parentName || student.fatherOrHusbandName || "—").toUpperCase();
  const parentMobile = student.parentMobile || student.mobile || student.contactNo || "—";
  const parentOccupation = student.parentOccupation || "Business / Private Service";
  const relation = student.relationType || "Parent / Guardian";

  // Row 1: Father / Guardian Name
  page.drawText("Father / Guardian:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(parentName, { x: margin + 105, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  page.drawText("Relation:", { x: margin + 320, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(relation, { x: margin + 380, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  currentY -= 15;

  // Row 2: Parent Mobile & Occupation
  page.drawText("Parent Mobile:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(parentMobile, { x: margin + 105, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  page.drawText("Occupation:", { x: margin + 320, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
  page.drawText(parentOccupation, { x: margin + 380, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
  currentY -= 18;

  // SECTION 3: COURSE ALLOCATION & ACADEMIC SCHEDULE
  currentY = drawFullSectionHeader(currentY, "3. COURSE ALLOCATION & ACADEMIC SCHEDULE");

  const hasMultipleCourses = Array.isArray(student.courses) && student.courses.length > 1;

  if (hasMultipleCourses) {
    const tableHeaderHeight = 15;
    page.drawRectangle({
      x: margin,
      y: currentY - tableHeaderHeight,
      width: contentWidth,
      height: tableHeaderHeight,
      color: bgSoft,
      borderWidth: 0.5,
      borderColor: borderGrey,
    });
    page.drawText("PROGRAM / COURSE NAME", { x: margin + 8, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("BATCH & TIMING", { x: margin + 215, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("STUDENT ROLL NO", { x: margin + 415, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    currentY -= tableHeaderHeight;

    student.courses.forEach((c) => {
      const rowH = 14;
      page.drawRectangle({
        x: margin,
        y: currentY - rowH,
        width: contentWidth,
        height: rowH,
        borderWidth: 0.5,
        borderColor: borderGrey,
      });
      page.drawText(c.courseName || c.name || "Course", { x: margin + 8, y: currentY - 10, size: 7.5, font: fontBold, color: textBody });
      const batchTime = c.timing || c.batchTiming || (c.batch ? `${c.batch} Batch` : "Regular Batch");
      page.drawText(batchTime, { x: margin + 215, y: currentY - 10, size: 7.5, font: fontRegular, color: textBody });
      page.drawText(student.rollNumber || student.studentId || "WD-2026-07", { x: margin + 415, y: currentY - 10, size: 7.5, font: fontBold, color: primaryRed });
      currentY -= rowH;
    });
    currentY -= 12;
  } else {
    const courseName = student.class || (Array.isArray(student.courses) && student.courses[0]?.courseName) || student.programName || "Commerce Stream";
    const batchName = student.batch || (Array.isArray(student.courses) && student.courses[0]?.batch) || "Regular Batch";
    const timing = (Array.isArray(student.courses) && student.courses[0]?.timing) || student.timing || student.batchTiming || "Morning Batch (8:00 AM – 10:00 AM)";
    const boardCurriculum = student.institute === "computer" ? "Practical Project Based Curriculum" : "GSEB Commerce Curriculum";

    // Row 1: Enrolled Course
    page.drawText("Enrolled Course / Class:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
    page.drawText(courseName.toUpperCase(), { x: margin + 125, y: currentY - 8, size: 8, font: fontBold, color: darkHeading });
    currentY -= 15;

    // Row 2: Batch & Timing
    page.drawText("Batch / Section:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
    page.drawText(`Batch ${student.section || "A"} (${batchName})`, { x: margin + 125, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
    page.drawText("Class Timing:", { x: margin + 300, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
    page.drawText(timing, { x: margin + 375, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
    currentY -= 15;

    // Row 3: Curriculum & Medium
    page.drawText("Syllabus / Board:", { x: margin + 6, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
    page.drawText(boardCurriculum, { x: margin + 125, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
    page.drawText("Medium:", { x: margin + 300, y: currentY - 8, size: 7.5, font: fontBold, color: textMuted });
    page.drawText("English / Gujarati", { x: margin + 375, y: currentY - 8, size: 8, font: fontRegular, color: darkHeading });
    currentY -= 18;
  }

  // SECTION 4: FEE STRUCTURE & INSTALLMENT RECORD
  currentY = drawFullSectionHeader(currentY, "4. FEE STRUCTURE & PAYMENT STATUS");

  if (hasMultipleCourses) {
    const tableH = 15;
    page.drawRectangle({
      x: margin,
      y: currentY - tableH,
      width: contentWidth,
      height: tableH,
      color: bgSoft,
      borderWidth: 0.5,
      borderColor: borderGrey,
    });
    page.drawText("ENROLLED COURSE", { x: margin + 8, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("TOTAL FEE", { x: margin + 190, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("PAID FEE", { x: margin + 280, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("REMAINING DUE", { x: margin + 370, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    page.drawText("STATUS", { x: margin + 465, y: currentY - 11, size: 7, font: fontBold, color: darkHeading });
    currentY -= tableH;

    let grandTotal = 0;
    let grandPaid = 0;

    student.courses.forEach((c) => {
      const cTotal = Number(c.fee || c.courseTotalFees || 0);
      const cPaid = Number(c.paidFee || c.paidFees || 0);
      const cDue = Math.max(0, cTotal - cPaid);
      grandTotal += cTotal;
      grandPaid += cPaid;

      const rowH = 14;
      page.drawRectangle({
        x: margin,
        y: currentY - rowH,
        width: contentWidth,
        height: rowH,
        borderWidth: 0.5,
        borderColor: borderGrey,
      });
      page.drawText(c.courseName || "Course", { x: margin + 8, y: currentY - 10, size: 7.5, font: fontBold, color: textBody });
      page.drawText(`Rs. ${cTotal.toLocaleString("en-IN")}`, { x: margin + 190, y: currentY - 10, size: 7.5, font: fontRegular, color: darkHeading });
      page.drawText(`Rs. ${cPaid.toLocaleString("en-IN")}`, { x: margin + 280, y: currentY - 10, size: 7.5, font: fontRegular, color: emeraldGreen });
      page.drawText(`Rs. ${cDue.toLocaleString("en-IN")}`, { x: margin + 370, y: currentY - 10, size: 7.5, font: fontRegular, color: cDue > 0 ? primaryRed : emeraldGreen });
      page.drawText(cDue === 0 ? "PAID" : cPaid > 0 ? "PARTIAL" : "DUE", {
        x: margin + 465,
        y: currentY - 10,
        size: 7.5,
        font: fontBold,
        color: cDue === 0 ? emeraldGreen : primaryRed,
      });
      currentY -= rowH;
    });

    const grandDue = Math.max(0, grandTotal - grandPaid);
    const summaryRowH = 16;
    page.drawRectangle({
      x: margin,
      y: currentY - summaryRowH,
      width: contentWidth,
      height: summaryRowH,
      color: rgb(0.95, 0.96, 0.98),
      borderWidth: 0.8,
      borderColor: darkHeading,
    });
    page.drawText("COMBINED TOTAL", { x: margin + 8, y: currentY - 11.5, size: 7.5, font: fontBold, color: primaryRed });
    page.drawText(`Rs. ${grandTotal.toLocaleString("en-IN")}`, { x: margin + 190, y: currentY - 11.5, size: 8, font: fontBold, color: darkHeading });
    page.drawText(`Rs. ${grandPaid.toLocaleString("en-IN")}`, { x: margin + 280, y: currentY - 11.5, size: 8, font: fontBold, color: emeraldGreen });
    page.drawText(`Rs. ${grandDue.toLocaleString("en-IN")}`, { x: margin + 370, y: currentY - 11.5, size: 8, font: fontBold, color: grandDue > 0 ? primaryRed : emeraldGreen });
    page.drawText(grandDue === 0 ? "FULLY PAID" : "ACTIVE DUE", {
      x: margin + 465,
      y: currentY - 11.5,
      size: 7.5,
      font: fontBold,
      color: grandDue === 0 ? emeraldGreen : primaryRed,
    });
    currentY -= summaryRowH + 12;
  } else {
    const feeTotal = student.fee?.total || (student.fees && student.fees[0]?.totalAmount) || student.courseTotalFees || 24000;
    const feePaid = student.fee?.paid || (student.fees && student.fees[0]?.amountPaid) || student.paidFees || 12000;
    const feeRemaining = Math.max(0, feeTotal - feePaid);
    const feeStatusText = feeRemaining === 0 ? "PAID IN FULL" : feePaid > 0 ? "PARTIALLY PAID" : "PENDING DUE";

    // 4-cell structured box table
    const boxTableHeight = 32;
    const colW = contentWidth / 4;

    page.drawRectangle({
      x: margin,
      y: currentY - boxTableHeight,
      width: contentWidth,
      height: boxTableHeight,
      color: bgSoft,
      borderWidth: 0.8,
      borderColor: borderGrey,
    });

    // Vertical dividers between the 4 cells
    page.drawLine({ start: { x: margin + colW, y: currentY - boxTableHeight }, end: { x: margin + colW, y: currentY }, thickness: 0.5, color: borderGrey });
    page.drawLine({ start: { x: margin + colW * 2, y: currentY - boxTableHeight }, end: { x: margin + colW * 2, y: currentY }, thickness: 0.5, color: borderGrey });
    page.drawLine({ start: { x: margin + colW * 3, y: currentY - boxTableHeight }, end: { x: margin + colW * 3, y: currentY }, thickness: 0.5, color: borderGrey });

    // Cell 1: Total Fee
    page.drawText("TOTAL COURSE FEE", { x: margin + 10, y: currentY - 11, size: 6.5, font: fontBold, color: textMuted });
    page.drawText(`Rs. ${Number(feeTotal).toLocaleString("en-IN")}`, { x: margin + 10, y: currentY - 24, size: 9, font: fontBold, color: darkHeading });

    // Cell 2: Paid Amount
    page.drawText("AMOUNT PAID", { x: margin + colW + 10, y: currentY - 11, size: 6.5, font: fontBold, color: textMuted });
    page.drawText(`Rs. ${Number(feePaid).toLocaleString("en-IN")}`, { x: margin + colW + 10, y: currentY - 24, size: 9, font: fontBold, color: emeraldGreen });

    // Cell 3: Remaining Fee
    page.drawText("REMAINING DUE", { x: margin + colW * 2 + 10, y: currentY - 11, size: 6.5, font: fontBold, color: textMuted });
    page.drawText(`Rs. ${Number(feeRemaining).toLocaleString("en-IN")}`, {
      x: margin + colW * 2 + 10,
      y: currentY - 24,
      size: 9,
      font: fontBold,
      color: feeRemaining > 0 ? primaryRed : emeraldGreen,
    });

    // Cell 4: Status
    page.drawText("STATUS", { x: margin + colW * 3 + 10, y: currentY - 11, size: 6.5, font: fontBold, color: textMuted });
    page.drawText(feeStatusText, {
      x: margin + colW * 3 + 10,
      y: currentY - 24,
      size: 8.5,
      font: fontBold,
      color: feeRemaining === 0 ? emeraldGreen : primaryRed,
    });

    currentY -= boxTableHeight + 14;
  }

  // SECTION 5: RULES, CODE OF CONDUCT & DECLARATION
  currentY = drawFullSectionHeader(currentY, "5. RULES, CODE OF CONDUCT & DECLARATION");

  const declText1 = "1. I hereby declare that all particulars stated in this admission form are true and correct to the best of my knowledge.";
  const declText2 = "2. I agree to abide by the rules, discipline, and fee schedule of Shreeji Institute. Fees once paid are non-refundable.";
  const declText3 = "3. Minimum 75% attendance is required in lectures and laboratory sessions for internal assessments and certification.";

  [declText1, declText2, declText3].forEach((t) => {
    page.drawText(t, {
      x: margin + 8,
      y: currentY - 8,
      size: 7.2,
      font: fontRegular,
      color: textBody,
    });
    currentY -= 12;
  });

  currentY -= 14;

  // SIGNATURES SECTION (3 columns)
  const sigColWidth = contentWidth / 3;
  const sigY = currentY - 24;

  // Student Sign
  page.drawLine({
    start: { x: margin + 12, y: sigY },
    end: { x: margin + sigColWidth - 12, y: sigY },
    thickness: 0.8,
    color: borderGrey,
  });
  page.drawText("Signature of Student", {
    x: margin + 24,
    y: sigY - 11,
    size: 7.5,
    font: fontBold,
    color: darkHeading,
  });

  // Parent Sign
  page.drawLine({
    start: { x: margin + sigColWidth + 12, y: sigY },
    end: { x: margin + sigColWidth * 2 - 12, y: sigY },
    thickness: 0.8,
    color: borderGrey,
  });
  page.drawText("Signature of Parent / Guardian", {
    x: margin + sigColWidth + 14,
    y: sigY - 11,
    size: 7.5,
    font: fontBold,
    color: darkHeading,
  });

  // Authority Sign & Seal
  page.drawLine({
    start: { x: margin + sigColWidth * 2 + 12, y: sigY },
    end: { x: margin + contentWidth - 12, y: sigY },
    thickness: 0.8,
    color: borderGrey,
  });
  page.drawText("Authorised Signatory / Seal", {
    x: margin + sigColWidth * 2 + 18,
    y: sigY - 11,
    size: 7.5,
    font: fontBold,
    color: primaryRed,
  });

  // Footer Note
  page.drawText("Shreeji Institute Admission Records  |  Official Document  |  Valid for Academic Session 2026-27", {
    x: margin + 65,
    y: margin + 4,
    size: 6.8,
    font: fontRegular,
    color: textMuted,
  });
}

function downloadPdfBlob(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
