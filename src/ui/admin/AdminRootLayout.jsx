import { Outlet, useLocation } from "react-router-dom";
import { useContext } from "react";
import Sidebar from "../admin/components/Sidebar";
import { DashboardTopBar } from "../DashboardKit.jsx";
import WarningBanner from "../WarningBanner.jsx";
import { context } from "../../context/context.jsx";
import usePageMeta from "../../hooks/usePageMeta.jsx";

const ROLE_LABEL = "Admin";
const ROOT_PATH = "/admin";
const ROOT_TITLE = "Dashboard";

// Ids in the URL (Mongo ids, numbers) should not show in the breadcrumb
const looksLikeId = (part) => /^[a-f0-9]{12,}$/i.test(part) || /^\d+$/.test(part);

const prettify = (part) =>
  part === "me"
    ? "Profile"
    : part.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

// /admin/add-plan -> [{ label: "Add plan" }], /admin -> [{ label: "Dashboard" }]
const getCrumbs = (pathname) => {
  const parts = pathname.split("/").filter(Boolean);
  const visible = parts.slice(1).filter((part) => !looksLikeId(part));

  if (!visible.length) return [{ label: ROOT_TITLE }];

  return visible.map((part, index) => {
    const isLast = index === visible.length - 1;
    const route = "/" + parts.slice(0, index + 2).join("/");

    return {
      label: prettify(part),
      to: isLast ? undefined : route,
    };
  });
};

function AdminRootLayout() {
  usePageMeta({
    title: "Admin Workspace | Proovix",
    description: "Private Proovix administrator workspace.",
    canonical: "/",
    noIndex: true,
  });

  const { user } = useContext(context);
  const { pathname } = useLocation();
  const profilePath = user?._id ? `/admin/me/${user._id}` : ROOT_PATH;

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-canvas text-ink lg:flex-row">
      {/* Skip link for keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-btn focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--pv-dashboard-button-text)]"
      >
        Skip to content
      </a>

      {/* Responsive Sidebar (also renders the mobile top bar) */}
      <Sidebar />

      {/* Main Content Area */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-0 w-full min-w-0 flex-1 flex-col outline-none [scrollbar-color:var(--pv-dashboard-scrollbar)_transparent] [scrollbar-width:thin] lg:max-h-screen lg:overflow-y-auto"
      >
        <DashboardTopBar
          roleLabel={ROLE_LABEL}
          rootPath={ROOT_PATH}
          crumbs={getCrumbs(pathname)}
          profilePath={profilePath}
          user={user}
          searchPlaceholder="Search users, events..."
          className="hidden lg:flex"
        />
        <WarningBanner />
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AdminRootLayout;
