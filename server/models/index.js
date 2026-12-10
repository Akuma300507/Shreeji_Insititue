import mongoose from "mongoose";

function createSchema(definition, extraOptions = {}) {
  const schema = new mongoose.Schema(definition, {
    strict: false,
    timestamps: false,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.passwordEncrypted;
        delete ret.password;
        return ret;
      },
    },
    ...extraOptions,
  });
  return schema;
}

const userSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  email: { type: String, trim: true, lowercase: true, index: true },
  passwordHash: { type: String, select: false },
  passwordEncrypted: { type: String, select: false },
  role: { type: String, required: true, enum: ["admin", "staff", "student"], index: true },
  name: { type: String, trim: true },
  institute: { type: String, default: "commerce" },
  studentId: { type: String, trim: true, index: true },
  rollNumber: { type: String, trim: true, index: true },
  staffId: { type: String, trim: true, index: true },
  adminId: { type: String, trim: true, index: true },
  phone: { type: String, trim: true },
  subject: { type: String, trim: true },
  designation: { type: String, trim: true },
  status: { type: String, default: "active" },
  credentialsUpdatedByAdmin: { type: Boolean, default: false },
  createdAt: { type: mongoose.Schema.Types.Mixed },
  updatedAt: { type: mongoose.Schema.Types.Mixed },
});

const studentSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  uid: { type: String, index: true },
  studentId: { type: String, index: true },
  rollNumber: { type: String, index: true },
  email: { type: String, trim: true, lowercase: true, index: true },
  institute: { type: String, index: true },
  academicYear: { type: String, index: true },
  batch: { type: String, index: true },
});

const admissionSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  applicationNumber: { type: String, index: true },
  institute: { type: String, index: true },
  academicYear: { type: String, index: true },
  status: { type: String, index: true },
  admittedAt: { type: Number },
  admittedStudentId: { type: String },
  assignedRollNumber: { type: String },
  assignedSection: { type: String },
  className: { type: String },
  classOrCourse: { type: String },
  generatedCredentials: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Number, index: true },
});

const admittedStudentSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, index: true },
  rollNumber: { type: String, index: true },
  institute: { type: String, index: true },
  academicYear: { type: String, index: true },
  createdAt: { type: Number, index: true },
});

const attendanceSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  date: { type: String, required: true, index: true },
  courseSlug: { type: String, index: true },
  status: { type: String, required: true },
  notes: { type: String },
  createdAt: { type: Number },
  updatedAt: { type: Number },
});

const staffAttendanceSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  staffId: { type: String, required: true, index: true },
  staffName: { type: String },
  date: { type: String, required: true, index: true },
  status: { type: String, required: true },
  notes: { type: String },
  checkIn: { type: String },
  checkOut: { type: String },
  createdAt: { type: Number },
  updatedAt: { type: Number },
});

const resultSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  subject: { type: String, required: true },
  marksObtained: { type: Number, default: 0 },
  totalMarks: { type: Number, default: 100 },
  grade: { type: String },
  testDate: { type: String },
  testName: { type: String },
  createdAt: { type: Number },
  updatedAt: { type: Number },
});

const feeSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  studentId: { type: String, required: true, index: true },
  academicYear: { type: String, index: true },
  courseSlug: { type: String },
  courseName: { type: String },
  term: { type: String },
  totalAmount: { type: Number, default: 0 },
  amountPaid: { type: Number, default: 0 },
  dueDate: { type: String },
  notes: { type: String, default: "" },
  installments: { type: [mongoose.Schema.Types.Mixed], default: [] },
  paymentHistory: { type: [mongoose.Schema.Types.Mixed], default: [] },
  createdAt: { type: Number },
  updatedAt: { type: Number },
});

const timetableSchema = createSchema({
  batch: { type: String, required: true, unique: true, index: true },
  days: { type: mongoose.Schema.Types.Mixed, default: {} },
});

const announcementSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  institute: { type: String, index: true },
  createdAt: { type: Number, index: true },
});

const studyFileSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  batch: { type: String, index: true },
  institute: { type: String, index: true },
  uploadedAt: { type: Number, index: true },
});

const contactInquirySchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  status: { type: String, default: "new", index: true },
  createdAt: { type: Number, index: true },
});

const activityLogSchema = createSchema({
  id: { type: String, required: true, unique: true, index: true },
  staffId: { type: String, index: true },
  staffName: { type: String },
  actorRole: { type: String, index: true },
  institute: { type: String, index: true },
  createdAt: { type: Number, index: true },
});

const siteContentSchema = createSchema({
  key: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedAt: { type: Number, default: () => Date.now() },
});

const academicYearConfigSchema = createSchema({
  key: { type: String, required: true, unique: true },
  availableYears: { type: [String], default: [] },
  selectedYear: { type: String, default: "2026" },
  updatedAt: { type: Number, default: () => Date.now() },
});

const pdfTemplateSchema = createSchema({
  key: { type: String, required: true, unique: true },
  meta: { type: mongoose.Schema.Types.Mixed },
  base64Data: { type: String },
  updatedAt: { type: Number, default: () => Date.now() },
});

export const User = mongoose.models.User || mongoose.model("User", userSchema);
export const Student = mongoose.models.Student || mongoose.model("Student", studentSchema);
export const Admission = mongoose.models.Admission || mongoose.model("Admission", admissionSchema);
export const AdmittedStudent =
  mongoose.models.AdmittedStudent || mongoose.model("AdmittedStudent", admittedStudentSchema);
export const Attendance = mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
export const StaffAttendance =
  mongoose.models.StaffAttendance || mongoose.model("StaffAttendance", staffAttendanceSchema);
export const Result = mongoose.models.Result || mongoose.model("Result", resultSchema);
export const Fee = mongoose.models.Fee || mongoose.model("Fee", feeSchema);
export const Timetable = mongoose.models.Timetable || mongoose.model("Timetable", timetableSchema);
export const Announcement =
  mongoose.models.Announcement || mongoose.model("Announcement", announcementSchema);
export const StudyFile = mongoose.models.StudyFile || mongoose.model("StudyFile", studyFileSchema);
export const ContactInquiry =
  mongoose.models.ContactInquiry || mongoose.model("ContactInquiry", contactInquirySchema);
export const ActivityLog = mongoose.models.ActivityLog || mongoose.model("ActivityLog", activityLogSchema);
export const SiteContent = mongoose.models.SiteContent || mongoose.model("SiteContent", siteContentSchema);
export const AcademicYearConfig =
  mongoose.models.AcademicYearConfig || mongoose.model("AcademicYearConfig", academicYearConfigSchema);
export const PdfTemplate = mongoose.models.PdfTemplate || mongoose.model("PdfTemplate", pdfTemplateSchema);
