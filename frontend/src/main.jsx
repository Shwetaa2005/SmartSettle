import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import AuthGate from './components/AuthGate.jsx'
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';
import { DialogHost } from './components/dialog.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DialogHost />
    <AuthGate>
      <App />
    </AuthGate>
  </StrictMode>,
)
