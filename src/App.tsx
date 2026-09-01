import React, { useEffect } from 'react';
import { BrowserRouter, useNavigate, useLocation } from 'react-router-dom';
import { AppRouter } from './app/router';
import { platformService, nativeNotificationService } from './services/platform';

/**
 * Top-level component inside BrowserRouter to manage native Capacitor lifecycle,
 * Android hardware back button delegation to React Router, status bar synchronization,
 * and background notification channels.
 */
const PlatformLifecycle: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // 1. Initialize native notification channels and permissions cleanly once
    nativeNotificationService.initialize();

    // 2. Initialize platform integrations (Status Bar, Back Button, Keyboard)
    const cleanup = platformService.initializePlatform(() => {
      const pathname = location.pathname;
      const rootRoutes = ['/dashboard', '/login', '/signup', '/onboarding'];

      if (!rootRoutes.includes(pathname)) {
        if (window.history.length > 1) {
          navigate(-1);
          return true;
        } else {
          navigate('/dashboard');
          return true;
        }
      }

      // At root level routes, return false so Capacitor can cleanly exit or handle appropriately
      return false;
    });

    return () => {
      cleanup();
    };
  }, [navigate, location.pathname]);

  return null;
};

export default function App() {
  return (
    <BrowserRouter>
      <PlatformLifecycle />
      <AppRouter />
    </BrowserRouter>
  );
}

