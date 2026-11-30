import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import HomePage from '@/routes/HomePage/HomePage';
import { publicEnv } from '@/shared/config/env';
import AppLayout from '../layout/AppLayout';

const NotFoundPage = lazy(() => import('@/routes/NotFoundPage/NotFoundPage'));

function AppRouter() {
  return (
    <BrowserRouter basename={publicEnv.BASE_URL}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
