import { useEffect } from "react";
import { HashRouter, Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, CalendarDays, Home, Layers, Search, Settings as SettingsIcon } from "lucide-react";
import { ToastHost } from "./components/ui";
import { useUpdates } from "./lib/updates";
import { initDriveAutoSync } from "./lib/drive";
import HomeScreen from "./screens/Home";
import SearchScreen from "./screens/Search";
import DetailScreen from "./screens/Detail";
import WatchScreen from "./screens/Watch";
import LibraryScreen from "./screens/Library";
import ScheduleScreen from "./screens/Schedule";
import UpdatesScreen from "./screens/Updates";
import SettingsScreen from "./screens/Settings";
import DesignScreen from "./screens/Design";
import AboutScreen from "./screens/About";

const ROOT_PATHS = ["/", "/search", "/library", "/schedule"];

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const updates = useUpdates();
  const isWatch = location.pathname.startsWith("/watch/");
  const isPlain = location.pathname === "/about" || location.pathname === "/design";
  const showNav = !isWatch && !isPlain;
  const isRoot = ROOT_PATHS.includes(location.pathname);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          {!isRoot && (
            <button type="button" className="icon-btn" aria-label="Kembali" onClick={() => navigate(-1)}>
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
          )}
          <Link to="/" className="brand" aria-label="Gydust, ke Beranda">
            <img className="brand-mark" src="./icon.svg" alt="" width={28} height={28} />
            Gydust
          </Link>
          <div className="topbar-spacer" />
          <Link to="/updates" className="icon-btn" aria-label={updates.count > 0 ? `Pembaruan, ${updates.count} baru` : "Pembaruan"}>
            <Bell size={20} aria-hidden="true" />
            {updates.count > 0 && (
              <span className="badge" aria-hidden="true">
                {updates.count > 9 ? "9+" : updates.count}
              </span>
            )}
          </Link>
          <Link to="/settings" className="icon-btn" aria-label="Pengaturan">
            <SettingsIcon size={20} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className={`main${showNav ? "" : " no-nav"}`}>
        <Outlet />
      </main>

      {showNav && (
        <nav className="bottom-nav" aria-label="Navigasi utama">
          <div className="bottom-nav-inner">
            <NavLink to="/" end>
              <Home size={20} aria-hidden="true" />
              Beranda
            </NavLink>
            <NavLink to="/search">
              <Search size={20} aria-hidden="true" />
              Cari
            </NavLink>
            <NavLink to="/library">
              <Layers size={20} aria-hidden="true" />
              Saya
            </NavLink>
            <NavLink to="/schedule">
              <CalendarDays size={20} aria-hidden="true" />
              Jadwal
            </NavLink>
          </div>
        </nav>
      )}
      <ToastHost />
    </div>
  );
}

function NotFound() {
  return (
    <div className="empty-state">
      <h2 className="state-title">Halaman tidak ditemukan</h2>
      <p className="state-body">Alamat ini tidak ada di Gydust.</p>
      <Link to="/" className="btn btn-primary btn-md">
        Ke Beranda
      </Link>
    </div>
  );
}

export default function App() {
  useEffect(() => initDriveAutoSync(), []);
  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<HomeScreen />} />
          <Route path="search" element={<SearchScreen />} />
          <Route path="library" element={<LibraryScreen />} />
          <Route path="schedule" element={<ScheduleScreen />} />
          <Route path="anime/:id" element={<DetailScreen />} />
          <Route path="watch/:id/:ep" element={<WatchScreen />} />
          <Route path="updates" element={<UpdatesScreen />} />
          <Route path="settings" element={<SettingsScreen />} />
          <Route path="design" element={<DesignScreen />} />
          <Route path="about" element={<AboutScreen />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
