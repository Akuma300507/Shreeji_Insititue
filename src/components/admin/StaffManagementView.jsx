import React, { useState, useEffect, useMemo } from "react";
import {
  getAllStaffMembers,
  watchAllStaffMembers,
  generateNextStaffId,
  generateSecurePassword,
  addStaffMember,
  updateStaffMember,
  deleteStaffMember,
} from "../../services/localDataService.js";
import { exportToExcelCSV, printReportAsPdf } from "../../utils/exportUtils.js";

export default function StaffManagementView() {
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all"); // "all" | "commerce" | "computer"
  const [copiedId, setCopiedId] = useState(null);
  const [copiedText, setCopiedText] = useState("");
  const [hiddenPasswordMap, setHiddenPasswordMap] = useState({});

  // Add Staff Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    institute: "commerce",
    designation: "Faculty",
    subject: "",
    phone: "",
    email: "",
    staffId: "",
    password: "",
  });
  const [addError, setAddError] = useState("");
  const [addSuccess, setAddSuccess] = useState(null); // holds created staff for copy banner

  // Edit Staff Modal State
  const [editingStaff, setEditingStaff] = useState(null);
  const [editError, setEditError] = useState("");

  // Reset Password Modal State
  const [resetStaff, setResetStaff] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    const unsub = watchAllStaffMembers(setStaffList);
    return () => unsub();
  }, []);

  const handleCopy = (text, id, label = "Copied!") => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setCopiedText(label);
    setTimeout(() => {
      setCopiedId(null);
      setCopiedText("");
    }, 2500);
  };

  const toggleShowPassword = (id) => {
    setHiddenPasswordMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Open Add Modal and prefill generated ID & password
  const openAddModal = (defaultDept = "commerce") => {
    const genId = generateNextStaffId(defaultDept);
    const genPass = generateSecurePassword();
    setAddForm({
      name: "",
      institute: defaultDept,
      designation: defaultDept === "computer" ? "Computer Faculty" : "Commerce Faculty",
      subject: defaultDept === "computer" ? "Web & Programming" : "Accounts & Statistics",
      phone: "",
      email: "",
      staffId: genId,
      password: genPass,
    });
    setAddError("");
    setAddSuccess(null);
    setIsAddModalOpen(true);
  };

  const handleRegenerateId = (dept = addForm.institute) => {
    const next = generateNextStaffId(dept);
    setAddForm((prev) => ({ ...prev, staffId: next }));
  };

  const handleRegeneratePassword = () => {
    const nextPass = generateSecurePassword();
    setAddForm((prev) => ({ ...prev, password: nextPass }));
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setAddError("");
    try {
      if (!addForm.name.trim()) throw new Error("Staff name is required.");
      if (!addForm.email.trim()) throw new Error("Staff email is required.");
      if (!addForm.staffId.trim()) throw new Error("Staff ID is required.");
      if (!addForm.password.trim()) throw new Error("Staff password is required.");

      const created = await addStaffMember(addForm);
      setAddSuccess(created);
      // Keep form open with success message so credentials can be copied, or allow close
    } catch (err) {
      setAddError(err.message || "Failed to create staff member.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError("");
    try {
      if (!editingStaff.name.trim()) throw new Error("Staff name is required.");
      if (!editingStaff.email.trim()) throw new Error("Staff email is required.");
      if (!editingStaff.staffId || !editingStaff.staffId.trim()) {
        throw new Error("Staff ID is required.");
      }

      const originalKey = editingStaff._originalKey || editingStaff.staffId || editingStaff.id;
      const updates = {
        staffId: editingStaff.staffId.trim(),
        name: editingStaff.name.trim(),
        email: editingStaff.email.trim().toLowerCase(),
        institute: editingStaff.institute,
        designation: editingStaff.designation?.trim(),
        subject: editingStaff.subject?.trim(),
        phone: editingStaff.phone?.trim(),
        status: editingStaff.status || "active",
      };
      if (editingStaff.newPassword && editingStaff.newPassword.trim()) {
        updates.password = editingStaff.newPassword.trim();
      }

      await updateStaffMember(originalKey, updates);
      setEditingStaff(null);
    } catch (err) {
      setEditError(err.message || "Failed to update staff member.");
    }
  };

  const handleSaveResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword.trim()) return;
    try {
      await updateStaffMember(resetStaff.staffId || resetStaff.id, {
        password: newPassword.trim(),
      });
      setResetSuccess(true);
      setTimeout(() => {
        setResetStaff(null);
        setResetSuccess(false);
        setNewPassword("");
      }, 1500);
    } catch (err) {
      alert("Error resetting password: " + err.message);
    }
  };

  const handleDeleteStaff = async (staff) => {
    const confirmName = window.prompt(
      `Are you sure you want to delete staff account "${staff.name}" (${staff.staffId})?\nType "DELETE" to confirm:`
    );
    if (confirmName === "DELETE") {
      try {
        await deleteStaffMember(staff.staffId || staff.id);
      } catch (err) {
        alert("Failed to delete staff account: " + err.message);
      }
    }
  };

  const formatCredentialsMessage = (s) => {
    const origin = window.location.origin;
    return `🎓 *SHREEJI INSTITUTE — STAFF PORTAL LOGIN CREDENTIALS*\n` +
      `--------------------------------------------------\n` +
      `👤 *Staff Name:* ${s.name}\n` +
      `🆔 *Staff ID:* ${s.staffId || s.id}\n` +
      `📧 *Login Email:* ${s.email}\n` +
      `🔑 *Login Password:* ${s.password || "(Configured securely — reset in Admin Portal if needed)"}\n` +
      `🏢 *Department:* ${s.institute === "computer" ? "Computer Classes" : "Commerce Classes"}\n` +
      `📚 *Subject / Role:* ${s.subject || s.designation || "Faculty"}\n` +
      `🌐 *Login Portal:* ${origin}/staff/login\n` +
      `--------------------------------------------------\n` +
      `You can sign in using either your Staff ID or your Email address along with the password above.`;
  };

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (deptFilter !== "all" && s.institute !== deptFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.name?.toLowerCase().includes(q) ||
        s.staffId?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.phone?.toLowerCase().includes(q) ||
        s.subject?.toLowerCase().includes(q) ||
        s.designation?.toLowerCase().includes(q)
      );
    });
  }, [staffList, deptFilter, search]);

  const commerceCount = staffList.filter((s) => s.institute === "commerce").length;
  const computerCount = staffList.filter((s) => s.institute === "computer").length;

  const handleExportStaffExcel = () => {
    const headers = [
      "Staff ID",
      "Full Name",
      "Department",
      "Designation",
      "Subject",
      "Email Address",
      "Phone Number",
      "Status",
    ];
    const rows = filteredStaff.map((s) => [
      s.staffId || s.id,
      s.name,
      s.institute === "computer" ? "Computer Institute" : "Commerce Institute",
      s.designation || "Faculty",
      s.subject || "—",
      s.email,
      s.phone || "—",
      s.status || "Active",
    ]);
    exportToExcelCSV(`Shreeji_Staff_Members_List_${Date.now()}`, headers, rows);
  };

  const handleExportStaffPdf = () => {
    const headers = [
      "Staff ID",
      "Full Name",
      "Department",
      "Designation",
      "Subject",
      "Email",
      "Phone",
      "Status",
    ];
    const rows = filteredStaff.map((s) => [
      s.staffId || s.id,
      s.name,
      s.institute === "computer" ? "Computer" : "Commerce",
      s.designation || "Faculty",
      s.subject || "—",
      s.email,
      s.phone || "—",
      s.status || "Active",
    ]);
    printReportAsPdf({
      title: "Staff Members & Faculty Directory",
      subtitle: `Department: ${deptFilter.toUpperCase()}`,
      badge: `${filteredStaff.length} Members`,
      headers,
      rows,
      summaryKpis: [
        { label: "Total Staff", value: staffList.length },
        { label: "Commerce Faculty", value: commerceCount },
        { label: "Computer Faculty", value: computerCount },
        { label: "Active Status", value: "100%", color: "green" },
      ],
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">👨‍🏫</span>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-heading">
              Staff Members & Faculty Management
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted mt-1">
            Add staff members, generate official Staff IDs & passwords, configure teaching subjects, and manage portal access credentials.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportStaffExcel}
            className="px-3 py-2 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-1.5"
            title="Download staff list as Excel / CSV sheet"
          >
            <span>📊</span>
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportStaffPdf}
            className="px-3 py-2 rounded-md bg-white border border-surface-border hover:bg-surface-soft text-text-heading font-semibold text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-1.5"
            title="Download / print staff list as PDF"
          >
            <span>📄</span>
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => openAddModal("commerce")}
            className="px-4 py-2 rounded-md bg-primary-red hover:bg-red-600 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2"
          >
            <span>+ Add Staff Member</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-text-muted font-medium">Total Staff Members</div>
            <div className="text-2xl font-bold font-heading text-text-heading mt-0.5">{staffList.length}</div>
          </div>
          <span className="text-2xl">👥</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-text-muted font-medium">Commerce Faculty</div>
            <div className="text-2xl font-bold font-heading text-blue-700 mt-0.5">{commerceCount}</div>
          </div>
          <span className="text-2xl">💼</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-text-muted font-medium">Computer Faculty</div>
            <div className="text-2xl font-bold font-heading text-purple-700 mt-0.5">{computerCount}</div>
          </div>
          <span className="text-2xl">💻</span>
        </div>
        <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs text-text-muted font-medium">Active Accounts</div>
            <div className="text-2xl font-bold font-heading text-emerald-600 mt-0.5">{staffList.length}</div>
          </div>
          <span className="text-2xl">✅</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <span className="absolute left-3 top-2.5 text-text-muted text-sm">🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, email, subject..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-md border border-surface-border focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-2 text-xs text-text-muted hover:text-text-heading"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs text-text-muted font-medium whitespace-nowrap">Department:</span>
          {[
            { id: "all", label: "All Departments" },
            { id: "commerce", label: "💼 Commerce" },
            { id: "computer", label: "💻 Computer" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDeptFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                deptFilter === tab.id
                  ? "bg-text-heading text-white shadow-xs"
                  : "bg-surface-soft text-text-body hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Staff Table / Cards */}
      <div className="bg-white rounded-lg border border-surface-border shadow-xs overflow-hidden">
        {filteredStaff.length === 0 ? (
          <div className="p-12 text-center text-text-muted text-sm">
            No staff members found matching your search.
            <div className="mt-3">
              <button
                type="button"
                onClick={() => openAddModal("commerce")}
                className="text-xs text-primary-red font-semibold hover:underline"
              >
                + Add a new staff member now
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-surface-soft border-b border-surface-border text-text-muted font-semibold text-[11px] sm:text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Staff ID</th>
                  <th className="py-3 px-4">Department & Subject</th>
                  <th className="py-3 px-4">Login Email & Phone</th>
                  <th className="py-3 px-4">Password</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {filteredStaff.map((staff) => {
                  const isCommerce = staff.institute === "commerce";
                  const isVisible = !hiddenPasswordMap[staff.staffId || staff.id];
                  const isCopied = copiedId === (staff.staffId || staff.id);

                  return (
                    <tr key={staff.staffId || staff.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Name & Designation */}
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs uppercase shadow-xs shrink-0 ${
                              isCommerce ? "bg-blue-100 text-blue-700" : "bg-purple-100 text-purple-700"
                            }`}
                          >
                            {staff.name
                              ? staff.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join("")
                              : "ST"}
                          </div>
                          <div>
                            <div className="font-semibold text-text-heading">{staff.name}</div>
                            <div className="text-[11px] text-text-muted">{staff.designation || "Faculty"}</div>
                          </div>
                        </div>
                      </td>

                      {/* Staff ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded font-mono text-xs font-bold text-slate-800 border border-slate-200">
                          <span>{staff.staffId || staff.id}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(staff.staffId || staff.id, staff.staffId || staff.id, "ID Copied!")}
                            className="text-text-muted hover:text-text-heading text-[11px]"
                            title="Copy Staff ID"
                          >
                            📋
                          </button>
                        </div>
                      </td>

                      {/* Department & Subject */}
                      <td className="py-3.5 px-4 min-w-[170px]">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-1 ${
                            isCommerce ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-purple-50 text-purple-700 border border-purple-200"
                          }`}
                        >
                          {isCommerce ? "💼 Commerce Classes" : "💻 Computer Classes"}
                        </span>
                        <div className="text-xs text-text-body font-medium">{staff.subject || "General Faculty"}</div>
                      </td>

                      {/* Email & Phone */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-text-heading font-medium">{staff.email}</div>
                        <div className="text-[11px] text-text-muted">{staff.phone || "No phone added"}</div>
                      </td>

                      {/* Password */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {staff.password ? (
                          <div className="flex items-center gap-1.5 bg-slate-50 border border-surface-border px-2 py-1 rounded w-fit">
                            <span className="font-mono font-bold text-xs text-emerald-700">
                              {isVisible ? staff.password : "••••••••"}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleShowPassword(staff.staffId || staff.id)}
                              className="text-text-muted hover:text-text-heading text-xs px-1"
                              title={isVisible ? "Hide Password" : "Show Password"}
                            >
                              {isVisible ? "🙈" : "👁️"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(staff.password, `${staff.staffId || staff.id}_pass`, "Pass Copied!")}
                              className="text-text-muted hover:text-primary-red text-xs px-1"
                              title="Copy Password"
                            >
                              📋
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            Reset to set
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(formatCredentialsMessage(staff), staff.staffId || staff.id, "Credentials Copied!")
                            }
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-text-heading text-xs font-medium transition-colors flex items-center gap-1"
                            title="Copy full WhatsApp/Email credentials message"
                          >
                            <span>📋</span>
                            <span>{isCopied ? copiedText : "Copy Login"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setResetStaff(staff);
                              setNewPassword(generateSecurePassword());
                              setResetSuccess(false);
                            }}
                            className="p-1.5 rounded hover:bg-slate-100 text-amber-600 text-xs"
                            title="Reset Password"
                          >
                            🔑
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingStaff({
                                ...staff,
                                _originalKey: staff.staffId || staff.id,
                                newPassword: "",
                              });
                              setEditError("");
                            }}
                            className="p-1.5 rounded hover:bg-slate-100 text-blue-600 text-xs"
                            title="Edit Staff Member, ID & Password"
                          >
                            ✏️
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(staff)}
                            className="p-1.5 rounded hover:bg-red-50 text-red-500 text-xs"
                            title="Delete Staff Account"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =========================================================================
          ADD STAFF MEMBER MODAL
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-surface-border w-full max-w-lg overflow-hidden my-6">
            <div className="px-6 py-4 bg-surface-soft border-b border-surface-border flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-lg text-text-heading flex items-center gap-2">
                  <span>👨‍🏫</span>
                  <span>Add New Staff Member</span>
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Generate Staff ID & Password and grant portal access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-text-muted hover:text-text-heading"
              >
                ✕
              </button>
            </div>

            {addSuccess ? (
              <div className="p-6 flex flex-col gap-5">
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                    <span>✅</span>
                    <span>Staff Account Successfully Created!</span>
                  </div>
                  <div className="bg-white p-3.5 rounded border border-emerald-200 font-mono text-xs flex flex-col gap-1.5">
                    <div><span className="text-text-muted">Name:</span> <strong className="text-text-heading">{addSuccess.name}</strong></div>
                    <div><span className="text-text-muted">Staff ID:</span> <strong className="text-primary-red">{addSuccess.staffId}</strong></div>
                    <div><span className="text-text-muted">Email:</span> <strong className="text-text-heading">{addSuccess.email}</strong></div>
                    <div><span className="text-text-muted">Password:</span> <strong className="text-emerald-700">{addSuccess.password}</strong></div>
                    <div><span className="text-text-muted">Department:</span> <strong className="text-text-heading">{addSuccess.institute === "computer" ? "Computer Classes" : "Commerce Classes"}</strong></div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(formatCredentialsMessage(addSuccess), "modal_copy", "Copied Successfully!")}
                    className="w-full py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <span>📋</span>
                    <span>{copiedId === "modal_copy" ? copiedText : "Copy Login Credentials (WhatsApp / Email)"}</span>
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openAddModal(addForm.institute)}
                      className="flex-1 py-2 rounded-md bg-surface-soft hover:bg-slate-200 text-text-heading font-medium text-xs transition-colors"
                    >
                      + Add Another Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="flex-1 py-2 rounded-md bg-text-heading hover:bg-slate-800 text-white font-medium text-xs transition-colors"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateStaff} className="p-6 flex flex-col gap-4">
                {addError && (
                  <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
                    ⚠️ {addError}
                  </div>
                )}

                {/* Institute Department Picker */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-heading">Department Branch *</span>
                  <div className="grid grid-cols-2 gap-2">
                    <label
                      className={`flex items-center gap-2 p-2.5 rounded-md border cursor-pointer text-xs font-semibold transition-colors ${
                        addForm.institute === "commerce"
                          ? "bg-blue-50 border-blue-400 text-blue-900"
                          : "border-surface-border text-text-body hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="institute"
                        checked={addForm.institute === "commerce"}
                        onChange={() => {
                          setAddForm((p) => ({
                            ...p,
                            institute: "commerce",
                            designation: "Commerce Faculty",
                            subject: "Accounts & Statistics",
                          }));
                          handleRegenerateId("commerce");
                        }}
                      />
                      <span>💼 Commerce Classes</span>
                    </label>

                    <label
                      className={`flex items-center gap-2 p-2.5 rounded-md border cursor-pointer text-xs font-semibold transition-colors ${
                        addForm.institute === "computer"
                          ? "bg-purple-50 border-purple-400 text-purple-900"
                          : "border-surface-border text-text-body hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="institute"
                        checked={addForm.institute === "computer"}
                        onChange={() => {
                          setAddForm((p) => ({
                            ...p,
                            institute: "computer",
                            designation: "Computer Faculty",
                            subject: "Web & Programming",
                          }));
                          handleRegenerateId("computer");
                        }}
                      />
                      <span>💻 Computer Classes</span>
                    </label>
                  </div>
                </div>

                {/* Full Name */}
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    placeholder="e.g. Nilesh Shah, Anita Trivedi"
                    className="rounded-md border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                {/* Email Address */}
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">Login Email *</span>
                  <input
                    type="email"
                    required
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    placeholder="e.g. nilesh@shreeji.com"
                    className="rounded-md border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                {/* Subject & Designation */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-text-heading">Subject / Specialty</span>
                    <input
                      type="text"
                      value={addForm.subject}
                      onChange={(e) => setAddForm({ ...addForm, subject: e.target.value })}
                      placeholder="e.g. Accounts, React, GSEB"
                      className="rounded-md border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-text-heading">Designation</span>
                    <input
                      type="text"
                      value={addForm.designation}
                      onChange={(e) => setAddForm({ ...addForm, designation: e.target.value })}
                      placeholder="e.g. Senior Faculty"
                      className="rounded-md border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                    />
                  </label>
                </div>

                {/* Phone */}
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">Phone / WhatsApp Number</span>
                  <input
                    type="tel"
                    value={addForm.phone}
                    onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="rounded-md border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                {/* Auto-Generated Staff ID */}
                <div className="p-3 bg-slate-50 rounded-lg border border-surface-border flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-heading flex items-center gap-1.5">
                      <span>🆔</span>
                      <span>Staff ID (Auto-Generated)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRegenerateId()}
                      className="text-[11px] font-semibold text-primary-red hover:underline"
                    >
                      ↻ Regenerate ID
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={addForm.staffId}
                    onChange={(e) => setAddForm({ ...addForm, staffId: e.target.value })}
                    className="rounded border border-surface-border px-3 py-1.5 text-xs font-mono font-bold text-text-heading bg-white"
                  />
                  <span className="text-[10px] text-text-muted">
                    Staff members can log in using either this Staff ID or their email address.
                  </span>
                </div>

                {/* Auto-Generated Password */}
                <div className="p-3 bg-slate-50 rounded-lg border border-surface-border flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-heading flex items-center gap-1.5">
                      <span>🔑</span>
                      <span>Password (Auto-Generated)</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRegeneratePassword}
                      className="text-[11px] font-semibold text-primary-red hover:underline"
                    >
                      ↻ Generate New Password
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                    className="rounded border border-surface-border px-3 py-1.5 text-xs font-mono font-bold text-emerald-800 bg-white"
                  />
                  <span className="text-[10px] text-text-muted">
                    You can share these credentials with the teacher immediately after creating their profile.
                  </span>
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 rounded-md bg-surface-soft hover:bg-slate-200 text-xs font-medium text-text-heading transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-primary-red hover:bg-red-600 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    Save & Create Staff Account
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          EDIT STAFF MEMBER MODAL
          ========================================================================= */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-surface-border w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-surface-soft border-b border-surface-border flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base text-text-heading">
                  Edit Staff Member
                </h3>
                <span className="text-xs font-mono text-text-muted font-bold">
                  {editingStaff.staffId || editingStaff.id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-text-muted"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 flex flex-col gap-3.5">
              {editError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs">
                  ⚠️ {editError}
                </div>
              )}

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Staff Login ID *</span>
                <input
                  type="text"
                  required
                  value={editingStaff.staffId || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, staffId: e.target.value })}
                  placeholder="e.g. STF-2026-001"
                  className="rounded-md border border-surface-border px-3 py-2 text-xs font-mono font-bold text-primary-red"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Full Name</span>
                <input
                  type="text"
                  required
                  value={editingStaff.name || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Email Address</span>
                <input
                  type="email"
                  required
                  value={editingStaff.email || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-heading">
                    New Password (leave blank to keep existing)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingStaff({ ...editingStaff, newPassword: generateSecurePassword() })
                    }
                    className="text-[11px] font-semibold text-primary-red hover:underline"
                  >
                    ↻ Generate
                  </button>
                </div>
                <input
                  type="text"
                  value={editingStaff.newPassword || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, newPassword: e.target.value })}
                  placeholder={`Current: ${editingStaff.password || "••••••••"}`}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs font-mono font-bold text-emerald-800"
                />
                {editingStaff.password && (
                  <span className="text-[11px] font-mono text-emerald-700">
                    Current Password: <strong>{editingStaff.password}</strong>
                  </span>
                )}
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">Department</span>
                  <select
                    value={editingStaff.institute}
                    onChange={(e) => setEditingStaff({ ...editingStaff, institute: e.target.value })}
                    className="rounded-md border border-surface-border px-2.5 py-2 text-xs"
                  >
                    <option value="commerce">Commerce Classes</option>
                    <option value="computer">Computer Classes</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">Status</span>
                  <select
                    value={editingStaff.status || "active"}
                    onChange={(e) => setEditingStaff({ ...editingStaff, status: e.target.value })}
                    className="rounded-md border border-surface-border px-2.5 py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Subject / Specialization</span>
                <input
                  type="text"
                  value={editingStaff.subject || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, subject: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Designation</span>
                <input
                  type="text"
                  value={editingStaff.designation || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, designation: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Phone Number</span>
                <input
                  type="tel"
                  value={editingStaff.phone || ""}
                  onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 rounded-md bg-surface-soft hover:bg-slate-200 text-xs font-medium text-text-heading"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary-red hover:bg-red-600 text-white text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          RESET PASSWORD MODAL
          ========================================================================= */}
      {resetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-surface-border w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 bg-surface-soft border-b border-surface-border flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-text-heading flex items-center gap-2">
                <span>🔑</span>
                <span>Reset Staff Password</span>
              </h3>
              <button
                type="button"
                onClick={() => setResetStaff(null)}
                className="w-7 h-7 rounded-full hover:bg-slate-200 flex items-center justify-center text-text-muted text-xs"
              >
                ✕
              </button>
            </div>

            {resetSuccess ? (
              <div className="p-6 text-center flex flex-col items-center gap-2">
                <span className="text-3xl">✅</span>
                <div className="font-bold text-sm text-emerald-700">Password Updated!</div>
                <div className="text-xs text-text-muted">The new password is now active.</div>
              </div>
            ) : (
              <form onSubmit={handleSaveResetPassword} className="p-5 flex flex-col gap-3">
                <div className="text-xs text-text-muted">
                  Resetting password for <strong className="text-text-heading">{resetStaff.name}</strong> ({resetStaff.staffId || resetStaff.id}).
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-heading">New Password</span>
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateSecurePassword())}
                    className="text-[11px] font-semibold text-primary-red hover:underline"
                  >
                    ↻ Generate
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="rounded border border-surface-border px-3 py-2 text-xs font-mono font-bold text-text-heading"
                />

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-border">
                  <button
                    type="button"
                    onClick={() => setResetStaff(null)}
                    className="px-3.5 py-1.5 rounded bg-surface-soft hover:bg-slate-200 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
