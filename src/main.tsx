import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';
import './styles/dashboard.css';

const rootEl = document.getElementById('root');
if (rootEl === null) throw new Error('#root no encontrado en index.html');

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
