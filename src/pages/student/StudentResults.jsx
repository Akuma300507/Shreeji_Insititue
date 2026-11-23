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
import {
  getStudentByUid,
  watchResultsForStudent,
  groupResultsByTest,
} from "../../services/localDataService.js";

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
  const [testFilter, setTestFilter] = useState("all");

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  useEffect(() => {
    if (!student?.id) return;
    return watchResultsForStudent(student.id, setResults);
  }, [student]);

  // Every past test, newest first, with every subject's marks bundled under
  // it (see groupResultsByTest) — each test has an overall percentage across all subjects.
  const allTests = groupResultsByTest(results);
  const visibleTests =
    testFilter === "all" ? allTests : allTests.filter((t) => t.testName === testFilter);

  // Compute Average and Best Score strictly from the OVERALL PERCENTAGE of each Unit Test,
  // not by averaging individual subject marks!
  const unitTestPercentages = allTests.map((t) => t.overallPercentage);
  const averagePct = unitTestPercentages.length
    ? Math.round(unitTestPercentages.reduce((a, b) => a + b, 0) / unitTestPercentages.length)
    : 0;
  const bestPct = unitTestPercentages.length ? Math.max(...unitTestPercentages) : 0;
  const bestTest = allTests.find((t) => t.overallPercentage === bestPct);
  const selectedTest = testFilter !== "all" ? allTests.find((t) => t.testName === testFilter) : null;

  const chartData = [...visibleTests]
    .sort((a, b) => new Date(a.testDate) - new Date(b.testDate))
    .map((t) => ({
      date: t.testDate,
      percentage: t.overallPercentage,
      testName: t.testName,
    }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">Test Results</h1>
          <p className="text-text-muted mt-1">
            Track your performance test-by-test — overall percentage and subject-wise breakdown for each unit test.
          </p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-text-heading">View marks for</span>
          <select
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className="rounded-sm border border-surface-border px-3.5 py-2.5 text-sm min-w-[200px] focus:outline-none focus:ring-2 focus:ring-primary-red/30"
          >
            <option value="all">All Unit Tests</option>
            {allTests.map((t) => (
              <option key={t.testName} value={t.testName}>
                {t.testName}
              </option>
            ))}
          </select>
        </label>
      </div>

      {allTests.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {selectedTest ? (
            <div className="bg-white rounded-lg shadow-card p-5 border-l-4 border-primary-red">
              <div className="text-xs text-text-muted mb-1">{selectedTest.testName} Overall</div>
              <div className="font-heading font-bold text-2xl text-primary-red">
                {selectedTest.overallPercentage}%
              </div>
              <div className="text-xs text-text-muted mt-1">
                {selectedTest.obtainedTotal} / {selectedTest.marksTotal} Marks
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-card p-5">
              <div className="text-xs text-text-muted mb-1">Unit Tests Taken</div>
              <div className="font-heading font-bold text-2xl text-text-heading">
                {allTests.length}
              </div>
              <div className="text-xs text-text-muted mt-1">Across all scheduled tests</div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-card p-5">
            <div className="text-xs text-text-muted mb-1">Average Score</div>
            <div className="font-heading font-bold text-2xl text-text-heading">{averagePct}%</div>
            <div className="text-xs text-text-muted mt-1">Avg. across overall unit test %</div>
          </div>

          <div className="bg-white rounded-lg shadow-card p-5">
            <div className="text-xs text-text-muted mb-1">Best Score</div>
            <div className="font-heading font-bold text-2xl text-status-success">{bestPct}%</div>
            <div className="text-xs text-text-muted mt-1">
              {bestTest ? `${bestTest.testName}` : "Highest unit test %"}
            </div>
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
                  formatter={(value, _name, props) => [`${value}%`, props.payload.testName]}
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

      {visibleTests.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          No past test marks yet.
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {visibleTests.map((t) => (
            <div key={t.testName} className="bg-white rounded-lg shadow-card overflow-hidden">
              <div className="flex items-center justify-between flex-wrap gap-2 px-5 py-4 bg-surface-soft">
                <div>
                  <h3 className="font-heading font-semibold text-text-heading">{t.testName}</h3>
                  <p className="text-xs text-text-muted mt-0.5">{t.testDate}</p>
                </div>
                <span
                  className={`text-sm font-bold rounded-pill px-3 py-1 ${
                    t.overallPercentage >= 75
                      ? "bg-status-success/10 text-status-success"
                      : t.overallPercentage >= 50
                      ? "bg-status-gold/10 text-status-gold"
                      : "bg-primary-lightred text-primary-red"
                  }`}
                >
                  Overall: {t.overallPercentage}%
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-t border-surface-border">
                      <th className="px-5 py-3 font-semibold text-text-heading">Subject</th>
                      <th className="px-5 py-3 font-semibold text-text-heading">Marks</th>
                      <th className="px-5 py-3 font-semibold text-text-heading">Percentage</th>
                      <th className="px-5 py-3 font-semibold text-text-heading">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.entries.map((r) => (
                      <tr key={r.id} className="border-t border-surface-border">
                        <td className="px-5 py-3 font-medium text-text-heading">{r.subject}</td>
                        <td className="px-5 py-3 text-text-body">
                          {r.marksObtained} / {r.totalMarks}
                        </td>
                        <td className="px-5 py-3 text-text-body">
                          {Math.round((r.marksObtained / r.totalMarks) * 100)}%
                        </td>
                        <td className={`px-5 py-3 font-semibold ${gradeColor[r.grade] || ""}`}>
                          {r.grade}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
