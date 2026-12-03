import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { PrefsProvider } from './prefs';
import { paymentConfig } from './config';

document.documentElement.style.setProperty('--brand', paymentConfig.theme.primaryColor);
document.documentElement.style.setProperty('--accent', paymentConfig.theme.accentColor);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PrefsProvider>
      <App />
    </PrefsProvider>
  </StrictMode>,
);
