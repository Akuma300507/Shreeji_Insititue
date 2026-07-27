import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, watchResultsForStudent } from "../../services/localDataService.js";

const gradeColor = {
  "A+": "text-status-success",
  A: "text-status-success",
  "B+": "text-status-gold",
  B: "text-status-gold",
  C: "text-primary-red",
  D: "text-primary-red",
  F: "text-primary-red",
};

export default function StudentResults() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [results, setResults] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState("all");

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.id) return;
    return watchResultsForStudent(student.id, setResults);
  }, [student]);

  const subjects = Array.from(new Set(results.map((r) => r.subject))).sort();

  // `results` already comes back sorted newest-first — this is the student's
  // full past test history, optionally narrowed down by subject.
  const pastResults =
    subjectFilter === "all" ? results : results.filter((r) => r.subject === subjectFilter);

  const percentages = pastResults.map((r) => Math.round((r.marksObtained / r.totalMarks) * 100));
  const averagePct = percentages.length
    ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length)
    : 0;
  const bestPct = percentages.length ? Math.max(...percentages) : 0;

  const chartData = [...pastResults]
    .sort((a, b) => new Date(a.testDate) - new Date(b.testDate))
    .map((r) => ({
      date: r.testDate,
      percentage: Math.round((r.marksObtained / r.totalMarks) * 100),
      subject: r.subject,
    }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Test Results</h1>
          <p className="text-text-muted mt-1">
            Track your performance across every test — including all your past marks.
          </p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-text-heading">View past marks for</span>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[180px] focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {pastResults.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-card p-5">
            <div className="text-xs text-text-muted mb-1">Tests Taken</div>
            <div className="font-heading font-bold text-2xl text-text-heading">{pastResults.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow-card p-5">
            <div className="text-xs text-text-muted mb-1">Average Score</div>
            <div className="font-heading font-bold text-2xl text-text-heading">{averagePct}%</div>
          </div>
          <div className="bg-white rounded-lg shadow-card p-5">
            <div className="text-xs text-text-muted mb-1">Best Score</div>
            <div className="font-heading font-bold text-2xl text-status-success">{bestPct}%</div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-card p-6">
        <h2 className="font-heading font-semibold text-lg mb-4">Performance Trend</h2>
        {chartData.length === 0 ? (
          <p className="text-text-muted text-sm">No test results yet.</p>
        ) : (
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E2E0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#8B8281" }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: "#8B8281" }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  formatter={(value, _name, props) => [`${value}%`, props.payload.subject]}
                />
                <Line
                  type="monotone"
                  dataKey="percentage"
                  stroke="#B4131C"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#B4131C" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface-soft text-left">
                <th className="px-5 py-3.5 font-semibold text-text-heading">Subject</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Marks</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Percentage</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Grade</th>
                <th className="px-5 py-3.5 font-semibold text-text-heading">Date</th>
              </tr>
            </thead>
            <tbody>
              {pastResults.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                    No past test marks yet.
                  </td>
                </tr>
              ) : (
                pastResults.map((r) => (
                  <tr key={r.id} className="border-t border-surface-border">
                    <td className="px-5 py-3.5 font-medium text-text-heading">{r.subject}</td>
                    <td className="px-5 py-3.5 text-text-body">
                      {r.marksObtained} / {r.totalMarks}
                    </td>
                    <td className="px-5 py-3.5 text-text-body">
                      {Math.round((r.marksObtained / r.totalMarks) * 100)}%
                    </td>
                    <td className={`px-5 py-3.5 font-semibold ${gradeColor[r.grade] || ""}`}>
                      {r.grade}
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">{r.testDate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
