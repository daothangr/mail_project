import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { MailProvider } from "./Context/EmailContext";
import Navbar from "./Components/Navbar/Navbar";
import Sidebar from './Components/Sidebar/Sidebar';
import LoginRegister from './Pages/LoginRegister/LoginRegister';
import PrivateRoute from "./PrivateRoute";
import CreateNewLetter from './Pages/CreateNewLetter/CreateNewLetter';
import MailBox from './Pages/MailBox/MailBox';
import Home from './Pages/Home/Home';
import DetailLetter from './Pages/DetailLetter/DetailLetter';

import './App.css';

function AppContent() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';

  const [showNewEmail, setShowNewEmail] = useState(false);
  const token = localStorage.getItem("auth-token");

  const handleOpen = () => setShowNewEmail(true);
  const handleClose = () => setShowNewEmail(false);

  return (
    <>
      {!isLoginPage && <Navbar />}

      <div className="app-layout">
        {!isLoginPage && <Sidebar onNewEmailClick={handleOpen} />}

        <div className="page-content">
          <Routes>
            <Route path="/login" element={<LoginRegister />} />
            <Route element={<PrivateRoute />}>
              {/* <Route path="/" element={<Home />} /> */}
              <Route path="/" element={<MailBox category="inbox"  />} />
              <Route path="/sent" element={<MailBox category="sent"  />} />
              <Route path="/mail/:category/:uid" element={<DetailLetter />} />
            </Route>
          </Routes>
        </div>
      </div>

      {showNewEmail && <CreateNewLetter onClose={handleClose} />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <MailProvider>
        <AppContent />
      </MailProvider>
    </BrowserRouter>
  );
}

export default App;
