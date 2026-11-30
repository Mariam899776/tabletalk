import { Route, Routes } from 'react-router-dom';
import ChatPage from './pages/ChatPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ChatPage />} />
      <Route path="/owner/login" element={<LoginPage />} />
      <Route path="/owner" element={<DashboardPage />} />
      <Route path="*" element={<ChatPage />} />
    </Routes>
  );
}
