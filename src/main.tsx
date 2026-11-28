import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { RouterProvider } from './context/RouterContext';
import './styles/estedad.css';
import './index.css';
import './services/bootstrapRuntime';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <RouterProvider>
      <App />
    </RouterProvider>
  </React.StrictMode>
);
