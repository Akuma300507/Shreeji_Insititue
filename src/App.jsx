import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Courses from "./pages/Courses.jsx";
import CourseDetail from "./pages/CourseDetail.jsx";
import CommerceClasses from "./pages/CommerceClasses.jsx";
import RegistrationChooser from "./pages/RegistrationChooser.jsx";
import RegistrationComputer from "./pages/RegistrationComputer.jsx";
import RegistrationCommerce from "./pages/RegistrationCommerce.jsx";
import Gallery from "./pages/Gallery.jsx";
import Contact from "./pages/Contact.jsx";
import WhatsAppFloat from "./components/WhatsAppFloat.jsx";

import Login from "./pages/auth/Login.jsx";
import PortalRedirect from "./pages/auth/PortalRedirect.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DashboardLayout from "./components/dashboard/DashboardLayout.jsx";

import StudentDashboardHome from "./pages/student/StudentDashboardHome.jsx";
import StudentTimetable from "./pages/student/StudentTimetable.jsx";
import StudentAnnouncements from "./pages/student/StudentAnnouncements.jsx";
import StudentResults from "./pages/student/StudentResults.jsx";
import StudentAttendance from "./pages/student/StudentAttendance.jsx";
import StudentProfile from "./pages/student/StudentProfile.jsx";
import StudentFiles from "./pages/student/StudentFiles.jsx";

import TeacherDashboardHome from "./pages/teacher/TeacherDashboardHome.jsx";
import TeacherStudents from "./pages/teacher/TeacherStudents.jsx";
import TeacherAttendance from "./pages/teacher/TeacherAttendance.jsx";
import TeacherMarks from "./pages/teacher/TeacherMarks.jsx";
import TeacherTimetable from "./pages/teacher/TeacherTimetable.jsx";
import TeacherAnnouncements from "./pages/teacher/TeacherAnnouncements.jsx";
import TeacherFiles from "./pages/teacher/TeacherFiles.jsx";

export default function App() {
  const location = useLocation();
  const inPortal = location.pathname.startsWith("/student") || location.pathname.startsWith("/teacher");

  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public marketing site */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:slug" element={<CourseDetail />} />
          <Route path="/commerce-classes" element={<CommerceClasses />} />
          <Route path="/register" element={<RegistrationChooser />} />
          <Route path="/register/computer" element={<RegistrationComputer />} />
          <Route path="/register/commerce" element={<RegistrationCommerce />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/contact" element={<Contact />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/portal-redirect" element={<PortalRedirect />} />

          {/* Student portal */}
          <Route
            path="/student"
            element={
              <ProtectedRoute role="student">
                <DashboardLayout role="student" />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentDashboardHome />} />
            <Route path="timetable" element={<StudentTimetable />} />
            <Route path="announcements" element={<StudentAnnouncements />} />
            <Route path="results" element={<StudentResults />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="files" element={<StudentFiles />} />
            <Route path="profile" element={<StudentProfile />} />
          </Route>

          {/* Teacher portal */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute role="teacher">
                <DashboardLayout role="teacher" />
              </ProtectedRoute>
            }
          >
            <Route index element={<TeacherDashboardHome />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="attendance" element={<TeacherAttendance />} />
            <Route path="marks" element={<TeacherMarks />} />
            <Route path="timetable" element={<TeacherTimetable />} />
            <Route path="announcements" element={<TeacherAnnouncements />} />
            <Route path="files" element={<TeacherFiles />} />
          </Route>
        </Routes>
      </AnimatePresence>
      {!inPortal && <WhatsAppFloat />}
    </>
  );
}
