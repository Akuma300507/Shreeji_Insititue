import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  watchRegistrations,
  deleteRegistration,
  updateAdmission,
  logActivity,
  getRecordAcademicYear,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAcademicYear } from "../../context/AcademicYearContext.jsx";
import { getInstituteLabel } from "../../data/commerce.js";
import Button from "../../components/Button.jsx";

const STATUS_OPTIONS = [
  {
    id: "ready",
    label: "Ready for Admission",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
    dotClass: "bg-emerald-500",
  },
  {
    id: "in_progress",
    label: "In Progress",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-300",
    dotClass: "bg-amber-500",
  },
  {
    id: "not_ready",
    label: "Not Ready for Admission",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-300",
    dotClass: "bg-rose-500",
  },
];

// Helper to normalize legacy statuses
function normalizeStatus(status) {
  if (!status) return "in_progress";
  const s = String(status).toLowerCase();
  if (s === "ready" || s === "ready for admission" || s === "admitted" || s === "finalized") {
    return "ready";
  }
  if (s === "not_ready" || s === "not ready" || s === "not ready for admission" || s === "rejected") {
    return "not_ready";
  }
  return "in_progress";
}

export default function TeacherRegistrations() {
  const { profile } = useAuth();
  const { selectedYear } = useAcademicYear();
  const navigate = useNavigate();
  const [registrations, setRegistrations] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "ready" | "in_progress" | "not_ready"
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const unsub = watchRegistrations(setRegistrations);
    return () => unsub();
  }, []);

  const staffInstitute = profile?.institute;

  // Filter registrations based on academic year, staff institute, status filter, and search query
  const filtered = useMemo(() => {
    return registrations.filter((reg) => {
      // Academic year scope
      if (selectedYear && selectedYear !== "all") {
        const yr = getRecordAcademicYear(reg);
        if (yr !== String(selectedYear)) return false;
      }

      // Institute scope
      if (staffInstitute && staffInstitute !== "all") {
        if (reg.institute && reg.institute !== staffInstitute) return false;
      }

      const currentStatus = normalizeStatus(reg.status);

      // Status filter
      if (statusFilter !== "all" && currentStatus !== statusFilter) {
        return false;
      }

      // Search term
      if (!search.trim()) return true;
      const term = search.toLowerCase();
      const searchable = [
        reg.fullName,
        reg.applicationNumber,
        reg.email,
        reg.mobile,
        reg.className,
        reg.classOrCourse,
        reg.parentName,
        reg.area,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return searchable.includes(term);
    });
  }, [registrations, staffInstitute, statusFilter, search, selectedYear]);

  const stats = useMemo(() => {
    const scoped = registrations.filter((r) => {
      if (selectedYear && selectedYear !== "all") {
        if (getRecordAcademicYear(r) !== String(selectedYear)) return false;
      }
      if (staffInstitute && staffInstitute !== "all") {
        return r.institute === staffInstitute;
      }
      return true;
    });

    let ready = 0;
    let inProgress = 0;
    let notReady = 0;

    scoped.forEach((r) => {
      const st = normalizeStatus(r.status);
      if (st === "ready") ready++;
      else if (st === "not_ready") notReady++;
      else inProgress++;
    });

    return {
      total: scoped.length,
      ready,
      inProgress,
      notReady,
    };
  }, [registrations, staffInstitute, selectedYear]);

  const handleStatusChange = async (reg, newStatus) => {
    try {
      await updateAdmission(reg.id, { status: newStatus });
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `marked "${reg.fullName}" as "${newStatus}"`,
      });
    } catch (err) {
      alert("Failed to update status: " + err.message);
    }
  };

  const handleAddToAdmission = (reg) => {
    navigate("/staff/admissions", {
      state: {
        prefill: {
          registrationId: reg.id,
          academicYear: getRecordAcademicYear(reg),
          fullName: reg.fullName || "",
          gender: reg.gender || "Male",
          dob: reg.dob || "",
          contactNo: reg.mobile || "",
          email: reg.email || "",
          fatherOrHusbandName: reg.parentName || "",
          relationType: "Father",
          programName: reg.className || reg.classOrCourse || "",
          programId: reg.classOrCourse || "",
          address: reg.area || "",
          pincode: "",
          batchTiming: reg.preferredTiming || "Morning (8:00 AM – 10:00 AM)",
          institute: reg.institute || staffInstitute || "commerce",
          courses: reg.courses || [],
          additionalCourses: Array.isArray(reg.additionalCourses) && reg.additionalCourses.length > 0
            ? reg.additionalCourses.map((ac) => ({
                id: ac.id || String(Date.now() + Math.random()),
                programId: ac.programId || ac.courseSlug || "",
                programName: ac.programName || ac.courseName || "",
                batchTiming: ac.batchTiming || ac.timing || "Evening (5:00 PM – 7:00 PM)",
                courseTotalFees: String(ac.courseTotalFees || ac.fee || "0"),
                paidFees: String(ac.paidFees || ac.paidFee || "0"),
              }))
            : (Array.isArray(reg.courses) && reg.courses.length > 1
                ? reg.courses.slice(1).map((c) => ({
                    id: String(Date.now() + Math.random()),
                    programId: c.courseSlug,
                    programName: c.courseName,
                    batchTiming: c.timing || "Evening (5:00 PM – 7:00 PM)",
                    courseTotalFees: String(c.fee || 0),
                    paidFees: String(c.paidFee || 0),
                  }))
                : []),
          qualifications: {
            ssc: {
              board: reg.board || "GSEB",
              year: "",
              percentage: reg.passedStandard === "10th" ? reg.percentage || "" : "",
            },
            hsc: {
              board: reg.board || "GHSEB",
              year: "",
              percentage: reg.passedStandard === "12th" ? reg.percentage || "" : "",
            },
            degree: {
              board: reg.schoolName || "",
              year: "",
              percentage: reg.passedStandard === "UG" ? reg.percentage || "" : "",
            },
          },
        },
      },
    });
  };

  const handleRemove = async (reg) => {
    if (
      !window.confirm(
        `Are you sure you want to remove the registration enquiry for "${reg.fullName}" (App #${reg.applicationNumber})?`
      )
    ) {
      return;
    }
    setDeletingId(reg.id);
    try {
      await deleteRegistration(reg.id);
      logActivity({
        staffId: profile?.id,
        staffName: profile?.name,
        institute: profile?.institute,
        message: `removed registration enquiry for "${reg.fullName}" (App #${reg.applicationNumber})`,
      });
    } catch (err) {
      alert("Failed to delete registration: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-primary-lightred text-primary-red uppercase tracking-wide">
              {getInstituteLabel(staffInstitute)}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-blue-50 text-blue-700 border border-blue-200">
              Session: {selectedYear === "all" ? "All Academic Years" : selectedYear}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-emerald-50 text-emerald-700 border border-emerald-200">
              {stats.ready} Ready for Admission
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            Course Registrations & Inquiries
          </h1>
          <p className="text-text-muted mt-1 text-sm">
            Review online registrations and mark their status as <strong>Ready for Admission</strong>,{" "}
            <strong>In Progress</strong>, or <strong>Not Ready for Admission</strong>.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total */}
        <div
          onClick={() => setStatusFilter("all")}
          className={`cursor-pointer bg-white rounded-lg p-4 border transition-all shadow-card flex items-center justify-between ${
            statusFilter === "all" ? "ring-2 ring-primary-red border-primary-red" : "border-surface-border hover:border-gray-300"
          }`}
        >
          <div>
            <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Total Registrations
            </span>
            <p className="text-2xl font-bold font-heading text-text-heading mt-1">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
            📝
          </div>
        </div>

        {/* Ready for Admission */}
        <div
          onClick={() => setStatusFilter("ready")}
          className={`cursor-pointer bg-white rounded-lg p-4 border transition-all shadow-card flex items-center justify-between ${
            statusFilter === "ready" ? "ring-2 ring-emerald-500 border-emerald-500" : "border-surface-border hover:border-emerald-200"
          }`}
        >
          <div>
            <span className="text-xs font-medium text-emerald-700 uppercase tracking-wider">
              Ready for Admission
            </span>
            <p className="text-2xl font-bold font-heading text-emerald-600 mt-1">{stats.ready}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg">
            ✓
          </div>
        </div>

        {/* In Progress */}
        <div
          onClick={() => setStatusFilter("in_progress")}
          className={`cursor-pointer bg-white rounded-lg p-4 border transition-all shadow-card flex items-center justify-between ${
            statusFilter === "in_progress" ? "ring-2 ring-amber-500 border-amber-500" : "border-surface-border hover:border-amber-200"
          }`}
        >
          <div>
            <span className="text-xs font-medium text-amber-700 uppercase tracking-wider">
              In Progress
            </span>
            <p className="text-2xl font-bold font-heading text-amber-600 mt-1">{stats.inProgress}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-lg">
            ⏳
          </div>
        </div>

        {/* Not Ready for Admission */}
        <div
          onClick={() => setStatusFilter("not_ready")}
          className={`cursor-pointer bg-white rounded-lg p-4 border transition-all shadow-card flex items-center justify-between ${
            statusFilter === "not_ready" ? "ring-2 ring-rose-500 border-rose-500" : "border-surface-border hover:border-rose-200"
          }`}
        >
          <div>
            <span className="text-xs font-medium text-rose-700 uppercase tracking-wider">
              Not Ready
            </span>
            <p className="text-2xl font-bold font-heading text-rose-600 mt-1">{stats.notReady}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center text-lg">
            ✕
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search by student name, phone, course, application number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-surface-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          />
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              statusFilter === "all"
                ? "bg-primary-red text-white"
                : "bg-white text-text-body border border-surface-border hover:bg-surface-soft"
            }`}
          >
            All ({stats.total})
          </button>
          <button
            onClick={() => setStatusFilter("ready")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              statusFilter === "ready"
                ? "bg-emerald-600 text-white"
                : "bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50"
            }`}
          >
            Ready for Admission ({stats.ready})
          </button>
          <button
            onClick={() => setStatusFilter("in_progress")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              statusFilter === "in_progress"
                ? "bg-amber-600 text-white"
                : "bg-white text-amber-700 border border-amber-300 hover:bg-amber-50"
            }`}
          >
            In Progress ({stats.inProgress})
          </button>
          <button
            onClick={() => setStatusFilter("not_ready")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              statusFilter === "not_ready"
                ? "bg-rose-600 text-white"
                : "bg-white text-rose-700 border border-rose-300 hover:bg-rose-50"
            }`}
          >
            Not Ready ({stats.notReady})
          </button>
        </div>
      </div>

      {/* Registrations List */}
      <div className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <span className="text-4xl">📭</span>
            <h3 className="font-heading font-semibold text-text-heading text-lg mt-3">
              No Registrations Found
            </h3>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              {search
                ? `No registrations matched "${search}". Try clearing your search filter.`
                : "No student registrations in this category."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-surface-border">
            {filtered.map((reg) => {
              const currentStatus = normalizeStatus(reg.status);
              const isReady = currentStatus === "ready";

              return (
                <div
                  key={reg.id}
                  className="p-5 sm:p-6 hover:bg-surface-soft/40 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  {/* Left info */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center flex-wrap gap-2.5">
                      <span className="font-heading font-bold text-lg text-text-heading">
                        {reg.fullName}
                      </span>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-surface-soft border border-surface-border text-text-body">
                        {reg.applicationNumber || "APP-ONLINE"}
                      </span>

                      {/* Status Dropdown / Selector */}
                      <div className="inline-flex items-center gap-1.5">
                        <select
                          value={currentStatus}
                          onChange={(e) => handleStatusChange(reg, e.target.value)}
                          className={`text-xs font-bold px-2.5 py-1 rounded-md border focus:outline-none cursor-pointer ${
                            currentStatus === "ready"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : currentStatus === "not_ready"
                              ? "bg-rose-50 text-rose-800 border-rose-300"
                              : "bg-amber-50 text-amber-800 border-amber-300"
                          }`}
                        >
                          <option value="ready">✓ Ready for Admission</option>
                          <option value="in_progress">⏳ In Progress</option>
                          <option value="not_ready">✕ Not Ready for Admission</option>
                        </select>
                      </div>

                      <span className="text-xs px-2 py-0.5 rounded bg-primary-lightred text-primary-red font-medium">
                        {reg.institute === "computer" ? "💻 Computer" : "📊 Commerce"}
                      </span>
                    </div>

                    {/* Meta info grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 text-xs text-text-muted">
                      <div>
                        <span className="font-semibold text-text-heading">Program / Course: </span>
                        {reg.courses && reg.courses.length > 1 ? (
                          <span className="text-brand-blue font-bold">
                            🎓 {reg.courses.length} Courses: {reg.courses.map((c) => c.courseName).join(" & ")}
                          </span>
                        ) : (
                          <span className="text-text-body font-medium">{reg.className || reg.classOrCourse}</span>
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-text-heading">Contact Phone: </span>
                        <a
                          href={`tel:${reg.mobile}`}
                          className="text-primary-red hover:underline font-medium"
                        >
                          {reg.mobile || "—"}
                        </a>
                      </div>
                      <div>
                        <span className="font-semibold text-text-heading">Email Address: </span>
                        <span className="text-text-body">{reg.email || "—"}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-text-heading">Father / Guardian: </span>
                        <span className="text-text-body">{reg.parentName || "—"}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-text-heading">Address / Area: </span>
                        <span className="text-text-body">{reg.area || "—"}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-text-heading">Preferred Timing: </span>
                        <span className="text-text-body">{reg.preferredTiming || "—"}</span>
                      </div>
                      {reg.dob && (
                        <div>
                          <span className="font-semibold text-text-heading">Date of Birth: </span>
                          <span className="text-text-body">{reg.dob}</span>
                        </div>
                      )}
                      {reg.gender && (
                        <div>
                          <span className="font-semibold text-text-heading">Gender: </span>
                          <span className="text-text-body">{reg.gender}</span>
                        </div>
                      )}
                      {(reg.board || reg.passedStandard || reg.percentage) && (
                        <div>
                          <span className="font-semibold text-text-heading">Education: </span>
                          <span className="text-text-body">
                            {[reg.passedStandard, reg.board, reg.percentage ? `${reg.percentage}%` : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Additional Notes if any */}
                    {reg.additionalDetails && (
                      <div className="text-xs bg-amber-50/70 border border-amber-200/60 rounded p-2 text-amber-900 mt-1">
                        <span className="font-semibold">Note from Student: </span>
                        {reg.additionalDetails}
                      </div>
                    )}
                  </div>

                  {/* Right actions */}
                  <div className="flex items-center gap-3 self-end lg:self-center flex-shrink-0 pt-2 lg:pt-0">
                    <Button
                      variant={isReady ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => handleAddToAdmission(reg)}
                      className={`inline-flex items-center gap-1.5 shadow-sm ${
                        isReady ? "ring-2 ring-emerald-500/30" : ""
                      }`}
                      title="Move details to Admission Form"
                    >
                      <span>➕</span>
                      <span>Add to Admission</span>
                    </Button>

                    <button
                      onClick={() => handleRemove(reg)}
                      disabled={deletingId === reg.id}
                      className="px-3 py-2 text-xs font-semibold rounded-md border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                      title="Remove registration enquiry"
                    >
                      <span>🗑️</span>
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
