import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './modules/auth/AuthContext';
import { LoginPage } from './modules/auth/pages/LoginPage';
import { CaoDetailPage } from './modules/cao/pages/CaoDetailPage';
import { CaoFormPage } from './modules/cao/pages/CaoFormPage';
import { CaoListPage } from './modules/cao/pages/CaoListPage';
import { DashboardPage } from './modules/dashboard/pages/DashboardPage';
import { ExercicioFormPage } from './modules/exercicio/pages/ExercicioFormPage';
import { ExercicioListPage } from './modules/exercicio/pages/ExercicioListPage';
import { TreinamentoDetailPage } from './modules/treinamento/pages/TreinamentoDetailPage';
import { TreinamentoFormPage } from './modules/treinamento/pages/TreinamentoFormPage';
import { TreinamentoListPage } from './modules/treinamento/pages/TreinamentoListPage';
import { TutorFormPage } from './modules/tutor/pages/TutorFormPage';
import { TutorListPage } from './modules/tutor/pages/TutorListPage';
import { Layout } from './shared/components/Layout';
import { PrivateRoute } from './shared/components/PrivateRoute';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="caes" element={<CaoListPage />} />
          <Route path="caes/novo" element={<CaoFormPage />} />
          <Route path="caes/:id" element={<CaoDetailPage />} />
          <Route path="caes/:id/editar" element={<CaoFormPage />} />
          <Route path="tutores" element={<TutorListPage />} />
          <Route path="tutores/novo" element={<TutorFormPage />} />
          <Route path="tutores/:id/editar" element={<TutorFormPage />} />
          <Route path="exercicios" element={<ExercicioListPage />} />
          <Route path="exercicios/novo" element={<ExercicioFormPage />} />
          <Route path="exercicios/:id/editar" element={<ExercicioFormPage />} />
          <Route path="treinamentos" element={<TreinamentoListPage />} />
          <Route path="treinamentos/novo" element={<TreinamentoFormPage />} />
          <Route path="treinamentos/:id" element={<TreinamentoDetailPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
