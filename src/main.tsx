import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { installPrivacyShield } from './lib/privacyShield';
import App from './App';
import './index.css';

// Activate built-in ad & tracking data protection before rendering
installPrivacyShield();

// Register PWA service worker for offline shell and easy home-screen/tab installation
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
