import { useState } from 'react';
import { Center } from '@astryxdesign/core/Center';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Theme } from '@astryxdesign/core/theme';
import { defaultThemeSlug, themes } from '../astryx-themes';
import { AppLayout, type NavSectionKey } from './components/AppLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { BillingPage } from './pages/BillingPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { PatientsPage } from './pages/PatientsPage';
import { SoaInspectorPage } from './pages/SoaInspectorPage';

function AuthenticatedRouter({
  colorMode,
  onToggleColorMode,
}: {
  colorMode: 'light' | 'dark';
  onToggleColorMode: () => void;
}) {
  const { user, isRestoring } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSectionKey>('dashboard');

  if (isRestoring) {
    return (
      <Center minHeight="100dvh">
        <Spinner size="lg" label="Validating JWT session via API Gateway..." />
      </Center>
    );
  }

  if (!user) {
    return <LoginPage colorMode={colorMode} onToggleColorMode={onToggleColorMode} />;
  }

  return (
    <AppLayout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      colorMode={colorMode}
      onToggleColorMode={onToggleColorMode}
    >
      {activeSection === 'dashboard' ? (
        <DashboardPage onNavigate={setActiveSection} />
      ) : activeSection === 'patients' ? (
        <PatientsPage />
      ) : activeSection === 'appointments' ? (
        <AppointmentsPage />
      ) : activeSection === 'billing' ? (
        <BillingPage />
      ) : (
        <SoaInspectorPage />
      )}
    </AppLayout>
  );
}

export function App() {
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');

  const toggleColorMode = () => {
    setColorMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={colorMode}>
      <AuthProvider>
        <AuthenticatedRouter colorMode={colorMode} onToggleColorMode={toggleColorMode} />
      </AuthProvider>
    </Theme>
  );
}

export default App;
