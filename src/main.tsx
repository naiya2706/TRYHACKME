import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { AnswerPage } from './components/AnswerPage';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {window.location.hash.startsWith('#/answer') ? <AnswerPage /> : <App />}
  </StrictMode>
);
