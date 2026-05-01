import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui/Toast";
import { DashboardPage } from "@/pages/DashboardPage";
import { ScannerPage } from "@/pages/ScannerPage";
import { PQCLabPage } from "@/pages/PQCLabPage";
import { SigningPage } from "@/pages/SigningPage";
import { AuditPage } from "@/pages/AuditPage";
import { BenchmarkPage } from "@/pages/BenchmarkPage";

export default function App() {
  return (
    <ToastProvider>
      <AppShell>
        <Routes>
          <Route path="/"          element={<DashboardPage />} />
          <Route path="/scanner"   element={<ScannerPage />} />
          <Route path="/pqc-lab"   element={<PQCLabPage />} />
          <Route path="/signing"   element={<SigningPage />} />
          <Route path="/audit"     element={<AuditPage />} />
          <Route path="/benchmark" element={<BenchmarkPage />} />
        </Routes>
      </AppShell>
    </ToastProvider>
  );
}
