import React, { useState, useEffect, useMemo } from "react";
import {
  watchAllStaffMembers,
  watchStaffAttendance,
  saveBulkStaffAttendance,
  getStaffAttendanceMonthlySummary,
  logActivity,
} from "../../services/localDataService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../Button.jsx";
import { exportToExcelCSV, printReportAsPdf } from "../../utils/exportUtils.js";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const STATUS_CONFIG = {
  present: {
    label: "Present",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    activeBtn: "bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30",
    pill: "bg-emerald-500",
  },
  absent: {
    label: "Absent",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    activeBtn: "bg-rose-600 text-white shadow-sm ring-2 ring-rose-500/30",
    pill: "bg-rose-500",
  },
  half_day: {
    label: "Half Day",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    activeBtn: "bg-amber-500 text-white shadow-sm ring-2 ring-amber-400/30",
    pill: "bg-amber-500",
  },
  leave: {
    label: "Leave",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    activeBtn: "bg-purple-600 text-white shadow-sm ring-2 ring-purple-500/30",
    pill: "bg-purple-500",
  },
};

export default function StaffAttendanceView() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState("daily"); // "daily" | "monthly"
  const [staffList, setStaffList] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [selectedInstitute, setSelectedInstitute] = useState("all"); // "all" | "commerce" | "computer"
  
  // Daily attendance draft records for selectedDate
  const [dailyDraft, setDailyDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Monthly report state
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Subscribe to staff members and staff attendance
  useEffect(() => {
    const unsubStaff = watchAllStaffMembers(setStaffList);
    const unsubAttendance = watchStaffAttendance(setAttendanceRecords);
    return () => {
      unsubStaff();
      unsubAttendance();
    };
  }, []);

  // When selectedDate or attendanceRecords change, populate dailyDraft
  useEffect(() => {
    const dateRecords = attendanceRecords.filter((r) => r.date === selectedDate);
    const draftMap = {};

    staffList.forEach((st) => {
      const existing = dateRecords.find(
        (r) => r.staffId === st.id || r.staffMemberId === st.staffId
      );
      if (existing) {
        draftMap[st.id] = {
          staffId: st.id,
          staffMemberId: st.staffId || st.id,
          staffName: st.name,
          institute: st.institute,
          status: existing.status || "present",
          inTime: existing.inTime || "08:45 AM",
          outTime: existing.outTime || "05:15 PM",
          remarks: existing.remarks || "",
        };
      } else {
        draftMap[st.id] = {
          staffId: st.id,
          staffMemberId: st.staffId || st.id,
          staffName: st.name,
          institute: st.institute,
          status: "present",
          inTime: "08:45 AM",
          outTime: "05:15 PM",
          remarks: "",
        };
      }
    });

    setDailyDraft(draftMap);
    setSavedSuccess(false);
  }, [selectedDate, staffList, attendanceRecords]);

  // Filtered staff list by institute
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (selectedInstitute === "all") return true;
      return s.institute === selectedInstitute;
    });
  }, [staffList, selectedInstitute]);

  // Daily statistics for the selected date
  const dailyStats = useMemo(() => {
    const records = Object.values(dailyDraft).filter((d) => {
      if (selectedInstitute === "all") return true;
      return d.institute === selectedInstitute;
    });

    const total = records.length;
    const present = records.filter((r) => r.status === "present").length;
    const absent = records.filter((r) => r.status === "absent").length;
    const halfDay = records.filter((r) => r.status === "half_day").length;
    const leave = records.filter((r) => r.status === "leave").length;
    const rate = total > 0 ? Math.round(((present + halfDay * 0.5) / total) * 100) : 0;

    return { total, present, absent, halfDay, leave, rate };
  }, [dailyDraft, selectedInstitute]);

  // Monthly summary calculation
  const monthlyData = useMemo(() => {
    return getStaffAttendanceMonthlySummary(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, attendanceRecords, staffList]);

  const filteredMonthlySummary = useMemo(() => {
    return monthlyData.staffSummary.filter((st) => {
      if (selectedInstitute === "all") return true;
      return st.institute === selectedInstitute;
    });
  }, [monthlyData, selectedInstitute]);

  // Handlers for daily draft changes
  const handleStatusChange = (staffId, newStatus) => {
    setDailyDraft((prev) => {
      const current = prev[staffId] || {};
      let inTime = current.inTime;
      let outTime = current.outTime;
      if (newStatus === "absent" || newStatus === "leave") {
        inTime = "—";
        outTime = "—";
      } else if (newStatus === "half_day") {
        inTime = inTime === "—" ? "09:00 AM" : inTime;
        outTime = "01:30 PM";
      } else if (newStatus === "present") {
        inTime = inTime === "—" ? "08:45 AM" : inTime;
        outTime = outTime === "—" || outTime === "01:30 PM" ? "05:15 PM" : outTime;
      }

      return {
        ...prev,
        [staffId]: {
          ...current,
          status: newStatus,
          inTime,
          outTime,
        },
      };
    });
    setSavedSuccess(false);
  };

  const handleFieldChange = (staffId, field, val) => {
    setDailyDraft((prev) => ({
      ...prev,
      [staffId]: {
        ...(prev[staffId] || {}),
        [field]: val,
      },
    }));
    setSavedSuccess(false);
  };

  const handleMarkAll = (status) => {
    setDailyDraft((prev) => {
      const next = { ...prev };
      filteredStaff.forEach((st) => {
        let inTime = "08:45 AM";
        let outTime = "05:15 PM";
        if (status === "absent" || status === "leave") {
          inTime = "—";
          outTime = "—";
        } else if (status === "half_day") {
          inTime = "09:00 AM";
          outTime = "01:30 PM";
        }
        next[st.id] = {
          ...(next[st.id] || {}),
          status,
          inTime,
          outTime,
        };
      });
      return next;
    });
    setSavedSuccess(false);
  };

  const handleSaveDaily = async () => {
    setSaving(true);
    try {
      const listToSave = Object.values(dailyDraft);
      await saveBulkStaffAttendance(selectedDate, listToSave);
      logActivity({
        staffId: user?.id || "admin",
        staffName: user?.name || "Administrator",
        institute: selectedInstitute !== "all" ? selectedInstitute : "all",
        message: `Marked staff attendance for ${selectedDate} (${listToSave.length} staff members)`,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      alert("Failed to save staff attendance: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Export handlers
  const handleExportDailyExcel = () => {
    const rows = filteredStaff.map((st) => {
      const d = dailyDraft[st.id] || {};
      return {
        "Date": selectedDate,
        "Staff ID": st.staffId || st.id,
        "Staff Name": st.name,
        "Institute": (st.institute || "").toUpperCase(),
        "Designation": st.designation || "",
        "Subject / Stream": st.subject || "",
        "Attendance Status": (d.status || "present").toUpperCase(),
        "In Time": d.inTime || "—",
        "Out Time": d.outTime || "—",
        "Remarks": d.remarks || "",
      };
    });
    exportToExcelCSV(rows, `Staff_Attendance_${selectedDate}`);
  };

  const handleExportMonthlyExcel = () => {
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const monthName = monthNames[selectedMonth - 1];

    const rows = filteredMonthlySummary.map((st) => ({
      "Month": `${monthName} ${selectedYear}`,
      "Staff ID": st.staffId,
      "Staff Name": st.name,
      "Institute": (st.institute || "").toUpperCase(),
      "Designation": st.designation || "",
      "Working Days Recorded": st.workingDays,
      "Present Days": st.present,
      "Half Days": st.halfDay,
      "Approved Leaves": st.leave,
      "Absent Days": st.absent,
      "Effective Attendance %": `${st.attendancePercentage}%`,
    }));
    exportToExcelCSV(rows, `Staff_Monthly_Attendance_${monthName}_${selectedYear}`);
  };

  const handlePrintDailyPdf = () => {
    const rows = filteredStaff.map((st) => {
      const d = dailyDraft[st.id] || {};
      return [
        st.staffId || st.id,
        st.name,
        (st.institute || "").toUpperCase(),
        (d.status || "present").toUpperCase(),
        d.inTime || "—",
        d.outTime || "—",
        d.remarks || "—",
      ];
    });

    printReportAsPdf({
      title: "Shreeji Institute — Daily Staff Attendance Report",
      subtitle: `Date: ${selectedDate} | Department: ${selectedInstitute.toUpperCase()} | Generated By: Administration`,
      columns: ["Staff ID", "Staff Name", "Department", "Status", "In Time", "Out Time", "Remarks"],
      rows,
    });
  };

  const handlePrintMonthlyPdf = () => {
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const monthName = monthNames[selectedMonth - 1];

    const rows = filteredMonthlySummary.map((st) => [
      st.staffId,
      st.name,
      (st.institute || "").toUpperCase(),
      String(st.workingDays),
      String(st.present),
      String(st.halfDay),
      String(st.leave),
      String(st.absent),
      `${st.attendancePercentage}%`,
    ]);

    printReportAsPdf({
      title: `Shreeji Institute — Staff Monthly Attendance Summary`,
      subtitle: `Month: ${monthName} ${selectedYear} | Department: ${selectedInstitute.toUpperCase()} | Generated by: Administration`,
      columns: [
        "Staff ID",
        "Staff Name",
        "Dept",
        "Days",
        "Present",
        "Half Day",
        "Leave",
        "Absent",
        "Attendance %",
      ],
      rows,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-primary-lightred text-primary-red uppercase tracking-wide">
              Admin Portal
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-surface-soft text-text-heading border border-surface-border">
              Staff Attendance &amp; Biometric Registry
            </span>
          </div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            Staff Daily &amp; Monthly Attendance
          </h1>
          <p className="text-text-muted mt-1 text-sm">
            Track daily faculty check-ins, record working hours, leaves, and generate monthly payroll attendance summaries.
          </p>
        </div>

        {/* View Switcher: Daily vs Monthly */}
        <div className="flex items-center bg-surface-soft p-1 rounded-lg border border-surface-border shadow-sm">
          <button
            type="button"
            onClick={() => setActiveSubTab("daily")}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all flex items-center gap-2 ${
              activeSubTab === "daily"
                ? "bg-white text-text-heading shadow-sm"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>📅</span>
            <span>Daily Attendance Marking</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("monthly")}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-all flex items-center gap-2 ${
              activeSubTab === "monthly"
                ? "bg-white text-text-heading shadow-sm"
                : "text-text-muted hover:text-text-heading"
            }`}
          >
            <span>📊</span>
            <span>Monthly Attendance Summary</span>
          </button>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white p-4 rounded-lg border border-surface-border shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Institute filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-text-muted">Department:</span>
            <div className="flex items-center bg-surface-soft p-0.5 rounded border border-surface-border">
              <button
                type="button"
                onClick={() => setSelectedInstitute("all")}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  selectedInstitute === "all"
                    ? "bg-white text-primary-red shadow-xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                All Departments
              </button>
              <button
                type="button"
                onClick={() => setSelectedInstitute("commerce")}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  selectedInstitute === "commerce"
                    ? "bg-white text-primary-red shadow-xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                💼 Commerce
              </button>
              <button
                type="button"
                onClick={() => setSelectedInstitute("computer")}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  selectedInstitute === "computer"
                    ? "bg-white text-primary-red shadow-xs"
                    : "text-text-muted hover:text-text-heading"
                }`}
              >
                💻 Computer
              </button>
            </div>
          </div>

          {activeSubTab === "daily" ? (
            /* Date selector */
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-text-muted">Select Date:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded border border-surface-border px-3 py-1 text-xs font-semibold text-text-heading focus:outline-none focus:ring-1 focus:ring-primary-red"
              />
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso())}
                className="text-xs font-semibold px-2 py-1 rounded bg-surface-soft hover:bg-surface-border text-text-heading border border-surface-border transition-colors"
              >
                Today
              </button>
            </div>
          ) : (
            /* Month & Year selector */
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-text-muted">Month &amp; Year:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="rounded border border-surface-border px-3 py-1 text-xs font-semibold text-text-heading focus:outline-none"
              >
                {[
                  "January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December",
                ].map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="rounded border border-surface-border px-3 py-1 text-xs font-semibold text-text-heading focus:outline-none"
              >
                {[2025, 2026, 2027, 2028].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Action & Export buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {activeSubTab === "daily" ? (
            <>
              <button
                type="button"
                onClick={handleExportDailyExcel}
                className="px-3 py-1.5 text-xs font-semibold rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5"
                title="Download today's attendance as Excel CSV"
              >
                <span>📥</span>
                <span>Export Excel</span>
              </button>
              <button
                type="button"
                onClick={handlePrintDailyPdf}
                className="px-3 py-1.5 text-xs font-semibold rounded border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5"
                title="Print daily attendance sheet"
              >
                <span>🖨️</span>
                <span>Print / PDF</span>
              </button>
              <Button
                variant="primary"
                onClick={handleSaveDaily}
                disabled={saving}
                className="px-4 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <span>💾</span>
                <span>{saving ? "Saving..." : "Save Today's Attendance"}</span>
              </Button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleExportMonthlyExcel}
                className="px-3 py-1.5 text-xs font-semibold rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5"
                title="Download monthly attendance spreadsheet"
              >
                <span>📥</span>
                <span>Export Monthly Excel</span>
              </button>
              <button
                type="button"
                onClick={handlePrintMonthlyPdf}
                className="px-3 py-1.5 text-xs font-semibold rounded border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5"
                title="Print monthly attendance summary"
              >
                <span>🖨️</span>
                <span>Print Summary PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {savedSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">✅</span>
            <span>Attendance records for <strong>{selectedDate}</strong> successfully saved &amp; logged!</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedSuccess(false)}
            className="text-emerald-700 hover:text-emerald-900 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Stats Cards */}
      {activeSubTab === "daily" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white p-3.5 rounded-lg border border-surface-border shadow-xs">
            <span className="text-[11px] text-text-muted font-medium block">Total Faculty</span>
            <span className="text-xl font-bold text-text-heading mt-0.5 block">{dailyStats.total}</span>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-emerald-100 bg-emerald-50/20 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-emerald-700 font-semibold block">Present</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <span className="text-xl font-bold text-emerald-700 mt-0.5 block">{dailyStats.present}</span>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-rose-100 bg-rose-50/20 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-rose-700 font-semibold block">Absent</span>
              <span className="w-2 h-2 rounded-full bg-rose-500" />
            </div>
            <span className="text-xl font-bold text-rose-700 mt-0.5 block">{dailyStats.absent}</span>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-amber-100 bg-amber-50/20 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-amber-700 font-semibold block">Half Day</span>
              <span className="w-2 h-2 rounded-full bg-amber-500" />
            </div>
            <span className="text-xl font-bold text-amber-700 mt-0.5 block">{dailyStats.halfDay}</span>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-purple-100 bg-purple-50/20 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-purple-700 font-semibold block">On Leave</span>
              <span className="w-2 h-2 rounded-full bg-purple-500" />
            </div>
            <span className="text-xl font-bold text-purple-700 mt-0.5 block">{dailyStats.leave}</span>
          </div>

          <div className="bg-white p-3.5 rounded-lg border border-primary-red/20 bg-primary-lightred/20 shadow-xs">
            <span className="text-[11px] text-primary-red font-semibold block">Attendance Rate</span>
            <span className="text-xl font-bold text-primary-red mt-0.5 block">{dailyStats.rate}%</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs">
            <span className="text-xs text-text-muted font-medium block">Working Days Marked</span>
            <span className="text-2xl font-bold text-text-heading mt-1 block">
              {monthlyData.workingDays} days
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs">
            <span className="text-xs text-text-muted font-medium block">Total Staff Monitored</span>
            <span className="text-2xl font-bold text-text-heading mt-1 block">
              {filteredMonthlySummary.length}
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs">
            <span className="text-xs text-text-muted font-medium block">Avg Faculty Attendance</span>
            <span className="text-2xl font-bold text-emerald-700 mt-1 block">
              {filteredMonthlySummary.length > 0
                ? Math.round(
                    filteredMonthlySummary.reduce((sum, s) => sum + s.attendancePercentage, 0) /
                      filteredMonthlySummary.length
                  )
                : 0}
              %
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs">
            <span className="text-xs text-text-muted font-medium block">Total Recorded Leaves</span>
            <span className="text-2xl font-bold text-purple-700 mt-1 block">
              {filteredMonthlySummary.reduce((sum, s) => sum + s.leave, 0)}
            </span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {activeSubTab === "daily" ? (
        /* DAILY ATTENDANCE MARKING TABLE */
        <div className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden">
          {/* Fast marking action bar */}
          <div className="p-3.5 bg-surface-soft border-b border-surface-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-text-heading">Quick Actions for Listed Faculty:</span>
              <button
                type="button"
                onClick={() => handleMarkAll("present")}
                className="px-2.5 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-semibold transition-colors"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll("absent")}
                className="px-2.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 font-semibold transition-colors"
              >
                Mark All Absent
              </button>
              <button
                type="button"
                onClick={() => handleMarkAll("leave")}
                className="px-2.5 py-1 rounded bg-purple-100 hover:bg-purple-200 text-purple-800 font-semibold transition-colors"
              >
                Mark All Leave
              </button>
            </div>

            <span className="text-text-muted">
              Displaying <strong>{filteredStaff.length}</strong> staff members
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-soft/80 text-left text-xs font-semibold text-text-heading uppercase tracking-wider border-b border-surface-border">
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Staff ID &amp; Dept</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Check-In / Check-Out</th>
                  <th className="px-4 py-3">Remarks / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                      No staff members found for the selected department.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((st) => {
                    const draft = dailyDraft[st.id] || {
                      status: "present",
                      inTime: "08:45 AM",
                      outTime: "05:15 PM",
                      remarks: "",
                    };

                    const isCommerce = st.institute === "commerce";

                    return (
                      <tr key={st.id} className="hover:bg-surface-soft/30 transition-colors">
                        {/* Staff Name & Designation */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary-lightred text-primary-red font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-xs">
                              {(st.name || "S").slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-semibold text-text-heading block text-sm">
                                {st.name}
                              </span>
                              <span className="text-xs text-text-muted block">
                                {st.designation || "Faculty Member"} · {st.subject || ""}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Staff ID & Institute */}
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1 items-start">
                            <span className="font-mono text-xs font-bold text-text-heading bg-surface-soft px-2 py-0.5 rounded border border-surface-border">
                              {st.staffId || st.id}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                isCommerce
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-blue-50 text-blue-800 border border-blue-200"
                              }`}
                            >
                              {isCommerce ? "💼 Commerce Institute" : "💻 Computer Institute"}
                            </span>
                          </div>
                        </td>

                        {/* Status Button Group */}
                        <td className="px-4 py-3">
                          <div className="inline-flex rounded-md shadow-xs" role="group">
                            {["present", "half_day", "leave", "absent"].map((stKey) => {
                              const active = draft.status === stKey;
                              const cfg = STATUS_CONFIG[stKey];
                              return (
                                <button
                                  key={stKey}
                                  type="button"
                                  onClick={() => handleStatusChange(st.id, stKey)}
                                  className={`px-2.5 py-1 text-xs font-semibold first:rounded-l-md last:rounded-r-md border border-surface-border transition-colors ${
                                    active
                                      ? cfg.activeBtn
                                      : "bg-white text-text-body hover:bg-surface-soft"
                                  }`}
                                >
                                  {cfg.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        {/* Timings */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={draft.inTime || ""}
                              onChange={(e) => handleFieldChange(st.id, "inTime", e.target.value)}
                              placeholder="In Time"
                              disabled={draft.status === "absent" || draft.status === "leave"}
                              className="w-24 rounded border border-surface-border px-2 py-1 text-xs font-medium text-text-heading focus:outline-none focus:ring-1 focus:ring-primary-red disabled:bg-surface-soft disabled:text-text-muted"
                            />
                            <span className="text-text-muted text-xs">to</span>
                            <input
                              type="text"
                              value={draft.outTime || ""}
                              onChange={(e) => handleFieldChange(st.id, "outTime", e.target.value)}
                              placeholder="Out Time"
                              disabled={draft.status === "absent" || draft.status === "leave"}
                              className="w-24 rounded border border-surface-border px-2 py-1 text-xs font-medium text-text-heading focus:outline-none focus:ring-1 focus:ring-primary-red disabled:bg-surface-soft disabled:text-text-muted"
                            />
                          </div>
                        </td>

                        {/* Remarks */}
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={draft.remarks || ""}
                            onChange={(e) => handleFieldChange(st.id, "remarks", e.target.value)}
                            placeholder="Optional notes..."
                            className="w-full min-w-[140px] rounded border border-surface-border px-2.5 py-1 text-xs text-text-heading focus:outline-none focus:ring-1 focus:ring-primary-red"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer Save Bar */}
          <div className="p-4 bg-surface-soft border-t border-surface-border flex items-center justify-between">
            <span className="text-xs text-text-muted">
              Make sure to click <strong>Save Today's Attendance</strong> after updating statuses.
            </span>
            <Button
              variant="primary"
              onClick={handleSaveDaily}
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>💾</span>
              <span>{saving ? "Saving..." : "Save Today's Attendance"}</span>
            </Button>
          </div>
        </div>
      ) : (
        /* MONTHLY ATTENDANCE SUMMARY VIEW */
        <div className="bg-white rounded-lg shadow-card border border-surface-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-surface-soft text-left text-xs font-semibold text-text-heading uppercase tracking-wider border-b border-surface-border">
                  <th className="px-4 py-3.5">Staff Member</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5 text-center">Working Days</th>
                  <th className="px-4 py-3.5 text-center text-emerald-700">Present</th>
                  <th className="px-4 py-3.5 text-center text-amber-700">Half Day</th>
                  <th className="px-4 py-3.5 text-center text-purple-700">Leave</th>
                  <th className="px-4 py-3.5 text-center text-rose-700">Absent</th>
                  <th className="px-4 py-3.5">Attendance Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredMonthlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-text-muted">
                      No attendance data found for this month.
                    </td>
                  </tr>
                ) : (
                  filteredMonthlySummary.map((st) => {
                    const isCommerce = st.institute === "commerce";
                    const rate = st.attendancePercentage;
                    const progressColor =
                      rate >= 85 ? "bg-emerald-500" : rate >= 70 ? "bg-amber-500" : "bg-rose-500";

                    return (
                      <tr key={st.id || st.staffId} className="hover:bg-surface-soft/30 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary-lightred text-primary-red font-bold flex items-center justify-center text-xs flex-shrink-0">
                              {(st.name || "S").slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-semibold text-text-heading block">
                                {st.name}
                              </span>
                              <span className="text-xs text-text-muted font-mono block">
                                {st.staffId} · {st.designation || ""}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded ${
                              isCommerce
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "bg-blue-50 text-blue-800 border border-blue-200"
                            }`}
                          >
                            {isCommerce ? "Commerce" : "Computer"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-center font-semibold text-text-heading">
                          {st.workingDays}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-emerald-700 bg-emerald-50/30">
                          {st.present}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-amber-700 bg-amber-50/30">
                          {st.halfDay}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-purple-700 bg-purple-50/30">
                          {st.leave}
                        </td>

                        <td className="px-4 py-3.5 text-center font-bold text-rose-700 bg-rose-50/30">
                          {st.absent}
                        </td>

                        <td className="px-4 py-3.5 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-surface-soft overflow-hidden border border-surface-border">
                              <div
                                className={`h-full rounded-full ${progressColor}`}
                                style={{ width: `${Math.min(100, rate)}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-text-heading w-10 text-right">
                              {rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
