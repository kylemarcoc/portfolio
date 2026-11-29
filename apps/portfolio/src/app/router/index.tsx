import { BrowserRouter, Route, Routes } from 'react-router-dom';
import HomePage from '@/routes/HomePage/HomePage';
import NotFoundPage from '@/routes/NotFoundPage/NotFoundPage';
import { publicEnv } from '@/shared/config/env';
import AppLayout from '../layout/AppLayout';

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
