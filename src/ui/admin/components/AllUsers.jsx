import { useContext, useEffect, useState } from "react";
import {
  Search,
  Pencil,
  Ban,
  Trash2,
  Users,
  Loader2,
  AlertCircle,
  BadgeCheck,
  Phone,
  DollarSign,
  CalendarDays,
  ShieldCheck,
  UserCheck,
  X,
  FilterX,
  ArrowUpDown,
} from "lucide-react";
import { context } from "../../../context/context.jsx";
import Modal from "../../Modal.jsx";
import LoadingState from "../../LoadingState.jsx";
import useAdmin from "../../../hooks/useAdmin.jsx";
import useAuth from "../../../hooks/useAuth.jsx";
import { StatStrip, StatTile } from "../../DashboardKit.jsx";

/* ================================================================== */
/* 1) SETTINGS (rang, options, styles)                                 */
/* ================================================================== */

const PAGE_SIZE = 20; // ek baar mein kitne users dikhane hain
const ROLES = ["admin", "manager", "worker"];
const FILTER_CHIPS = ["all", ...ROLES, "banned"];

const SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "name", label: "Name A–Z" },
];

// Role ke badge ke rang
const ROLE_STYLE = {
  admin: "border-purple-500/25 bg-purple-500/10 text-purple-700",
  manager: "border-blue-500/25 bg-blue-600/10 text-blue-700",
  worker: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
};

// Upar wale 3 stat boxes
const TILES = [
  { id: "all", label: "All users", icon: Users, tone: "blue", hint: "Everyone registered" },
  { id: "verified", label: "Verified", icon: BadgeCheck, tone: "sage", hint: "Email confirmed" },
  { id: "unverified", label: "Not verified", icon: AlertCircle, tone: "amber", hint: "Awaiting verification" },
];

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-[var(--color-white)] px-3.5 text-sm text-slate-800 placeholder:text-slate-500 outline-none transition focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/15";

const badgeClass =
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40";

/* ================================================================== */
/* 2) CHHOTE HELPER FUNCTIONS                                          */
/* ================================================================== */

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

const getInitials = (name) =>
  (name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

// Ye user is filter mein aata hai ya nahi?
const matchesFilter = (user, filter) => {
  if (filter === "all") return true;
  if (filter === "verified") return Boolean(user.isVerified);
  if (filter === "unverified") return !user.isVerified;
  if (filter === "banned") return Boolean(user.isBanned);
  return user.role === filter; // admin / manager / worker
};

// List ko sort karo (newest, oldest ya naam se)
const sortUsers = (users, sort) => {
  const list = [...users];
  const time = (user) => new Date(user.createdAt || 0).getTime();

  if (sort === "name") {
    return list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }
  if (sort === "oldest") {
    return list.sort((a, b) => time(a) - time(b));
  }
  return list.sort((a, b) => time(b) - time(a)); // newest
};

/* ================================================================== */
/* 3) CHHOTE UI PIECES                                                 */
/* ================================================================== */

// Gol avatar (Pro/Basic/Enterprise users ke liye rangeen ring)
function Avatar({ user, size = "h-10 w-10" }) {
  const plan = user?.subscription?.plan?.toLowerCase();
  const isPro = plan === "pro";
  const hasRing = isPro || ["basic", "enterprise"].includes(plan);

  const ringStyle = isPro
    ? "bg-[linear-gradient(135deg,var(--pv-avatar-ring-blue)_0%,var(--pv-avatar-ring-violet)_35%,var(--pv-avatar-ring-pink)_70%,var(--pv-avatar-ring-red)_100%)]"
    : "bg-gradient-to-tr from-blue-500 via-blue-700 to-cyan-400";

  return (
    <div
      className={`${size} relative shrink-0 ${
        hasRing ? `rounded-full ${ringStyle} p-[3px]` : ""
      }`}
    >
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[var(--color-white)] ${
          hasRing ? "" : "ring-1 ring-slate-200"
        }`}
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.name || "User"}
            className="block h-full w-full rounded-full object-cover"
          />
        ) : (
          <span className="text-xs font-semibold text-blue-700">
            {getInitials(user?.name)}
          </span>
        )}
      </div>
    </div>
  );
}

// Role, Verified, Banned aur Plan ke badges
function UserBadges({ user }) {
  return (
    <>
      <span
        className={`${badgeClass} ${
          ROLE_STYLE[user.role] || "border-slate-300 bg-slate-100 text-slate-500"
        }`}
      >
        {user.role || "user"}
      </span>

      {user.isVerified ? (
        <span className={`${badgeClass} border-emerald-500/25 bg-emerald-500/10 text-emerald-700`}>
          <BadgeCheck className="h-3.5 w-3.5" />
          Verified
        </span>
      ) : (
        <span className={`${badgeClass} border-amber-500/25 bg-amber-500/10 text-amber-700`}>
          <AlertCircle className="h-3.5 w-3.5" />
          Not verified
        </span>
      )}

      {user.isBanned && (
        <span className={`${badgeClass} border-rose-500/30 bg-rose-500/10 text-rose-700`}>
          <Ban className="h-3.5 w-3.5" />
          Banned
        </span>
      )}

      {user.subscription?.plan && (
        <span className={`${badgeClass} border-blue-500/25 bg-blue-600/10 text-blue-700`}>
          <ShieldCheck className="h-3.5 w-3.5" />
          {user.subscription.plan}
        </span>
      )}
    </>
  );
}

// Edit / Ban / Delete ka gol icon button
function IconButton({ icon: Icon, label, onClick, disabled, hover }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 ${focusRing} ${hover}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

// On/Off switch (Email verified ke liye)
function Switch({ checked, onChange, labelledBy }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${focusRing} ${
        checked ? "bg-blue-600" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

// List ki ek row (ek user)
function UserRow({ user, isSelf, onEdit, onBan, onDelete }) {
  const details = [
    [Phone, user.phone || "No phone"],
    [DollarSign, `Rs ${user.hourlyRate ?? 0} per hour`],
    [CalendarDays, `Joined ${formatDate(user.createdAt)}`],
  ];

  const banLabel = isSelf
    ? "You cannot ban your own account"
    : user.isBanned
    ? "Unban user"
    : "Ban user";

  return (
    <li
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-slate-50 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_auto] ${
        user.isBanned ? "border-l-2 border-rose-500/50 bg-rose-500/[0.03]" : ""
      }`}
    >
      {/* Avatar + naam + email */}
      <div className="col-start-1 flex min-w-0 items-center gap-3">
        <Avatar user={user} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">
            {user.name || "Unknown user"}
            {isSelf && <span className="ml-2 text-xs font-normal text-slate-500">(you)</span>}
          </p>
          <p className="truncate text-xs text-slate-500">{user.email || "No email"}</p>
        </div>
      </div>

      {/* Edit / Ban / Delete buttons */}
      <div className="col-start-2 row-start-1 flex gap-1 lg:col-start-4">
        <IconButton
          icon={Pencil}
          label="Edit user"
          onClick={() => onEdit(user)}
          hover="hover:bg-blue-700/10 hover:text-blue-700"
        />
        <IconButton
          icon={user.isBanned ? UserCheck : Ban}
          label={banLabel}
          onClick={() => onBan(user)}
          disabled={isSelf}
          hover={
            user.isBanned
              ? "hover:bg-emerald-500/10 hover:text-emerald-700"
              : "hover:bg-amber-500/10 hover:text-amber-700"
          }
        />
        <IconButton
          icon={Trash2}
          label={isSelf ? "You cannot delete your own account" : "Delete user"}
          onClick={() => onDelete(user)}
          disabled={isSelf}
          hover="hover:bg-rose-500/10 hover:text-rose-700"
        />
      </div>

      {/* Badges */}
      <div className="col-span-2 flex flex-wrap items-center gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
        <UserBadges user={user} />
      </div>

      {/* Phone, rate, joined */}
      <div className="col-span-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:flex-col lg:gap-x-0">
        {details.map(([Icon, text]) => (
          <span key={text} className="inline-flex items-center gap-1.5">
            <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{text}</span>
          </span>
        ))}
      </div>
    </li>
  );
}

/* ================================================================== */
/* 4) MAIN PAGE                                                        */
/* ================================================================== */

const AllUsers = () => {
  // --- Data aur functions bahar se lo ---
  const { allUsers = [], setAllUsers, isLoading, user: currentUser } = useContext(context);
  const { updateUserProfileByAdmin, handleBanUser } = useAdmin();
  const { deleteUser } = useAuth();

  // --- State (jo cheezein screen par badalti hain) ---
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [limit, setLimit] = useState(PAGE_SIZE); // abhi kitne users dikh rahe hain

  const [action, setAction] = useState(null); // modal: { type: "edit" | "ban" | "delete", user }
  const [form, setForm] = useState({}); // edit form ka data
  const [busy, setBusy] = useState(false); // request chal rahi hai?
  const [error, setError] = useState("");

  // Search/filter/sort badle to list dobara shuru se dikhao
  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [search, filter, sort]);

  // --- List tayyar karo: filter + search + sort ---
  const text = search.trim().toLowerCase();

  const filteredUsers = sortUsers(
    allUsers.filter(
      (user) =>
        matchesFilter(user, filter) &&
        `${user.name} ${user.email}`.toLowerCase().includes(text)
    ),
    sort
  );
  const visibleUsers = filteredUsers.slice(0, limit);

  const countFor = (key) => allUsers.filter((user) => matchesFilter(user, key)).length;
  const hasFilters = filter !== "all" || Boolean(text);

  const clearFilters = () => {
    setFilter("all");
    setSearch("");
  };

  // --- Modal kholna / band karna ---
  const openEdit = (user) => {
    setError("");
    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      hourlyRate: user.hourlyRate ?? "",
      role: user.role || "worker",
      isVerified: Boolean(user.isVerified),
    });
    setAction({ type: "edit", user });
  };

  const openConfirm = (type, user) => {
    setError("");
    setAction({ type, user });
  };

  const closeModal = () => setAction(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // --- Save / Ban / Delete: teeno ka kaam ek hi function mein ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    const { type, user } = action;

    if (type === "edit" && (!String(form.name).trim() || !String(form.email).trim())) {
      setError("Name and email are required.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      if (type === "edit") {
        const updated = await updateUserProfileByAdmin(
          user._id,
          form.name,
          form.email,
          form.phone,
          form.hourlyRate,
          form.role,
          Boolean(form.isVerified)
        );
        setAllUsers((users) =>
          users.map((u) => (u._id === user._id ? { ...u, ...updated } : u))
        );
      }

      if (type === "ban") {
        await handleBanUser(user._id);
        setAllUsers((users) =>
          users.map((u) => (u._id === user._id ? { ...u, isBanned: !u.isBanned } : u))
        );
      }

      if (type === "delete") {
        await deleteUser(user._id);
        setAllUsers((users) => users.filter((u) => u._id !== user._id));
      }

      closeModal();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  // --- Loading ---
  if (isLoading) {
    return <LoadingState message="Loading users" subtext="Syncing your workspace" />;
  }

  // --- Modal ke texts aur button ka rang ---
  const type = action?.type;
  const banned = action?.user?.isBanned;

  const modalTitle =
    type === "edit" ? "Update user" : type === "ban" ? (banned ? "Unban user" : "Ban user") : "Delete user";

  const modalSubtitle =
    type === "edit"
      ? "Change details and role for this account."
      : type === "ban"
      ? banned
        ? "Restore this account's access."
        : "Block this account from using the platform."
      : "This action cannot be undone.";

  const modalMessage =
    type === "delete"
      ? "Are you sure you want to delete this user? This cannot be undone."
      : banned
      ? "This user will be able to use their account again."
      : "This user will be blocked from using their account. You can unban them at any time.";

  const messageColor =
    type === "ban" && banned
      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-800"
      : type === "ban"
      ? "border-amber-500/25 bg-amber-500/10 text-amber-800"
      : "border-rose-500/25 bg-rose-500/10 text-rose-800";

  const MessageIcon = type === "delete" ? Trash2 : banned ? UserCheck : Ban;

  const confirmColor =
    type === "edit"
      ? "bg-blue-600 shadow-lg shadow-blue-600/20 hover:bg-blue-700"
      : type === "delete"
      ? "bg-rose-600 shadow-lg shadow-rose-600/20 hover:bg-rose-700"
      : banned
      ? "bg-emerald-600 shadow-lg shadow-emerald-600/20 hover:bg-emerald-700"
      : "bg-amber-600 shadow-lg shadow-amber-600/20 hover:bg-amber-700";

  /* ================================================================ */
  /* 5) SCREEN                                                         */
  /* ================================================================ */
  return (
    <div className="min-h-screen w-full min-w-0 overflow-x-clip text-slate-900">
      <div className="relative mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        {/* Header */}
        <header className="mb-8 space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Users
            </h1>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
              {allUsers.length}
            </span>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-slate-500">
            See who is registered, who has verified their email, and manage their accounts.
          </p>
        </header>

        {/* Stat boxes */}
        <StatStrip columns={3} className="mb-6">
          {TILES.map(({ id, label, icon, tone, hint }) => (
            <StatTile
              key={id}
              icon={icon}
              label={label}
              value={countFor(id)}
              hint={hint}
              tone={tone}
              active={filter === id}
              onClick={() => setFilter(id)}
            />
          ))}
        </StatStrip>

        {/* Search + Sort */}
        <div className="mb-5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:max-w-sm sm:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearch("");
                }}
                placeholder="Search by name or email"
                aria-label="Search users"
                className={`${inputClass} pl-10 pr-10`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className={`absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 ${focusRing}`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="relative sm:ml-auto">
              <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort users"
                className={`${inputClass} cursor-pointer pl-10 pr-8 sm:w-48`}
              >
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                aria-pressed={filter === chip}
                onClick={() => setFilter(chip)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium capitalize transition ${focusRing} ${
                  filter === chip
                    ? "border-blue-500/40 bg-blue-600/10 text-blue-700"
                    : "border-slate-200 bg-[var(--color-white)] text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {chip}
                <span className="tabular-nums text-slate-500">{countFor(chip)}</span>
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-500 transition hover:text-slate-900 ${focusRing}`}
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Users ki list */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[var(--color-white)]">
          {visibleUsers.length > 0 ? (
            <>
              <ul className="divide-y divide-slate-200">
                {visibleUsers.map((user) => (
                  <UserRow
                    key={user._id}
                    user={user}
                    isSelf={user._id === currentUser?._id}
                    onEdit={openEdit}
                    onBan={(u) => openConfirm("ban", u)}
                    onDelete={(u) => openConfirm("delete", u)}
                  />
                ))}
              </ul>

              {/* Niche: kitne dikh rahe hain + Show more */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:px-6">
                <p>
                  Showing{" "}
                  <span className="font-medium tabular-nums text-slate-700">{visibleUsers.length}</span>{" "}
                  of{" "}
                  <span className="font-medium tabular-nums text-slate-700">{filteredUsers.length}</span>{" "}
                  {filteredUsers.length === 1 ? "user" : "users"}
                </p>

                {filteredUsers.length > visibleUsers.length && (
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE_SIZE)}
                    className={`h-9 rounded-xl border border-slate-200 bg-slate-50 px-4 font-medium text-slate-700 transition hover:bg-slate-100 ${focusRing}`}
                  >
                    Show more
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center px-6 py-20 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100">
                <Users className="h-5 w-5 text-slate-500" />
              </div>
              <p className="text-sm font-medium text-slate-800">No users found</p>
              <p className="mt-1.5 text-xs text-slate-500">Try a different search or filter.</p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className={`mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-700 transition hover:bg-slate-100 ${focusRing}`}
                >
                  <FilterX className="h-4 w-4" />
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: edit, ban ya delete */}
      <Modal
        isOpen={Boolean(action)}
        onClose={busy ? () => {} : closeModal}
        title={modalTitle}
        subtitle={modalSubtitle}
      >
        {action && (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* User ka chhota card */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[var(--color-white)] p-3.5">
              <Avatar user={action.user} size="h-11 w-11" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{action.user.name}</p>
                <p className="truncate text-xs text-slate-500">{action.user.email}</p>
              </div>
            </div>

            {type === "edit" ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <UserBadges user={action.user} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-500">Name</span>
                    <input name="name" type="text" value={form.name} onChange={handleChange} className={inputClass} />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-500">Email</span>
                    <input name="email" type="email" value={form.email} onChange={handleChange} className={inputClass} />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-500">Phone</span>
                    <input name="phone" type="text" value={form.phone} onChange={handleChange} placeholder="03001234567" className={inputClass} />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-500">Hourly rate</span>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">Rs</span>
                      <input
                        name="hourlyRate"
                        type="number"
                        min={0}
                        value={form.hourlyRate}
                        onChange={handleChange}
                        placeholder="e.g. 30"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-slate-500">Role</span>
                    <select name="role" value={form.role} onChange={handleChange} className={`${inputClass} cursor-pointer capitalize`}>
                      {ROLES.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Email verified switch */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[var(--color-white)] p-3.5">
                  <div className="min-w-0">
                    <p id="verify-label" className="text-sm font-medium text-slate-800">Email verified</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      If this is off, the user will not be able to log in until they verify their email.
                    </p>
                  </div>
                  <Switch
                    checked={Boolean(form.isVerified)}
                    onChange={(value) => setForm({ ...form, isVerified: value })}
                    labelledBy="verify-label"
                  />
                </div>
              </>
            ) : (
              <div className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm leading-relaxed ${messageColor}`}>
                <MessageIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{modalMessage}</p>
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={closeModal}
                disabled={busy}
                className={`h-11 flex-1 rounded-xl border border-slate-300 bg-[var(--color-white)] text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 ${focusRing}`}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={busy}
                className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${confirmColor}`}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {type === "edit" ? "Save changes" : "Yes, confirm"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default AllUsers;