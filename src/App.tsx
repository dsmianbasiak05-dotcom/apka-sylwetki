import { Component, type ReactNode } from 'react';
import { AppStoreProvider, useStore } from './state/AppStore';
import { useHashRoute } from './hooks/useHashRoute';
import { HomeScreen } from './screens/HomeScreen';
import { WorkoutScreen } from './screens/WorkoutScreen';
import { SessionScreen } from './screens/SessionScreen';
import { Toast } from './components/ui';

function Router() {
  const { route, navigate } = useHashRoute();
  const { notice, setNotice } = useStore();
  return (
    <div className="app">
      {route.name === 'home' && <HomeScreen tab={route.tab} navigate={navigate} />}
      {route.name === 'workout' && <WorkoutScreen key={route.sessionId} sessionId={route.sessionId} navigate={navigate} />}
      {route.name === 'session' && <SessionScreen key={route.sessionId} sessionId={route.sessionId} navigate={navigate} />}
      <Toast message={notice} onClose={() => setNotice(null)} />
    </div>
  );
}

/** Zabezpieczenie przed „białym ekranem” – dane w pamięci pozostają nienaruszone. */
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="app">
        <div className="card empty">
          <h2>Coś poszło nie tak</h2>
          <p className="muted">Twoje dane są bezpieczne w pamięci przeglądarki.</p>
          <button className="btn btn--primary" onClick={() => { window.location.hash = '#/'; window.location.reload(); }}>
            Wróć do ekranu głównego
          </button>
        </div>
      </div>
    );
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <AppStoreProvider>
        <Router />
      </AppStoreProvider>
    </ErrorBoundary>
  );
}
