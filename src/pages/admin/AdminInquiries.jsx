import React, { useState, useEffect } from "react";
import {
  watchContactInquiries,
  updateContactInquiryStatus,
  deleteContactInquiry,
} from "../../services/localDataService.js";

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedInquiry, setSelectedInquiry] = useState(null);

  useEffect(() => {
    const unsub = watchContactInquiries((all) => {
      setInquiries(all);
    });
    return () => unsub();
  }, []);

  const filtered = inquiries.filter((item) => {
    const matchesSearch =
      (item.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.phone || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.subject || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.message || "").toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ? true : item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalCount = inquiries.length;
  const newCount = inquiries.filter((i) => i.status === "new").length;
  const repliedCount = inquiries.filter((i) => i.status === "replied").length;
  const closedCount = inquiries.filter((i) => i.status === "closed").length;

  const handleStatusChange = async (id, newStatus) => {
    await updateContactInquiryStatus(id, newStatus);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete inquiry from "${name}"?`)) {
      await deleteContactInquiry(id);
      if (selectedInquiry?.id === id) {
        setSelectedInquiry(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-text-heading flex items-center gap-2">
            <span>💬</span> Website Inquiries & Messages
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Real-time messages submitted by visitors on the Contact Us page.
          </p>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-surface-border rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-text-muted">Total Inquiries</p>
          <p className="text-2xl font-bold text-text-heading mt-1">{totalCount}</p>
        </div>
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-emerald-700">New / Unread</p>
          <p className="text-2xl font-bold text-emerald-800 mt-1">{newCount}</p>
        </div>
        <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-blue-700">Replied</p>
          <p className="text-2xl font-bold text-blue-800 mt-1">{repliedCount}</p>
        </div>
        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-semibold text-neutral-600">Closed</p>
          <p className="text-2xl font-bold text-neutral-800 mt-1">{closedCount}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-surface-border rounded-xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, subject, phone..."
            className="w-full text-xs rounded-lg border border-surface-border pl-8 pr-3 py-2 text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/20 focus:border-primary-red"
          />
          <span className="absolute left-2.5 top-2.5 text-text-muted text-xs">🔍</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-text-muted font-medium whitespace-nowrap">Filter:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs rounded-lg border border-surface-border px-3 py-2 text-text-heading focus:outline-none focus:ring-2 focus:ring-primary-red/20 focus:border-primary-red bg-white"
          >
            <option value="all">All Statuses ({totalCount})</option>
            <option value="new">New ({newCount})</option>
            <option value="replied">Replied ({repliedCount})</option>
            <option value="closed">Closed ({closedCount})</option>
          </select>
        </div>
      </div>

      {/* List & Detail Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inquiries Table / Cards */}
        <div className={`space-y-3 ${selectedInquiry ? "lg:col-span-7" : "lg:col-span-12"}`}>
          {filtered.length === 0 ? (
            <div className="bg-white border border-surface-border rounded-xl p-12 text-center text-text-muted">
              <span className="text-4xl block mb-2">📭</span>
              <p className="text-sm font-medium">No inquiries found.</p>
              <p className="text-xs text-text-muted mt-1">
                {search ? "Try clearing search filters." : "New messages from visitors will appear here."}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = selectedInquiry?.id === item.id;
              const isNew = item.status === "new";
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedInquiry(item)}
                  className={`bg-white border rounded-xl p-4.5 transition-all cursor-pointer shadow-xs hover:border-primary-red/40 ${
                    isSelected
                      ? "border-primary-red ring-2 ring-primary-red/10"
                      : isNew
                      ? "border-emerald-300 bg-emerald-50/20"
                      : "border-surface-border"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-text-heading truncate">
                          {item.name || "Anonymous Visitor"}
                        </span>
                        {isNew && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 tracking-wide">
                            New
                          </span>
                        )}
                        {item.status === "replied" && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 tracking-wide">
                            Replied
                          </span>
                        )}
                        {item.status === "closed" && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 tracking-wide">
                            Closed
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-medium text-text-heading/90 mt-1 truncate">
                        📌 {item.subject || "No Subject"}
                      </p>

                      <p className="text-xs text-text-muted mt-1 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>

                      <div className="flex items-center gap-4 mt-2.5 text-[11px] text-text-muted flex-wrap">
                        {item.email && (
                          <span className="flex items-center gap-1">
                            ✉️ <span className="text-text-heading/80">{item.email}</span>
                          </span>
                        )}
                        {item.phone && (
                          <span className="flex items-center gap-1">
                            📞 <span className="text-text-heading/80">{item.phone}</span>
                          </span>
                        )}
                        <span className="text-neutral-400">🕒 {item.dateStr || "Recently"}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.name)}
                        className="text-neutral-400 hover:text-red-600 p-1 rounded-md text-xs transition-colors"
                        title="Delete Inquiry"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Inquiry Detail Drawer / Panel */}
        {selectedInquiry && (
          <div className="lg:col-span-5 bg-white border border-surface-border rounded-xl p-5 shadow-sm sticky top-4 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-surface-border">
              <h3 className="text-sm font-bold text-text-heading flex items-center gap-1.5">
                <span>📋</span> Inquiry Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="text-text-muted hover:text-text-heading text-xs font-bold px-2 py-1 rounded-md"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-text-muted text-[11px] uppercase font-semibold">From</p>
                <p className="text-sm font-bold text-text-heading mt-0.5">{selectedInquiry.name}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-text-muted text-[11px] uppercase font-semibold">Email</p>
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="text-primary-red hover:underline font-medium break-all mt-0.5 block"
                  >
                    {selectedInquiry.email || "N/A"}
                  </a>
                </div>
                <div>
                  <p className="text-text-muted text-[11px] uppercase font-semibold">Phone</p>
                  {selectedInquiry.phone ? (
                    <a
                      href={`tel:${selectedInquiry.phone}`}
                      className="text-emerald-700 hover:underline font-medium mt-0.5 block"
                    >
                      {selectedInquiry.phone}
                    </a>
                  ) : (
                    <p className="text-text-muted mt-0.5">Not provided</p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-text-muted text-[11px] uppercase font-semibold">Subject</p>
                <p className="text-xs font-semibold text-text-heading mt-0.5 bg-neutral-50 p-2 rounded-lg border border-neutral-100">
                  {selectedInquiry.subject || "Course Inquiry"}
                </p>
              </div>

              <div>
                <p className="text-text-muted text-[11px] uppercase font-semibold">Message</p>
                <div className="mt-0.5 bg-neutral-50 p-3 rounded-lg border border-neutral-100 text-xs text-text-body whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {selectedInquiry.message || "No message body provided."}
                </div>
              </div>

              <div>
                <p className="text-text-muted text-[11px] uppercase font-semibold">Received On</p>
                <p className="text-xs text-neutral-600 mt-0.5">{selectedInquiry.dateStr}</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="pt-3 border-t border-surface-border space-y-3">
              <p className="text-[11px] uppercase font-semibold text-text-muted">Change Status</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await handleStatusChange(selectedInquiry.id, "new");
                    setSelectedInquiry({ ...selectedInquiry, status: "new" });
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    selectedInquiry.status === "new"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "border-surface-border text-text-body hover:bg-neutral-50"
                  }`}
                >
                  Mark New
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleStatusChange(selectedInquiry.id, "replied");
                    setSelectedInquiry({ ...selectedInquiry, status: "replied" });
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    selectedInquiry.status === "replied"
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-surface-border text-text-body hover:bg-neutral-50"
                  }`}
                >
                  Mark Replied
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleStatusChange(selectedInquiry.id, "closed");
                    setSelectedInquiry({ ...selectedInquiry, status: "closed" });
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                    selectedInquiry.status === "closed"
                      ? "bg-neutral-700 text-white border-neutral-700"
                      : "border-surface-border text-text-body hover:bg-neutral-50"
                  }`}
                >
                  Mark Closed
                </button>
              </div>

              {/* Direct Reach-Out Buttons */}
              <div className="flex flex-col gap-2 pt-2">
                {selectedInquiry.email && (
                  <a
                    href={`mailto:${selectedInquiry.email}?subject=Re: ${encodeURIComponent(
                      selectedInquiry.subject || "Your Inquiry at Shreeji Institute"
                    )}`}
                    className="w-full text-center py-2 px-3 bg-primary-red text-white text-xs font-semibold rounded-lg hover:bg-primary-darkred transition-colors shadow-xs"
                  >
                    ✉️ Reply via Email
                  </a>
                )}
                {selectedInquiry.phone && (
                  <div className="flex gap-2">
                    <a
                      href={`tel:${selectedInquiry.phone}`}
                      className="flex-1 text-center py-2 px-3 border border-surface-border text-text-heading text-xs font-semibold rounded-lg hover:bg-neutral-50 transition-colors"
                    >
                      📞 Call Phone
                    </a>
                    <a
                      href={`https://wa.me/${selectedInquiry.phone.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center py-2 px-3 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition-colors"
                    >
                      💬 WhatsApp
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
