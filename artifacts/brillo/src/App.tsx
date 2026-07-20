import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { RoleProvider, useRole } from "@/lib/role";
import { LangProvider } from "@/lib/i18n";
import { Shell } from "@/components/layout/Shell";
import { Header } from "@/components/layout/Header";
import { BottomNav } from "@/components/layout/BottomNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { useIsDesktop } from "@/hooks/useMediaQuery";

import ParentFeed from "@/pages/parent/feed";
import ParentActivity from "@/pages/parent/activity";
import ParentMessages from "@/pages/parent/messages";
import ParentBilling from "@/pages/parent/billing";
import ParentDocuments from "@/pages/parent/documents";
import ParentProfile from "@/pages/parent/profile";
import ParentSettings from "@/pages/parent/settings";

import TeacherAttendance from "@/pages/teacher/attendance";
import InfantLogs from "@/pages/teacher/infant-logs";
import TeacherActivity from "@/pages/teacher/activity";
import TeacherMessages from "@/pages/teacher/messages";
import TeacherClock from "@/pages/teacher/Clock";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminStudents from "@/pages/admin/students";
import AdminStaff from "@/pages/admin/staff";
import AdminBilling from "@/pages/admin/billing";
import AdminDocuments from "@/pages/admin/documents";
import AdminMessages from "@/pages/admin/messages";

import SuperAdminSettings from "@/pages/superadmin/Settings";

import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

function AppRoutes() {
  const { role } = useRole();

  switch (role) {
    case "parent":
      return (
        <Switch>
          <Route path="/" component={ParentFeed} />
          <Route path="/activity" component={ParentActivity} />
          <Route path="/messages" component={ParentMessages} />
          <Route path="/billing" component={ParentBilling} />
          <Route path="/documents" component={ParentDocuments} />
          <Route path="/profile" component={ParentProfile} />
          <Route path="/settings" component={ParentSettings} />
          <Route component={NotFound} />
        </Switch>
      );
    case "teacher":
      return (
        <Switch>
          <Route path="/" component={TeacherAttendance} />
          <Route path="/attendance" component={TeacherAttendance} />
          <Route path="/infant-logs" component={InfantLogs} />
          <Route path="/activity" component={TeacherActivity} />
          <Route path="/messages" component={TeacherMessages} />
          <Route path="/clock" component={TeacherClock} />
          <Route component={NotFound} />
        </Switch>
      );
    case "elevated_teacher":
      return (
        <Switch>
          <Route path="/" component={TeacherAttendance} />
          <Route path="/attendance" component={TeacherAttendance} />
          <Route path="/infant-logs" component={InfantLogs} />
          <Route path="/activity" component={TeacherActivity} />
          <Route path="/messages" component={TeacherMessages} />
          <Route path="/clock" component={TeacherClock} />
          <Route component={NotFound} />
        </Switch>
      );
    case "admin":
      return (
        <Switch>
          <Route path="/" component={AdminDashboard} />
          <Route path="/students" component={AdminStudents} />
          <Route path="/staff" component={AdminStaff} />
          <Route path="/billing" component={AdminBilling} />
          <Route path="/documents" component={AdminDocuments} />
          <Route path="/messages" component={AdminMessages} />
          <Route component={NotFound} />
        </Switch>
      );
    case "super_admin":
      return (
        <Switch>
          <Route path="/" component={AdminDashboard} />
          <Route path="/students" component={AdminStudents} />
          <Route path="/staff" component={AdminStaff} />
          <Route path="/billing" component={AdminBilling} />
          <Route path="/documents" component={AdminDocuments} />
          <Route path="/settings" component={SuperAdminSettings} />
          <Route path="/messages" component={AdminMessages} />
          <Route component={NotFound} />
        </Switch>
      );
    default:
      return null;
  }
}

function AppContent() {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Shell>
        <div className="flex flex-1 min-h-screen">
          <Sidebar />
          <div className="flex-1 flex flex-col min-h-screen">
            <Header />
            <main className="flex-1 flex flex-col overflow-auto">
              <AppRoutes />
            </main>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <Header />
      <main className="flex-1 flex flex-col overflow-hidden">
        <AppRoutes />
      </main>
      <BottomNav />
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <RoleProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppContent />
          </WouterRouter>
          <Toaster />
        </RoleProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}

export default App;
