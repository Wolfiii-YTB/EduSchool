import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Loading } from './components/UI';
import { useAuth } from './context/AuthContext';
import Admin from './pages/Admin';
import Attendance from './pages/Attendance';
import Bulletins from './pages/Bulletins';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import Documents from './pages/Documents';
import Enterprise from './pages/Enterprise';
import Grades from './pages/Grades';
import Homework from './pages/Homework';
import Login from './pages/Login';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Timetable from './pages/Timetable';
import SchoolLife from './pages/SchoolLife';
import Tracking from './pages/Tracking';
import Learning from './pages/Learning';
import Services from './pages/Services';
import Personalization from './pages/Personalization';
import PublicLayout from './components/PublicLayout';
import Landing from './pages/Landing';
import Pricing from './pages/Pricing';
import SpaceChooser from './pages/SpaceChooser';
import MyAccount from './pages/MyAccount';
import Signup from './pages/Signup';

function Protected({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return user ? <>{children}</> : <Navigate to="/accueil" replace />;
}

function Guard({ allow, space, children }: { allow?: string[]; space?: 'school' | 'company'; children: React.ReactNode }) {
  const { user, tenant } = useAuth();
  if (allow && !allow.includes(user?.role || '')) return <Navigate to="/" replace />;
  if (space && tenant?.type !== space) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user, spaces, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center"><Loading /></div>;

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/accueil" element={<Landing />} />
        <Route path="/tarifs" element={<Pricing />} />
      </Route>
      <Route path="/login" element={user ? <Navigate to={spaces.length > 1 ? '/choisir-espace' : '/'} replace /> : <Login />} />
      <Route path="/inscription" element={user ? <Navigate to={spaces.length > 1 ? '/choisir-espace' : '/'} replace /> : <Signup />} />
      <Route path="/choisir-espace" element={user ? <SpaceChooser /> : <Navigate to="/login" replace />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="grades" element={<Guard space="school"><Grades /></Guard>} />
        <Route path="homework" element={<Guard space="school"><Homework /></Guard>} />
        <Route path="timetable" element={<Guard space="school"><Timetable /></Guard>} />
        <Route path="attendance" element={<Guard space="school"><Attendance /></Guard>} />
        <Route path="bulletins" element={<Guard space="school"><Bulletins /></Guard>} />
        <Route path="schoollife" element={<Guard space="school"><SchoolLife /></Guard>} />
        <Route path="tracking" element={<Guard space="school"><Tracking /></Guard>} />
        <Route path="learning" element={<Guard space="school"><Learning /></Guard>} />
        <Route path="services" element={<Guard space="school"><Services /></Guard>} />
        <Route path="personalization" element={<Personalization />} />
        <Route path="messages" element={<Messages />} />
        <Route path="documents" element={<Documents />} />
        <Route path="directory" element={<Directory />} />
        <Route path="enterprise" element={<Guard space="company"><Enterprise /></Guard>} />
        <Route path="admin" element={<Guard allow={['super_admin', 'admin', 'principal', 'vice_principal', 'secretary', 'company_admin', 'it_admin']}><Admin /></Guard>} />
        <Route path="profile" element={<Profile />} />
        <Route path="mon-compte" element={<MyAccount />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
