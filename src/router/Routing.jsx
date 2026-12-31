
import { Suspense, useContext } from "react";
import { Navigate, Route, Routes, Outlet } from "react-router-dom";

import { context } from "../context/context.jsx";
import useAuth from "../hooks/useAuth.jsx";
import LoadingState from "../ui/LoadingState.jsx";
import { lazyWithRetry } from "../utils/LazyWithRetry.jsx";

/* -------------------- LAZY IMPORTS -------------------- */

const AuthPage = lazyWithRetry(() => import("../ui/AuthPage.jsx"));

const WorkerDashboard = lazyWithRetry(() =>
  import("../ui/worker/pages/HomePage.jsx")
);

const ManagerDashboard = lazyWithRetry(() =>
  import("../ui/manager/pages/HomePage.jsx")
);

const WorkerRootLayout = lazyWithRetry(() =>
  import("../ui/worker/WorkerRootLayout.jsx")
);

const ManagerRootLayout = lazyWithRetry(() =>
  import("../ui/manager/ManagerRootLayout.jsx")
);

const VerificationPage = lazyWithRetry(() =>
  import("../ui/manager/pages/VerificationPage.jsx")
);

const ReviewedTasks = lazyWithRetry(() =>
  import("../ui/ReviewedTasks.jsx")
);

const ProfilePage = lazyWithRetry(() =>
  import("../ui/ProfilePage.jsx")
);

const AdminRootLayout = lazyWithRetry(() =>
  import("../ui/admin/AdminRootLayout.jsx")
);

const AdminDashboard = lazyWithRetry(() =>
  import("../ui/admin/pages/HomePage.jsx")
);

const AdminUsersPage = lazyWithRetry(() =>
  import("../ui/admin/pages/AllUsersPage.jsx")
);

const LandingPage = lazyWithRetry(() =>
  import("../ui/LandingPage.jsx")
);

const PendingPage = lazyWithRetry(() =>
  import("../ui/pendingManager/Pending.jsx")
);

const AllRequests = lazyWithRetry(() =>
  import("../ui/admin/pages/AllRequests.jsx")
);

const BannedPage = lazyWithRetry(() =>
  import("../ui/banned/Banned.jsx")
);

const AddPlanPage = lazyWithRetry(() =>
  import("../ui/admin/pages/AddPlanPage.jsx")
);

const ManualPaymentsPage = lazyWithRetry(() =>
  import("../ui/admin/pages/ManualPaymentsPage.jsx")
);

const AllPlansPage = lazyWithRetry(() =>
  import("../ui/manager/pages/AllPlansPage.jsx")
);

const ManagerChatPage = lazyWithRetry(() =>
  import("../ui/manager/pages/ChatPage.jsx")
);

const WorkerChatPage = lazyWithRetry(() =>
  import("../ui/worker/pages/ChatPage.jsx")
);

const MaintenanceSettings = lazyWithRetry(() =>
  import("../ui/admin/pages/MaintenanceSettingPage.jsx")
);

const AvalaibleWorkersPage = lazyWithRetry(() =>
  import("../ui/manager/pages/AvalaibleWorkersPage.jsx")
);

const ManagerPendingInvitesPage = lazyWithRetry(() =>
  import("../ui/manager/pages/PendingInvitesPage.jsx")
);

const ManagerReportsPage = lazyWithRetry(() =>
  import("../ui/manager/pages/ReportsPage.jsx")
);

const WorkerPendingInvitesPage = lazyWithRetry(() =>
  import("../ui/worker/pages/MyInvitesPage.jsx")
);

const TicketSupportPage = lazyWithRetry(() =>
  import("../ui/TicketSupport.jsx")
);

const AdminTicketsPage = lazyWithRetry(() =>
  import("../ui/admin/pages/TicketsPage.jsx")
);

const AdminWarningsPage = lazyWithRetry(() =>
  import("../ui/admin/pages/WarningsPage.jsx")
);

const DocsPage = lazyWithRetry(() =>
  import("../ui/docs/Docs.jsx")
);

const CustomerRequestForm = lazyWithRetry(() =>
  import("../ui/public/CustomerRequestForm.jsx")
);

const CustomerRequestsPage = lazyWithRetry(() =>
  import("../ui/manager/pages/CustomerRequests.jsx")
);

const WorkerLeavePage = lazyWithRetry(() =>
  import("../ui/worker/pages/LeavePage.jsx")
);

const ManagerLeaveRequestsPage = lazyWithRetry(() =>
  import("../ui/manager/pages/LeaveRequests.jsx")
);

const NotFoundPage = lazyWithRetry(() =>
  import("../ui/NotFound.jsx")
);

/* -------------------- PAGE SUSPENSE -------------------- */

const Page = ({ children }) => (
  <Suspense fallback={<LoadingState />}>
    {children}
  </Suspense>
);

/* -------------------- HELPERS -------------------- */

const isFreeWorker = (user) =>
  user?.role === "worker" && !user?.managerId;

const homePathFor = (user) => {
  if (!user) return "/auth";
  if (user.isBanned) return "/banned";
  if (user.role === "pending_manager") return "/pending";
  if (isFreeWorker(user)) return "/worker/my-invites";

  return `/${user.role}`;
};

/* -------------------- AUTH PROTECTED ROUTE -------------------- */

const AuthProtectedRoute = ({ children, user, isLoading }) => {
  if (isLoading) {
    return <LoadingState />;
  }

  if (user) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  return children;
};

/* -------------------- ROLE PROTECTED ROUTE -------------------- */

const RoleProtectedRoute = ({
  children,
  role,
  user,
  isLoading,
}) => {
  // Wait until backend authentication check completes
  if (isLoading) {
    return <LoadingState />;
  }

  // No authenticated user
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Wrong role
  if (user.role !== role) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  // Banned user
  if (user.isBanned) {
    return <Navigate to="/banned" replace />;
  }

  // Authorized
  return children;
};

/* -------------------- WORKER TEAM PROTECTION -------------------- */

const RequireWorkerTeam = ({ user }) => {
  if (isFreeWorker(user)) {
    return <Navigate to="/worker/my-invites" replace />;
  }

  return <Outlet />;
};

/* -------------------- PENDING PROTECTION -------------------- */


const PendingProtectedRoute = ({ children, user, isLoading }) => {
  if (isLoading) {
    return <LoadingState />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.role !== "pending_manager") {
    return <Navigate to={homePathFor(user)} replace />;
  }

  if (user.isBanned) {
    return <Navigate to="/banned" replace />;
  }

  return children;
};

/* -------------------- BANNED PROTECTION -------------------- */

const BannedProtectedRoute = ({ children, user, isLoading}) => {
  if (isLoading) {
    return <LoadingState />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!user.isBanned) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  return children;
};

/* -------------------- ADMIN PROTECTION -------------------- */

const AdminProtectedRoute = ({ children, user, isLoading }) => {
  if (isLoading) {
    return <LoadingState />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to={homePathFor(user)} replace />;
  }

  if (user.isBanned) {
    return <Navigate to="/banned" replace />;
  }

  return children;
};

/* -------------------- ROUTING -------------------- */

const Routing = () => {
  const { user, isLoading } = useContext(context);
  const { logout } = useAuth();

  return (
    <Routes>
      {/* LANDING PAGE */}

      <Route
        path="/"
        element={
          <Page>
            <LandingPage />
          </Page>
        }
      />

      <Route
        path="/docs"
        element={
          <Page>
            <DocsPage />
          </Page>
        }
      />

      {/* PUBLIC — customer request form (unique link per manager) */}

      <Route
        path="/request/:managerId"
        element={
          <Page>
            <CustomerRequestForm />
          </Page>
        }
      />

      {/* BANNED */}

      <Route
        path="/banned"
        element={
          <BannedProtectedRoute
            user={user}
            isLoading={isLoading}
          >
            <Page>
              <BannedPage onLogout={logout} />
            </Page>
          </BannedProtectedRoute>
        }
      />

      {/* PENDING MANAGER */}

      <Route
        path="/pending"
        element={
          <PendingProtectedRoute
            user={user}
            isLoading={isLoading}
          >
            <Page>
              <PendingPage />
            </Page>
          </PendingProtectedRoute>
        }
      />

      {/* AUTH */}

      <Route
        path="/auth"
        element={
          <AuthProtectedRoute
            user={user}
            isLoading={isLoading}
          >
            <Page>
              <AuthPage />
            </Page>
          </AuthProtectedRoute>
        }
      />

      {/* ---------------- WORKER ---------------- */}

      <Route
        path="/worker"
        element={
          <RoleProtectedRoute
            user={user}
            role="worker"
            isLoading={isLoading}
          >
            <Page>
              <WorkerRootLayout />
            </Page>
          </RoleProtectedRoute>
        }
      >
        <Route
          path="my-invites"
          element={
            <Page>
              <WorkerPendingInvitesPage />
            </Page>
          }
        />

        <Route
          path="me/:id"
          element={
            <Page>
              <ProfilePage />
            </Page>
          }
        />

        <Route
          path="support"
          element={
            <Page>
              <TicketSupportPage />
            </Page>
          }
        />

        <Route
          path="chat"
          element={
            <Page>
              <WorkerChatPage />
            </Page>
          }
        />

        <Route element={<RequireWorkerTeam user={user} />}>
          <Route
            index
            element={
              <Page>
                <WorkerDashboard />
              </Page>
            }
          />

          <Route
            path="reviewed"
            element={
              <Page>
                <ReviewedTasks />
              </Page>
            }
          />

          <Route
            path="leave"
            element={
              <Page>
                <WorkerLeavePage />
              </Page>
            }
          />
        </Route>
      </Route>

      {/* ---------------- MANAGER ---------------- */}

      <Route
        path="/manager"
        element={
          <RoleProtectedRoute
            user={user}
            role="manager"
            isLoading={isLoading}
          >
            <Page>
              <ManagerRootLayout />
            </Page>
          </RoleProtectedRoute>
        }
      >
        <Route
          index
          element={
            <Page>
              <ManagerDashboard />
            </Page>
          }
        />

        <Route
          path="verification"
          element={
            <Page>
              <VerificationPage />
            </Page>
          }
        />

        <Route
          path="requests"
          element={
            <Page>
              <CustomerRequestsPage />
            </Page>
          }
        />

        <Route
          path="leave"
          element={
            <Page>
              <ManagerLeaveRequestsPage />
            </Page>
          }
        />

        <Route
          path="available-workers"
          element={
            <Page>
              <AvalaibleWorkersPage />
            </Page>
          }
        />

        <Route
          path="plans"
          element={
            <Page>
              <AllPlansPage />
            </Page>
          }
        />

        <Route
          path="chat"
          element={
            <Page>
              <ManagerChatPage />
            </Page>
          }
        />

        <Route
          path="pending-invites"
          element={
            <Page>
              <ManagerPendingInvitesPage />
            </Page>
          }
        />

        <Route
          path="reviewed"
          element={
            <Page>
              <ReviewedTasks />
            </Page>
          }
        />

        <Route
          path="reports"
          element={
            <Page>
              <ManagerReportsPage />
            </Page>
          }
        />

        <Route
          path="support"
          element={
            <Page>
              <TicketSupportPage />
            </Page>
          }
        />

        <Route
          path="me/:id"
          element={
            <Page>
              <ProfilePage />
            </Page>
          }
        />
      </Route>

      {/* ---------------- ADMIN ---------------- */}

      <Route
        path="/admin"
        element={
          <AdminProtectedRoute
            user={user}
            isLoading={isLoading}
          >
            <Page>
              <AdminRootLayout />
            </Page>
          </AdminProtectedRoute>
        }
      >
        <Route
          index
          element={
            <Page>
              <AdminDashboard />
            </Page>
          }
        />

        <Route
          path="users"
          element={
            <Page>
              <AdminUsersPage />
            </Page>
          }
        />

        <Route
          path="maintenance"
          element={
            <Page>
              <MaintenanceSettings />
            </Page>
          }
        />

        <Route
          path="requests"
          element={
            <Page>
              <AllRequests />
            </Page>
          }
        />

        <Route
          path="add-plan"
          element={
            <Page>
              <AddPlanPage />
            </Page>
          }
        />

        <Route
          path="payments"
          element={
            <Page>
              <ManualPaymentsPage />
            </Page>
          }
        />

        <Route
          path="tickets"
          element={
            <Page>
              <AdminTicketsPage />
            </Page>
          }
        />

        <Route
          path="warnings"
          element={
            <Page>
              <AdminWarningsPage />
            </Page>
          }
        />

        <Route
          path="me/:id"
          element={
            <Page>
              <ProfilePage />
            </Page>
          }
        />
      </Route>

      {/* UNKNOWN URL — blank page ke bajaye saaf 404 */}
      <Route
        path="*"
        element={
          <Page>
            <NotFoundPage />
          </Page>
        }
      />
    </Routes>
  );
};

export default Routing;
