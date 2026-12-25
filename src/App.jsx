import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAccounts } from './accounts/AccountContext.js';
import { AccountProvider } from './accounts/AccountProvider.jsx';
import { AccessGate } from './auth/AccessGate.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import { ApiContext } from './data/ApiContext.js';
import { supabaseApi } from './data/api.js';
import { Shell } from './layout/Shell.jsx';
import { MaintenanceGate } from './maintenance/MaintenanceGate.jsx';
import { MaintenanceProvider } from './maintenance/MaintenanceProvider.jsx';
import { Audience } from './pages/Audience.jsx';
import { CalendarPage } from './calendar/CalendarPage.jsx';
import { ContentPerformance } from './pages/ContentPerformance.jsx';
import { Overview } from './pages/Overview.jsx';
import { PaidAds } from './pages/PaidAds.jsx';
import { ThemeProvider } from './theme/theme.jsx';

// the printed report is loaded only when somebody asks for it (update v10, file 05)
const ReportPage = lazy(() => import('./report/ReportPage.jsx'));

/** An address that doesn't exist opens the Overview, with the same account and period. */
function ToOverview() {
  const { link } = useAccounts();
  return <Navigate to={link('/')} replace />;
}

// Maintenance is read first (signed-out visitors see the maintenance page too, with a quiet
// "Sign in"); then the access check (stakeholders and admins in, everyone else to the tracker);
// then the accounts this person may see (update v10, file 04), around the five sections, each its own route
// (update v5, file 01), and the report, which has no menu around it.
export function AppRoutes() {
  return (
    <MaintenanceProvider>
      <MaintenanceGate>
        <AccessGate>
          <AccountProvider>
            <Routes>
              <Route
                path="report"
                element={
                  <Suspense fallback={null}>
                    <ReportPage />
                  </Suspense>
                }
              />
              <Route element={<Shell />}>
                <Route index element={<Overview />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="content" element={<ContentPerformance />} />
                <Route path="audience" element={<Audience />} />
                <Route path="ads" element={<PaidAds />} />
                <Route path="*" element={<ToOverview />} />
              </Route>
            </Routes>
          </AccountProvider>
        </AccessGate>
      </MaintenanceGate>
    </MaintenanceProvider>
  );
}

/** The providers both the real app and the dev mock use. */
export function AppFrame({ api, children }) {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ApiContext.Provider value={api}>
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </ApiContext.Provider>
    </BrowserRouter>
  );
}

// The router lives under the app's base path (import.meta.env.BASE_URL): "/" online and with
// npm run dev, a sub-folder in the local preview of all three sites. In-app links use router paths; never hard-code it.
export default function App() {
  return (
    <AppFrame api={supabaseApi}>
      <AppRoutes />
    </AppFrame>
  );
}
