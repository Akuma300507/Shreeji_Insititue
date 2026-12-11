import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { ScrollProgress } from "./components/Reveal.jsx";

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
import NotFound from "./pages/NotFound.jsx";
import WhatsAppFloat from "./components/WhatsAppFloat.jsx";

import Login from "./pages/auth/Login.jsx";
import InstitutePicker from "./pages/auth/InstitutePicker.jsx";
import StaffLogin from "./pages/auth/StaffLogin.jsx";
import AdminLogin from "./pages/auth/AdminLogin.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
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
import StudentFees from "./pages/student/StudentFees.jsx";
import StudentCourse from "./pages/student/StudentCourse.jsx";

import TeacherDashboardHome from "./pages/teacher/TeacherDashboardHome.jsx";
import TeacherRegistrations from "./pages/teacher/TeacherRegistrations.jsx";
import TeacherAdmissions from "./pages/teacher/TeacherAdmissions.jsx";
import TeacherStudents from "./pages/teacher/TeacherStudents.jsx";
import TeacherStudentDetails from "./pages/teacher/TeacherStudentDetails.jsx";
import TeacherAttendance from "./pages/teacher/TeacherAttendance.jsx";
import TeacherMarks from "./pages/teacher/TeacherMarks.jsx";
import TeacherTimetable from "./pages/teacher/TeacherTimetable.jsx";
import TeacherAnnouncements from "./pages/teacher/TeacherAnnouncements.jsx";
import TeacherFiles from "./pages/teacher/TeacherFiles.jsx";
import TeacherFees from "./pages/teacher/TeacherFees.jsx";
import StaffActivityLog from "./pages/teacher/StaffActivityLog.jsx";
import StaffManagementView from "./components/admin/StaffManagementView.jsx";

import { DeviceSessionProvider } from "./context/DeviceSessionContext.jsx";

export default function App() {
  const location = useLocation();
  const inPortal =
    location.pathname.startsWith("/student") ||
    location.pathname.startsWith("/staff") ||
    location.pathname.startsWith("/admin");

  return (
    <MotionConfig reducedMotion="user">
      <DeviceSessionProvider>
        {!inPortal && <ScrollProgress />}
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
          <Route path="/login" element={<InstitutePicker />} />
          <Route path="/login/:institute" element={<Login />} />
          <Route path="/staff/login" element={<StaffLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/portal-redirect" element={<PortalRedirect />} />

          {/* Admin CMS Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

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
            <Route path="fees" element={<StudentFees />} />
            <Route path="course" element={<StudentCourse />} />
            <Route path="profile" element={<StudentProfile />} />
          </Route>

          {/* Staff portal — one common portal for staff at either institute */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute role="staff">
                <DashboardLayout role="staff" />
              </ProtectedRoute>
            }
          >
            <Route index element={<TeacherDashboardHome />} />
            <Route path="registrations" element={<TeacherRegistrations />} />
            <Route path="admissions" element={<TeacherAdmissions />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="student-details" element={<TeacherStudentDetails />} />
            <Route path="attendance" element={<TeacherAttendance />} />
            <Route path="marks" element={<TeacherMarks />} />
            <Route path="timetable" element={<TeacherTimetable />} />
            <Route path="announcements" element={<TeacherAnnouncements />} />
            <Route path="files" element={<TeacherFiles />} />
            <Route path="fees" element={<TeacherFees />} />
            <Route path="activity" element={<StaffActivityLog />} />
            <Route path="members" element={<StaffManagementView />} />
          </Route>

          {/* Catch-all 404 Route */}
          <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
        {!inPortal && <WhatsAppFloat />}
      </DeviceSessionProvider>
    </MotionConfig>
  );
}
