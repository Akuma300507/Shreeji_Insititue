import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid } from "../../services/localDataService.js";
import { courses } from "../../data/courses.js";

export default function StudentCourse() {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  const course = courses.find((c) => c.slug === student?.batch);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-text-heading">My Course</h1>
        <p className="text-text-muted mt-1">Details of the course you're currently enrolled in.</p>
      </div>

      {!student ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          Loading your course...
        </div>
      ) : !course ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          We couldn't find a matching course for your enrolment. Please contact the institute
          office.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow-card p-8 flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <span className="text-primary-red text-sm font-semibold">{course.tagline}</span>
                <h2 className="font-heading font-bold text-2xl text-text-heading mt-1">
                  {course.name}
                </h2>
              </div>
              <span className="bg-primary-lightred text-primary-red text-sm font-semibold rounded-pill px-4 py-1.5">
                ⭐ {course.rating}
              </span>
            </div>
            <p className="text-text-body leading-relaxed">{course.overview}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
              <div className="bg-surface-soft rounded-md p-4">
                <div className="text-xs text-text-muted">Duration</div>
                <div className="font-semibold text-text-heading mt-1">{course.duration}</div>
              </div>
              <div className="bg-surface-soft rounded-md p-4">
                <div className="text-xs text-text-muted">Mode</div>
                <div className="font-semibold text-text-heading mt-1">{course.mode}</div>
              </div>
              <div className="bg-surface-soft rounded-md p-4">
                <div className="text-xs text-text-muted">Batch</div>
                <div className="font-semibold text-text-heading mt-1">
                  {student.section || "—"}
                </div>
              </div>
              <div className="bg-surface-soft rounded-md p-4">
                <div className="text-xs text-text-muted">Roll No.</div>
                <div className="font-semibold text-text-heading mt-1">
                  {student.rollNumber || "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-card p-8">
            <h3 className="font-heading font-semibold text-lg text-text-heading mb-4">
              Curriculum
            </h3>
            <div className="flex flex-col gap-3">
              {course.modules.map((m, i) => (
                <div key={m} className="flex items-center gap-3">
                  <span className="w-7 h-7 flex-shrink-0 rounded-full bg-primary-lightred text-primary-red text-xs font-semibold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="text-text-body">{m}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-card p-8">
            <h3 className="font-heading font-semibold text-lg text-text-heading mb-2">
              Course Fee
            </h3>
            <div className="flex items-baseline gap-3">
              <span className="font-heading font-bold text-2xl text-text-heading">
                {course.fees}
              </span>
              {course.oldFees && (
                <span className="text-text-muted line-through text-sm">{course.oldFees}</span>
              )}
            </div>
            <p className="text-xs text-text-muted mt-2">
              See the <Link to="/student/fees" className="text-primary-red hover:underline">Fees</Link> section for your personal payment status.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
