import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import SmoothScroll from "./components/common/SmoothScroll";
import HomePage from "./pages/HomePage";

const StressTestPage = lazy(() => import("./pages/StressTestPage"));
const MoodTrackerPage = lazy(() => import("./pages/MoodTrackerPage"));

export default function App() {
  return (
    <Layout>
      <SmoothScroll />
      <Suspense fallback={<div role="status">…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/test" element={<StressTestPage />} />
          <Route path="/tracker" element={<MoodTrackerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
