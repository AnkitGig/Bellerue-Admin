import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '../i18n';
import { Toaster } from 'sonner';
import { router } from './router';
import '../styles/index.css';
createRoot(document.getElementById('root')!).render(<><RouterProvider router={router} /><Toaster richColors /></>);
