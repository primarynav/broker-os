import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './hooks/useAppState';
import AppShell from './components/AppShell';
import PortfolioDashboard from './pages/PortfolioDashboard';
import BrokerDetail from './pages/BrokerDetail';
import CoachingWorkspace from './pages/CoachingWorkspace';
import TripPlanner from './pages/TripPlanner';
import LeadershipView from './pages/LeadershipView';
import DailyDirective from './pages/DailyDirective';
import MyBrokers from './pages/MyBrokers';

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Navigate to="/daily-directive" replace />} />
            <Route path="/daily-directive" element={<DailyDirective />} />
            <Route path="/my-brokers" element={<MyBrokers />} />
            <Route path="/dashboard" element={<PortfolioDashboard />} />
            <Route path="/broker/:id" element={<BrokerDetail />} />
            <Route path="/coaching" element={<CoachingWorkspace />} />
            <Route path="/trips" element={<TripPlanner />} />
            <Route path="/leadership" element={<LeadershipView />} />
          </Route>
        </Routes>
      </AppProvider>
    </HashRouter>
  );
}
