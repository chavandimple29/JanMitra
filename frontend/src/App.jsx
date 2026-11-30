import React, { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { ReportPage } from "./pages/ReportPage";
import { TrackPage } from "./pages/TrackPage";
import { HotspotsPage } from "./pages/HotspotsPage";
import { CitizenDashboardPage } from "./pages/CitizenDashboardPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";

export default function App() {
  const [language, setLanguage] = useState("en");

  return (
    <BrowserRouter>
      <Layout language={language} setLanguage={setLanguage}>
        <Routes>
          <Route
            path="/"
            element={<HomePage language={language} setLanguage={setLanguage} />}
          />
          <Route
            path="/report"
            element={<ReportPage language={language} setLanguage={setLanguage} />}
          />
          <Route path="/track" element={<TrackPage language={language} />} />
          <Route path="/track/:complaintNumber" element={<TrackPage language={language} />} />
          <Route path="/hotspots" element={<HotspotsPage />} />
          <Route path="/dashboard" element={<CitizenDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
