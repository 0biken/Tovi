import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import DeviceListPage from "./pages/DeviceListPage";
import SendPage from "./pages/SendPage";
import QrPairingPage from "./pages/QrPairingPage";
import HistoryPage from "./pages/HistoryPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DeviceListPage />} />
          <Route path="send/:deviceId" element={<SendPage />} />
          <Route path="pair" element={<QrPairingPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
