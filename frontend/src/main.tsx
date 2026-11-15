import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './app/store';
import { ThemeProvider } from './context/ThemeContext';
import { ModuleProvider } from './context/ModuleContext';
import { ToastProvider } from './context/ToastContext';
import { GlobalConfirmProvider } from './context/ConfirmContext';
import './i18n/config';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <ModuleProvider>
          <ToastProvider>
            <GlobalConfirmProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </GlobalConfirmProvider>
          </ToastProvider>
        </ModuleProvider>
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
