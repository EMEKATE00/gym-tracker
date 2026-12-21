import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import RestTimerBar from './components/RestTimerBar';
import ActiveWorkoutBar from './components/ActiveWorkoutBar';
import WorkoutPage from './pages/WorkoutPage';

// Only the home screen is in the main bundle; every other screen loads when first opened
// (from the offline cache, so it is instant). Recharts, the heaviest dependency, lives with
// Progreso.
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const WorkoutDetailPage = lazy(() => import('./pages/WorkoutDetailPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const MoneyPage = lazy(() => import('./pages/MoneyPage'));
const WellbeingPage = lazy(() => import('./pages/WellbeingPage'));
const GoalsPage = lazy(() => import('./pages/GoalsPage'));
const DayPage = lazy(() => import('./pages/DayPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const ExercisesPage = lazy(() => import('./pages/ExercisesPage'));
const RoutinesPage = lazy(() => import('./pages/RoutinesPage'));
const RoutineEditorPage = lazy(() => import('./pages/RoutineEditorPage'));
const TemplatePage = lazy(() => import('./pages/TemplatePage'));
const RoutineBuilderPage = lazy(() => import('./pages/RoutineBuilderPage'));
const DietPage = lazy(() => import('./pages/DietPage'));
const TargetsPage = lazy(() => import('./pages/TargetsPage'));
const RecipesPage = lazy(() => import('./pages/RecipesPage'));
const RecipeDetailPage = lazy(() => import('./pages/RecipeDetailPage'));
const FoodsPage = lazy(() => import('./pages/FoodsPage'));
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
            <Route path="/dia" element={<DayPage />} />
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
