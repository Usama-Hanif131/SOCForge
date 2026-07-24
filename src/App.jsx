import { Routes, Route, Link, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import ScenarioLibrary from './pages/ScenarioLibrary.jsx';
import ScenarioBriefing from './pages/ScenarioBriefing.jsx';
import ScenarioWriteup from './pages/ScenarioWriteup.jsx';
import Investigate from './pages/Investigate.jsx';
import Report from './pages/Report.jsx';
import Playground from './pages/Playground.jsx';
import Learn from './pages/Learn.jsx';
import LessonDetail from './pages/LessonDetail.jsx';
import DetectionBuilder from './pages/DetectionBuilder.jsx';
import DetectionBuilderWorkspace from './pages/DetectionBuilderWorkspace.jsx';

function NavBar() {
  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
      isActive ? 'bg-base-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
    }`;

  return (
    <header className="border-b border-base-700 bg-base-900/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-semibold text-slate-100">
          <span className="w-2 h-2 rounded-full bg-signal-resolved shadow-[0_0_8px_#3ecf8e]" />
          <span>CyberSOC<span className="text-accent">Playground</span></span>
        </Link>
        <nav className="flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
          <NavLink to="/learn" className={linkClass}>Learn</NavLink>
          <NavLink to="/scenarios" className={linkClass}>Scenarios</NavLink>
          <NavLink to="/detection-builder" className={linkClass}>Detection Builder</NavLink>
          <NavLink to="/playground" className={linkClass}>Playground</NavLink>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/:trackId/:lessonId" element={<LessonDetail />} />
          <Route path="/scenarios" element={<ScenarioLibrary />} />
          <Route path="/scenarios/:id" element={<ScenarioBriefing />} />
          <Route path="/scenarios/:id/writeup" element={<ScenarioWriteup />} />
          <Route path="/scenarios/:id/investigate" element={<Investigate />} />
          <Route path="/scenarios/:id/report" element={<Report />} />
          <Route path="/detection-builder" element={<DetectionBuilder />} />
          <Route path="/detection-builder/:id" element={<DetectionBuilderWorkspace />} />
          <Route path="/playground" element={<Playground />} />
        </Routes>
      </main>
    </div>
  );
}
