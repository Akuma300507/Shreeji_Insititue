import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  watchAllCredentialAccounts,
  updateUserCredentials,
  generateSecurePassword,
} from "../../services/localDataService.js";

function safeCopy(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
  } catch {
    // ignore clipboard restrictions
  }
}

export default function CredentialsManagementView({ initialSubTab = "all" }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState({ admins: [], staff: [], students: [] });
  const [roleTab, setRoleTab] = useState(initialSubTab); // "all" | "admin" | "staff" | "student"
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all"); // "all" | "commerce" | "computer"
  const [hiddenPassMap, setHiddenPassMap] = useState({});
  const [copiedKey, setCopiedKey] = useState(null);

  // Admin self-edit form state
  const primaryAdmin = useMemo(() => {
    return (
      accounts.admins.find((a) => a.id === user?.id) ||
      accounts.admins[0] ||
      null
    );
  }, [accounts.admins, user?.id]);

  const [adminForm, setAdminForm] = useState({
    name: "",
    adminId: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showAdminNewPass, setShowAdminNewPass] = useState(false);
  const [adminMsg, setAdminMsg] = useState({ type: "", text: "" });

  // Edit modal for any account (Staff / Student / Admin)
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    loginId: "",
    rollNumber: "",
    email: "",
    password: "",
  });
  const [showModalPass, setShowModalPass] = useState(true);
  const [modalError, setModalError] = useState("");
  const [bannerMsg, setBannerMsg] = useState("");

  useEffect(() => {
    const unsub = watchAllCredentialAccounts(setAccounts);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (initialSubTab) setRoleTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (primaryAdmin) {
      setAdminForm({
        name: primaryAdmin.name || "Pragnesh",
        adminId: primaryAdmin.adminId || "P3",
        email: primaryAdmin.email || "admin@shreejiinstitute.edu",
        password: "",
        confirmPassword: "",
      });
    }
  }, [primaryAdmin]);

  const triggerCopy = (text, key) => {
    safeCopy(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const togglePassVisible = (key) => {
    setHiddenPassMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveAdminSelf = async (e) => {
    e.preventDefault();
    setAdminMsg({ type: "", text: "" });

    try {
      const cleanId = adminForm.adminId.trim();
      const cleanEmail = adminForm.email.trim().toLowerCase();
      const cleanPass = adminForm.password.trim();
      const cleanConfirm = adminForm.confirmPassword.trim();

      if (!cleanId && !cleanEmail) {
        throw new Error("Admin ID or Email is required.");
      }
      if (cleanPass || cleanConfirm) {
        if (cleanPass.length < 4) {
          throw new Error("Admin Password must be at least 4 characters.");
        }
        if (cleanPass !== cleanConfirm) {
          throw new Error("Password and Confirm Password do not match.");
        }
      }

      await updateUserCredentials({
        userId: primaryAdmin?.id || user?.id,
        role: "admin",
        name: adminForm.name.trim() || "Institute Administrator",
        loginId: cleanId,
        email: cleanEmail,
        ...(cleanPass ? { password: cleanPass } : {}),
      });

      setAdminMsg({
        type: "success",
        text: "Admin ID & Password updated successfully in MongoDB! New credentials are now live on the Admin Sign In page.",
      });
    } catch (err) {
      setAdminMsg({
        type: "error",
        text: err.message || "Failed to update Admin credentials.",
      });
    }
  };

  const openEditModal = (account, role) => {
    setEditTarget({ ...account, role });
    setEditForm({
      name: account.name || "",
      loginId:
        role === "admin"
          ? account.adminId || ""
          : role === "staff"
          ? account.staffId || account.id || ""
          : account.studentId || "",
      rollNumber: account.rollNumber && account.rollNumber !== "—" ? account.rollNumber : "",
      email: account.email || "",
      password: account.password || "",
    });
    setShowModalPass(true);
    setModalError("");
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    setModalError("");
    if (!editTarget) return;

    try {
      const role = editTarget.role;
      const cleanPass = editForm.password.trim();
      if (!editTarget.userId && !cleanPass) {
        throw new Error("Please set a password to create login credentials.");
      }
      if (cleanPass && cleanPass.length < 4) {
        throw new Error("Password must be at least 4 characters.");
      }

      const updated = await updateUserCredentials({
        userId: editTarget.userId || editTarget.id,
        studentRecordId: editTarget.studentRecordId,
        role,
        name: editForm.name.trim(),
        loginId: editForm.loginId.trim(),
        rollNumber: role === "student" ? editForm.rollNumber.trim() : undefined,
        email: editForm.email.trim(),
        password: cleanPass || undefined,
      });

      const idShown = updated.studentId || updated.staffId || updated.adminId || updated.email;
      setBannerMsg(`Updated login ID & password in MongoDB for ${updated.name} (${idShown}).`);
      setTimeout(() => setBannerMsg(""), 4000);
      setEditTarget(null);
    } catch (err) {
      setModalError(err.message || "Could not update credentials.");
    }
  };

  const filteredAdmins = useMemo(() => {
    return accounts.admins.filter((a) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${a.name} ${a.adminId || ""} ${a.email || ""}`.toLowerCase().includes(q);
    });
  }, [accounts.admins, search]);

  const filteredStaff = useMemo(() => {
    return accounts.staff.filter((s) => {
      if (deptFilter !== "all" && s.institute !== deptFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${s.name} ${s.staffId} ${s.email} ${s.designation || ""} ${s.subject || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [accounts.staff, deptFilter, search]);

  const filteredStudents = useMemo(() => {
    return accounts.students.filter((st) => {
      if (deptFilter !== "all" && st.institute !== deptFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${st.name} ${st.studentId} ${st.rollNumber} ${st.email} ${st.classLabel || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [accounts.students, deptFilter, search]);

  const allUnifiedAccounts = useMemo(() => {
    const adminRows = filteredAdmins.map((a) => ({
      rowKey: `all_adm_${a.id || a.adminId}`,
      role: "admin",
      roleLabel: "Admin",
      roleIcon: "🛡️",
      loginId: a.adminId || "P3",
      rollNumber: "",
      name: a.name || "Administrator",
      subtitle: "Super Admin",
      email: a.email || "",
      institute: "all",
      password: a.password || "",
      hasLoginAccount: true,
      raw: a,
    }));

    const staffRows = filteredStaff.map((s) => ({
      rowKey: `all_stf_${s.id || s.staffId}`,
      role: "staff",
      roleLabel: "Staff",
      roleIcon: "👩‍🏫",
      loginId: s.staffId || s.id,
      rollNumber: "",
      name: s.name || "Staff",
      subtitle: s.designation || "Faculty",
      email: s.email || "",
      institute: s.institute || "commerce",
      password: s.password || "",
      hasLoginAccount: true,
      raw: s,
    }));

    const studentRows = filteredStudents.map((st) => ({
      rowKey: `all_stu_${st.studentRecordId || st.userId}`,
      role: "student",
      roleLabel: "Student",
      roleIcon: "🎓",
      loginId: st.studentId || "—",
      rollNumber: st.rollNumber || "",
      name: st.name || "Student",
      subtitle: st.classLabel || "",
      email: st.email || "",
      institute: st.institute || "commerce",
      password: st.password || "",
      hasLoginAccount: st.hasLoginAccount,
      raw: st,
    }));

    return [...adminRows, ...staffRows, ...studentRows];
  }, [filteredAdmins, filteredStaff, filteredStudents]);

  const legacyMissingPassCount = useMemo(() => {
    const allList = [
      ...accounts.admins.map((a) => ({ hasLoginAccount: true, password: a.password })),
      ...accounts.staff.map((s) => ({ hasLoginAccount: true, password: s.password })),
      ...accounts.students,
    ];
    return allList.filter((item) => item.hasLoginAccount !== false && !item.password).length;
  }, [accounts]);

  const totalAccountCount =
    accounts.admins.length + accounts.staff.length + accounts.students.length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🔐</span>
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-text-heading">
              IDs &amp; Passwords Control Center
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-text-muted mt-1">
            Change Login IDs, Email addresses, and Passwords for Administrator, Staff Members, and Students.
          </p>
        </div>

        {/* Role Switcher Pills */}
        <div className="flex items-center gap-1.5 bg-surface-soft p-1 rounded-xl border border-surface-border overflow-x-auto">
          {[
            { id: "all", label: "All Accounts", icon: "👥", count: totalAccountCount },
            { id: "admin", label: "Admin (Self)", icon: "🛡️", count: accounts.admins.length },
            { id: "staff", label: "Staff", icon: "👩‍🏫", count: accounts.staff.length },
            { id: "student", label: "Students", icon: "🎓", count: accounts.students.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setRoleTab(tab.id);
                setSearch("");
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                roleTab === tab.id
                  ? "bg-primary-red text-white shadow-xs"
                  : "text-text-body hover:bg-white hover:text-text-heading"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  roleTab === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {bannerMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2">
          <span>✅ {bannerMsg}</span>
          <button type="button" onClick={() => setBannerMsg("")} className="text-xs font-bold">
            ✕
          </button>
        </div>
      )}

      {legacyMissingPassCount > 0 && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <span className="text-base leading-none mt-0.5">ℹ️</span>
          <div>
            <strong>{legacyMissingPassCount} older account(s)</strong> were created before password viewing was enabled (only one-way bcrypt hashes were stored). Their current password will appear automatically once they next sign in, or click <strong>Set / Reset Password</strong> on any row to assign a visible password immediately.
          </div>
        </div>
      )}

      {/* ================================================================
          1. ADMIN ACCOUNT (SELF) TAB
          ================================================================ */}
      {roleTab === "admin" && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Edit Admin Form */}
          <form
            onSubmit={handleSaveAdminSelf}
            className="lg:col-span-3 bg-white rounded-xl border border-surface-border shadow-xs p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-text-heading flex items-center gap-2">
                  <span>🛡️</span>
                  <span>Change Admin ID &amp; Password</span>
                </h3>
                <p className="text-xs text-text-muted mt-0.5">
                  Update your own administrator Login ID, Email, Display Name, and Sign-In Password.
                </p>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-red-50 text-primary-red border border-red-200">
                Super Admin
              </span>
            </div>

            {adminMsg.text && (
              <div
                className={`p-3 rounded-lg text-xs font-semibold border ${
                  adminMsg.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {adminMsg.type === "success" ? "✅ " : "⚠️ "}
                {adminMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-heading">Admin Display Name *</span>
                <input
                  type="text"
                  required
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                  placeholder="Institute Administrator"
                  className="rounded-md border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-heading">Admin Login ID *</span>
                <input
                  type="text"
                  required
                  value={adminForm.adminId}
                  onChange={(e) => setAdminForm({ ...adminForm, adminId: e.target.value })}
                  placeholder="e.g. P3"
                  className="rounded-md border border-surface-border px-3.5 py-2.5 text-sm font-mono font-bold text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                />
                <span className="text-[11px] text-text-muted">
                  Can be used instead of email on Admin Login.
                </span>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-text-heading">Admin Login Email *</span>
              <input
                type="email"
                required
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                placeholder="admin@shreejiinstitute.edu"
                className="rounded-md border border-surface-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-red/30"
              />
            </label>

            <div className="p-4 rounded-lg bg-surface-soft border border-surface-border flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold text-text-heading flex items-center gap-1.5">
                  <span>🔑</span>
                  <span>Admin Password</span>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAdminNewPass((v) => !v)}
                    className="text-xs font-semibold text-text-muted hover:text-text-heading"
                  >
                    {showAdminNewPass ? "🙈 Hide" : "👁️ Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = generateSecurePassword();
                      setAdminForm((prev) => ({ ...prev, password: next, confirmPassword: next }));
                      setShowAdminNewPass(true);
                    }}
                    className="text-xs font-semibold text-primary-red hover:underline"
                  >
                    ↻ Generate Strong Password
                  </button>
                </div>
              </div>

              <div className="bg-white border border-surface-border rounded-md px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-text-muted font-medium mr-2">Current Password:</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {!hiddenPassMap["admin_form_curr"] ? primaryAdmin?.password || "—" : "••••••••"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => togglePassVisible("admin_form_curr")}
                    className="text-xs text-text-muted hover:text-text-heading"
                    title={!hiddenPassMap["admin_form_curr"] ? "Hide Password" : "Show Password"}
                  >
                    {!hiddenPassMap["admin_form_curr"] ? "🙈" : "👁️"}
                  </button>
                  {primaryAdmin?.password && (
                    <button
                      type="button"
                      onClick={() => triggerCopy(primaryAdmin.password, "adm_form_pass")}
                      className="text-xs font-semibold text-primary-red hover:underline"
                    >
                      {copiedKey === "adm_form_pass" ? "Copied!" : "Copy"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-text-muted">New Password (leave empty to keep current)</span>
                  <input
                    type={showAdminNewPass ? "text" : "password"}
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    placeholder="Enter new password"
                    className="rounded-md border border-surface-border bg-white px-3 py-2 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-text-muted">Confirm Password</span>
                  <input
                    type={showAdminNewPass ? "text" : "password"}
                    value={adminForm.confirmPassword}
                    onChange={(e) => setAdminForm({ ...adminForm, confirmPassword: e.target.value })}
                    placeholder="Re-enter password"
                    className="rounded-md border border-surface-border bg-white px-3 py-2 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary-red/30"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-surface-border">
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/admin/login");
                }}
                className="text-xs font-semibold text-text-muted hover:text-primary-red transition-colors"
              >
                Sign out &amp; test on Admin Login &rarr;
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-primary-red hover:bg-primary-darkred text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Admin ID &amp; Password
              </button>
            </div>
          </form>

          {/* Current Admin Summary Card */}
          <div className="lg:col-span-2 bg-slate-900 text-white rounded-xl p-6 flex flex-col justify-between gap-5 shadow-xs">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-xl">
                  🛡️
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-bold block">
                    Current Active Admin
                  </span>
                  <span className="font-heading font-bold text-base text-white">
                    {primaryAdmin?.name || user?.name || "Institute Administrator"}
                  </span>
                </div>
              </div>

              <div className="bg-slate-800/90 border border-slate-700 rounded-lg p-4 flex flex-col gap-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Admin ID
                    </span>
                    <span className="font-mono font-bold text-sm text-white">
                      {primaryAdmin?.adminId || "P3"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerCopy(primaryAdmin?.adminId || "P3", "adm_id")}
                    className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold"
                  >
                    {copiedKey === "adm_id" ? "Copied!" : "Copy ID"}
                  </button>
                </div>

                <div className="h-px bg-slate-700" />

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Login Email
                    </span>
                    <span className="font-mono text-xs text-slate-200 break-all">
                      {primaryAdmin?.email || user?.email || "admin@shreejiinstitute.edu"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerCopy(primaryAdmin?.email || user?.email || "", "adm_mail")}
                    className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold shrink-0"
                  >
                    {copiedKey === "adm_mail" ? "Copied!" : "Copy"}
                  </button>
                </div>

                <div className="h-px bg-slate-700" />

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      Current Password
                    </span>
                    <span className="font-mono font-bold text-xs text-emerald-400">
                      {!hiddenPassMap["admin_self"] ? primaryAdmin?.password || "—" : "••••••••"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePassVisible("admin_self")}
                      className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px]"
                    >
                      {!hiddenPassMap["admin_self"] ? "🙈" : "👁️"}
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerCopy(primaryAdmin?.password || "", "adm_pass")}
                      className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-[11px] font-semibold"
                    >
                      {copiedKey === "adm_pass" ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-300 bg-slate-800/60 p-3 rounded-lg border border-slate-700/70 leading-relaxed">
              💡 You can sign in at <strong className="text-white">/admin/login</strong> using either your{" "}
              <strong className="text-white">Admin ID</strong> or your{" "}
              <strong className="text-white">Login Email</strong> along with your password.
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          2. ALL / STAFF / STUDENTS TOOLBAR
          ================================================================ */}
      {roleTab !== "admin" && (
        <div className="bg-white p-4 rounded-lg border border-surface-border shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-96">
            <span className="absolute left-3 top-2.5 text-text-muted text-sm">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                roleTab === "all"
                  ? "Search admin, staff, or students by name, ID, email..."
                  : roleTab === "staff"
                  ? "Search staff by name, Staff ID, email..."
                  : "Search students by name, Student ID, Roll No, email..."
              }
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-md border border-surface-border focus:outline-none focus:ring-2 focus:ring-primary-red/30"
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
              { id: "all", label: "All" },
              { id: "commerce", label: "💼 Commerce" },
              { id: "computer", label: "💻 Computer" },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeptFilter(d.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  deptFilter === d.id
                    ? "bg-text-heading text-white shadow-xs"
                    : "bg-surface-soft text-text-body hover:bg-slate-200"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================
          2B. ALL ACCOUNTS TABLE (ADMIN + STAFF + STUDENTS)
          ================================================================ */}
      {roleTab === "all" && (
        <div className="bg-white rounded-lg border border-surface-border shadow-xs overflow-hidden">
          {allUnifiedAccounts.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted">
              No accounts match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-soft border-b border-surface-border text-text-muted font-semibold text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Name &amp; Department</th>
                    <th className="py-3 px-4">Login ID</th>
                    <th className="py-3 px-4">Login Email</th>
                    <th className="py-3 px-4">Current Password</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {allUnifiedAccounts.map((acc) => {
                    const visible = !hiddenPassMap[acc.rowKey];
                    return (
                      <tr key={acc.rowKey} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1 ${
                              acc.role === "admin"
                                ? "bg-red-50 text-primary-red border-red-200"
                                : acc.role === "staff"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            <span>{acc.roleIcon}</span>
                            <span>{acc.roleLabel}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="font-semibold text-text-heading">{acc.name}</div>
                          <div className="text-[11px] text-text-muted flex items-center gap-1.5 flex-wrap">
                            <span>
                              {acc.institute === "all"
                                ? "All Institutes"
                                : acc.institute === "computer"
                                ? "💻 Computer"
                                : "💼 Commerce"}
                            </span>
                            {acc.subtitle && <span>· {acc.subtitle}</span>}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-xs bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-800 w-fit">
                            {acc.loginId}
                          </div>
                          {acc.rollNumber && acc.rollNumber !== "—" && acc.rollNumber !== acc.loginId && (
                            <div className="text-[11px] text-text-muted font-mono mt-1">
                              Roll: <strong className="text-text-heading">{acc.rollNumber}</strong>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-medium text-text-heading">
                          {acc.email || (
                            <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-semibold">
                              No Email Set
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {acc.hasLoginAccount ? (
                            acc.password ? (
                              <div className="inline-flex items-center gap-1.5 bg-surface-soft border border-surface-border px-2.5 py-1 rounded">
                                <span className="font-mono font-bold text-xs text-emerald-700">
                                  {visible ? acc.password : "••••••••"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => togglePassVisible(acc.rowKey)}
                                  className="text-xs text-text-muted hover:text-text-heading"
                                  title={visible ? "Hide Password" : "Show Password"}
                                >
                                  {visible ? "🙈" : "👁️"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => triggerCopy(acc.password || "", `${acc.rowKey}_cp`)}
                                  className="text-xs text-text-muted hover:text-primary-red"
                                  title="Copy Password"
                                >
                                  {copiedKey === `${acc.rowKey}_cp` ? "✓" : "📋"}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditModal(acc.raw, acc.role)}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                              >
                                Legacy (Set / Reset Password)
                              </button>
                            )
                          ) : (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              No Portal Login
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc.raw, acc.role)}
                            className="px-3 py-1.5 rounded-md bg-primary-lightred/70 hover:bg-primary-red text-primary-red hover:text-white border border-primary-red/20 text-xs font-bold transition-colors cursor-pointer"
                          >
                            {acc.hasLoginAccount ? "✏️ Change ID & Password" : "+ Assign ID & Password"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          3. STAFF ACCOUNTS TABLE
          ================================================================ */}
      {roleTab === "staff" && (
        <div className="bg-white rounded-lg border border-surface-border shadow-xs overflow-hidden">
          {filteredStaff.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted">
              No staff accounts match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-soft border-b border-surface-border text-text-muted font-semibold text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Staff ID</th>
                    <th className="py-3 px-4">Login Email</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Current Password</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filteredStaff.map((s) => {
                    const rowKey = `staff_${s.id || s.staffId}`;
                    const visible = !hiddenPassMap[rowKey];
                    const isComp = s.institute === "computer";
                    return (
                      <tr key={rowKey} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-text-heading">{s.name}</div>
                          <div className="text-[11px] text-text-muted">{s.designation || "Faculty"}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-mono font-bold text-xs bg-slate-100 border border-slate-200 px-2.5 py-1 rounded text-slate-800">
                            {s.staffId || s.id}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-medium text-text-heading">
                          {s.email}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                              isComp
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            {isComp ? "💻 Computer" : "💼 Commerce"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {s.password ? (
                            <div className="inline-flex items-center gap-1.5 bg-surface-soft border border-surface-border px-2.5 py-1 rounded">
                              <span className="font-mono font-bold text-xs text-emerald-700">
                                {visible ? s.password : "••••••••"}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePassVisible(rowKey)}
                                className="text-xs text-text-muted hover:text-text-heading"
                                title={visible ? "Hide Password" : "Show Password"}
                              >
                                {visible ? "🙈" : "👁️"}
                              </button>
                              <button
                                type="button"
                                onClick={() => triggerCopy(s.password || "", `${rowKey}_cp`)}
                                className="text-xs text-text-muted hover:text-primary-red"
                                title="Copy Password"
                              >
                                {copiedKey === `${rowKey}_cp` ? "✓" : "📋"}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditModal(s, "staff")}
                              className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                            >
                              Legacy (Set / Reset Password)
                            </button>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(s, "staff")}
                            className="px-3 py-1.5 rounded-md bg-primary-lightred/70 hover:bg-primary-red text-primary-red hover:text-white border border-primary-red/20 text-xs font-bold transition-colors cursor-pointer"
                          >
                            ✏️ Change ID &amp; Password
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          4. STUDENT ACCOUNTS TABLE
          ================================================================ */}
      {roleTab === "student" && (
        <div className="bg-white rounded-lg border border-surface-border shadow-xs overflow-hidden">
          {filteredStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-muted">
              No student accounts match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-soft border-b border-surface-border text-text-muted font-semibold text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Student ID &amp; Roll No.</th>
                    <th className="py-3 px-4">Login Email</th>
                    <th className="py-3 px-4">Current Password</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filteredStudents.map((st) => {
                    const rowKey = `stu_${st.studentRecordId || st.userId}`;
                    const visible = !hiddenPassMap[rowKey];
                    const isComp = st.institute === "computer";
                    return (
                      <tr key={rowKey} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="font-semibold text-text-heading">{st.name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                isComp
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              {isComp ? "💻 Computer" : "💼 Commerce"}
                            </span>
                            {st.classLabel && (
                              <span className="text-[11px] text-text-muted truncate max-w-[180px]">
                                {st.classLabel}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-xs text-primary-red bg-primary-lightred/50 border border-primary-red/20 px-2 py-0.5 rounded w-fit">
                            {st.studentId || "—"}
                          </div>
                          <div className="text-[11px] text-text-muted font-mono mt-1">
                            Roll: <strong className="text-text-heading">{st.rollNumber || "—"}</strong>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {st.email ? (
                            <span className="font-medium text-text-heading">{st.email}</span>
                          ) : (
                            <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-semibold">
                              No Email Set
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {st.hasLoginAccount ? (
                            st.password ? (
                              <div className="inline-flex items-center gap-1.5 bg-surface-soft border border-surface-border px-2.5 py-1 rounded">
                                <span className="font-mono font-bold text-xs text-emerald-700">
                                  {visible ? st.password : "••••••••"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => togglePassVisible(rowKey)}
                                  className="text-xs text-text-muted hover:text-text-heading"
                                  title={visible ? "Hide Password" : "Show Password"}
                                >
                                  {visible ? "🙈" : "👁️"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => triggerCopy(st.password || "", `${rowKey}_cp`)}
                                  className="text-xs text-text-muted hover:text-primary-red"
                                  title="Copy Password"
                                >
                                  {copiedKey === `${rowKey}_cp` ? "✓" : "📋"}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditModal(st, "student")}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                              >
                                Legacy (Set / Reset Password)
                              </button>
                            )
                          ) : (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              No Portal Login
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(st, "student")}
                            className="px-3 py-1.5 rounded-md bg-primary-lightred/70 hover:bg-primary-red text-primary-red hover:text-white border border-primary-red/20 text-xs font-bold transition-colors cursor-pointer"
                          >
                            {st.hasLoginAccount ? "✏️ Change ID & Password" : "+ Assign ID & Password"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          5. UNIFIED EDIT ID & PASSWORD MODAL (STAFF / STUDENT / ADMIN)
          ================================================================ */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEditTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl shadow-2xl border border-surface-border w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 bg-surface-soft border-b border-surface-border flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base text-text-heading flex items-center gap-2">
                  <span>🔐</span>
                  <span>
                    Change {editTarget.role === "staff" ? "Staff" : editTarget.role === "admin" ? "Admin" : "Student"} ID &amp; Password
                  </span>
                </h3>
                <p className="text-xs text-text-muted mt-0.5">{editTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200 flex items-center justify-center text-text-muted"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-6 flex flex-col gap-4">
              {modalError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {modalError}
                </div>
              )}

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Account Name</span>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="rounded-md border border-surface-border px-3 py-2 text-xs sm:text-sm"
                />
              </label>

              <div className={editTarget.role === "student" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-text-heading">
                    {editTarget.role === "staff"
                      ? "Staff ID *"
                      : editTarget.role === "admin"
                      ? "Admin ID *"
                      : "Student ID *"}
                  </span>
                  <input
                    type="text"
                    required
                    value={editForm.loginId}
                    onChange={(e) => setEditForm({ ...editForm, loginId: e.target.value })}
                    placeholder={
                      editTarget.role === "staff"
                        ? "e.g. STF-001"
                        : editTarget.role === "admin"
                        ? "e.g. P3"
                        : "e.g. STU-001"
                    }
                    className="rounded-md border border-surface-border px-3 py-2 text-xs sm:text-sm font-mono font-bold text-primary-red"
                  />
                </label>

                {editTarget.role === "student" && (
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-text-heading">Roll Number</span>
                    <input
                      type="text"
                      value={editForm.rollNumber}
                      onChange={(e) => setEditForm({ ...editForm, rollNumber: e.target.value })}
                      placeholder="e.g. WD-2026-07"
                      className="rounded-md border border-surface-border px-3 py-2 text-xs sm:text-sm font-mono font-bold"
                    />
                  </label>
                )}
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-heading">Login Email</span>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="user@shreeji.com"
                  className="rounded-md border border-surface-border px-3 py-2 text-xs sm:text-sm"
                />
                <span className="text-[11px] text-text-muted">
                  User can sign in using either the Login ID above or this Email.
                </span>
              </label>

              <div className="p-3.5 rounded-lg bg-surface-soft border border-surface-border flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-heading">Portal Password</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowModalPass((v) => !v)}
                      className="text-[11px] font-semibold text-text-muted hover:text-text-heading"
                    >
                      {showModalPass ? "🙈 Hide" : "👁️ Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm((p) => ({ ...p, password: generateSecurePassword() }));
                        setShowModalPass(true);
                      }}
                      className="text-[11px] font-semibold text-primary-red hover:underline"
                    >
                      ↻ Generate
                    </button>
                  </div>
                </div>
                <input
                  type={showModalPass ? "text" : "password"}
                  required={!editTarget.hasLoginAccount}
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder={editTarget.hasLoginAccount === false ? "Enter initial password" : "Enter new password"}
                  className="rounded border border-surface-border bg-white px-3 py-2 text-xs sm:text-sm font-mono font-bold text-emerald-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 rounded-md bg-surface-soft hover:bg-slate-200 text-xs font-semibold text-text-heading"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary-red hover:bg-primary-darkred text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save ID &amp; Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
