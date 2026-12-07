import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Home } from '@/pages/Home';
import { Login } from '@/pages/Login';
import { Register } from '@/pages/Register';
import { Dashboard } from '@/pages/Dashboard';
import { SampleRegistration } from '@/pages/SampleRegistration';
import { ImageUpload } from '@/pages/ImageUpload';
import { ScreeningResults } from '@/pages/ScreeningResults';
import { SampleHistory } from '@/pages/SampleHistory';
import { HoneyPassport } from '@/pages/HoneyPassport';
import { Profile } from '@/pages/Profile';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <DashboardLayout>
              <Dashboard />
            </DashboardLayout>
          }
        />
        {[
          { path: 'register', el: <SampleRegistration /> },
          { path: 'analyse', el: <ImageUpload /> },
          { path: 'results', el: <ScreeningResults /> },
          { path: 'history', el: <SampleHistory /> },
          { path: 'passport', el: <HoneyPassport /> },
          { path: 'profile', el: <Profile /> },
        ].map(({ path, el }) => (
          <Route
            key={path}
            path={`/dashboard/${path}`}
            element={<DashboardLayout>{el}</DashboardLayout>}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
