import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import RestTimerBar from './components/RestTimerBar';
import ActiveWorkoutBar from './components/ActiveWorkoutBar';
import WorkoutPage from './pages/WorkoutPage';
import HistoryPage from './pages/HistoryPage';
import WorkoutDetailPage from './pages/WorkoutDetailPage';
import SettingsPage from './pages/SettingsPage';
import CalendarPage from './pages/CalendarPage';
import MoneyPage from './pages/MoneyPage';
import WellbeingPage from './pages/WellbeingPage';
import GoalsPage from './pages/GoalsPage';
import SearchPage from './pages/SearchPage';
import ExercisesPage from './pages/ExercisesPage';
import RoutinesPage from './pages/RoutinesPage';
import RoutineEditorPage from './pages/RoutineEditorPage';
import TemplatePage from './pages/TemplatePage';
import RoutineBuilderPage from './pages/RoutineBuilderPage';
import DietPage from './pages/DietPage';
import TargetsPage from './pages/TargetsPage';
import RecipesPage from './pages/RecipesPage';
import RecipeDetailPage from './pages/RecipeDetailPage';
import FoodsPage from './pages/FoodsPage';

// Recharts is the heaviest dependency: load it only when opening Progreso.
const ProgressPage = lazy(() => import('./pages/ProgressPage'));

export default function App() {
  const { pathname } = useLocation();
  // The questionnaire has its own bottom bar.
  const showNav = pathname !== '/rutinas/crear';
  // A new screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="mx-auto min-h-dvh max-w-xl">
      <main className="pb-nav pt-safe px-4">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<WorkoutPage />} />
            <Route path="/rutinas" element={<RoutinesPage />} />
            <Route path="/rutinas/plantilla/:key" element={<TemplatePage />} />
            <Route path="/rutinas/crear" element={<RoutineBuilderPage />} />
            <Route path="/rutinas/:id" element={<RoutineEditorPage />} />
            <Route path="/dieta" element={<DietPage />} />
            <Route path="/dieta/objetivos" element={<TargetsPage />} />
            <Route path="/dieta/recetas" element={<RecipesPage />} />
            <Route path="/dieta/alimentos" element={<FoodsPage />} />
            <Route path="/dieta/recetas/:key" element={<RecipeDetailPage />} />
            <Route path="/historial" element={<HistoryPage />} />
            <Route path="/historial/:id" element={<WorkoutDetailPage />} />
            <Route path="/calendario" element={<CalendarPage />} />
            <Route path="/calendario/gastos" element={<MoneyPage />} />
            <Route path="/calendario/bienestar" element={<WellbeingPage />} />
            <Route path="/metas" element={<GoalsPage />} />
            <Route path="/buscar" element={<SearchPage />} />
            <Route path="/progreso" element={<ProgressPage />} />
            <Route path="/ajustes" element={<SettingsPage />} />
            <Route path="/ajustes/ejercicios" element={<ExercisesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        {showNav && <RestTimerBar />}
        {showNav && <ActiveWorkoutBar />}
      </main>
      {showNav && <BottomNav />}
    </div>
  );
}
