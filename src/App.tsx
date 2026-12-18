import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import WorkoutPage from './pages/WorkoutPage';
import HistoryPage from './pages/HistoryPage';
import WorkoutDetailPage from './pages/WorkoutDetailPage';
import SettingsPage from './pages/SettingsPage';
import ExercisesPage from './pages/ExercisesPage';
import RoutinesPage from './pages/RoutinesPage';
import RoutineEditorPage from './pages/RoutineEditorPage';
import TemplatePage from './pages/TemplatePage';
import DietPage from './pages/DietPage';
import TargetsPage from './pages/TargetsPage';
import RecipesPage from './pages/RecipesPage';
import RecipeDetailPage from './pages/RecipeDetailPage';

// Recharts is the heaviest dependency: load it only when opening Progreso.
const ProgressPage = lazy(() => import('./pages/ProgressPage'));

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl">
      <main className="pt-safe pb-nav px-4">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<WorkoutPage />} />
            <Route path="/rutinas" element={<RoutinesPage />} />
            <Route path="/rutinas/plantilla/:key" element={<TemplatePage />} />
            <Route path="/rutinas/:id" element={<RoutineEditorPage />} />
            <Route path="/dieta" element={<DietPage />} />
            <Route path="/dieta/objetivos" element={<TargetsPage />} />
            <Route path="/dieta/recetas" element={<RecipesPage />} />
            <Route path="/dieta/recetas/:key" element={<RecipeDetailPage />} />
            <Route path="/historial" element={<HistoryPage />} />
            <Route path="/historial/:id" element={<WorkoutDetailPage />} />
            <Route path="/progreso" element={<ProgressPage />} />
            <Route path="/ajustes" element={<SettingsPage />} />
            <Route path="/ajustes/ejercicios" element={<ExercisesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
