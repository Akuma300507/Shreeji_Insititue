import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { getStudentByUid, getStudentCourses } from "../../services/localDataService.js";
import { courses as fallbackCourses } from "../../data/courses.js";
import { useDynamicComputerCourses } from "../../services/siteContentService.js";

export default function StudentCourse() {
  const { user } = useAuth();
  const courses = useDynamicComputerCourses();
  const [student, setStudent] = useState(null);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!user) return;
    getStudentByUid(user.id).then(setStudent);
  }, [user]);

  const enrolledList = getStudentCourses(student);
  const currentEnrolled = enrolledList[selectedIdx] || enrolledList[0];
  const course = currentEnrolled
    ? courses.find((c) => c.slug === currentEnrolled.courseSlug) || {
        name: currentEnrolled.courseName,
        tagline: "Computer Mastery Course",
        overview: "Comprehensive hands-on training tailored to modern industry standards.",
        duration: "3-4 Months",
        rating: "4.8",
        modules: ["Fundamentals & Core Concepts", "Advanced Hands-on Lab", "Project Work & Mentorship"],
        fees: "₹25,000",
      }
    : null;

  const courseModules = Array.isArray(course?.modules) && course.modules.length > 0
    ? course.modules
    : typeof course?.modulesText === "string" && course.modulesText.trim()
    ? course.modulesText.split("\n").map((m) => m.trim()).filter(Boolean)
    : ["Fundamentals & Core Concepts", "Hands-on Practical Training", "Project Work & Certification"];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-heading">
            {enrolledList.length > 1 ? "My Courses" : "My Course"}
          </h1>
          <p className="text-text-muted mt-1">
            Details and batch schedule of the course(s) you are currently enrolled in.
          </p>
        </div>
        {enrolledList.length > 1 && (
          <span className="bg-primary-lightred text-primary-red text-xs font-semibold px-3 py-1.5 rounded-pill">
            Enrolled in {enrolledList.length} Courses
          </span>
        )}
      </div>

      {!student ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          Loading your courses...
        </div>
      ) : enrolledList.length === 0 ? (
        <div className="bg-white rounded-lg shadow-card p-8 text-center text-text-muted">
          We couldn't find a matching course for your enrolment. Please contact the institute office.
        </div>
      ) : (
        <>
          {/* Multi-course selection tabs */}
          {enrolledList.length > 1 && (
            <div className="flex gap-3 flex-wrap">
              {enrolledList.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-pill text-sm font-semibold transition-all ${
                    selectedIdx === idx
                      ? "bg-primary-red text-white shadow-soft"
                      : "bg-white text-text-heading border border-surface-border hover:bg-surface-soft"
                  }`}
                >
                  <span>💻 {item.courseName}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-pill ${
                      selectedIdx === idx ? "bg-white/20 text-white" : "bg-surface-soft text-primary-red"
                    }`}
                  >
                    🕒 {item.timing || "Timing Set"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {course && (
            <>
              <div className="bg-white rounded-lg shadow-card p-8 flex flex-col gap-4 border border-surface-border">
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

                {/* Grid details — Mode completely removed */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
                  <div className="bg-surface-soft rounded-md p-4 border border-surface-border">
                    <div className="text-xs text-text-muted">Batch Timing</div>
                    <div className="font-semibold text-primary-red mt-1">
                      {currentEnrolled.timing || "Scheduled"}
                    </div>
                  </div>
                  <div className="bg-surface-soft rounded-md p-4 border border-surface-border">
                    <div className="text-xs text-text-muted">Duration</div>
                    <div className="font-semibold text-text-heading mt-1">{course.duration}</div>
                  </div>
                  <div className="bg-surface-soft rounded-md p-4 border border-surface-border">
                    <div className="text-xs text-text-muted">Batch Section</div>
                    <div className="font-semibold text-text-heading mt-1">
                      {currentEnrolled.batch || student.section || "—"}
                    </div>
                  </div>
                  <div className="bg-surface-soft rounded-md p-4 border border-surface-border">
                    <div className="text-xs text-text-muted">Roll No.</div>
                    <div className="font-semibold text-text-heading mt-1">
                      {student.rollNumber || currentEnrolled.rollNumber || "—"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-card p-8 border border-surface-border">
                <h3 className="font-heading font-semibold text-lg text-text-heading mb-4">
                  Curriculum &amp; Modules
                </h3>
                <div className="flex flex-col gap-3">
                  {courseModules.map((m, i) => (
                    <div key={`${m}-${i}`} className="flex items-center gap-3">
                      <span className="w-7 h-7 flex-shrink-0 rounded-full bg-primary-lightred text-primary-red text-xs font-semibold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span className="text-text-body font-medium">{m}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-card p-8 border border-surface-border">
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
                  Installments and personal payment history are available in the{" "}
                  <Link to="/student/fees" className="text-primary-red hover:underline font-semibold">
                    Fee Details
                  </Link>{" "}
                  section.
                </p>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
