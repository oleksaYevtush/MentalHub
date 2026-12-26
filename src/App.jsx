import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "./components/layout/Layout";
import SmoothScroll from "./components/common/SmoothScroll";
import HomePage from "./pages/HomePage";

const StressTestPage = lazy(() => import("./pages/StressTestPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const MoodTrackerPage = lazy(() => import("./pages/MoodTrackerPage"));

const Garden = lazy(() => import("./garden/Garden"));

export default function App() {
  const { pathname } = useLocation();
  if (/^\/garden\/?$/i.test(pathname)) {
    return <Suspense fallback={<div role="status">…</div>}><Garden /></Suspense>;
  }
  return (
    <Layout>
      <SmoothScroll />
      <Suspense fallback={<div role="status">…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/test" element={<StressTestPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/tracker" element={<MoodTrackerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
