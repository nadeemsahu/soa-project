import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Avatar } from '@astryxdesign/core/Avatar';
import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs';
import { Button } from '@astryxdesign/core/Button';
import { CommandPalette, CommandPaletteInput } from '@astryxdesign/core/CommandPalette';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { TopNav } from '@astryxdesign/core/TopNav';
import { createStaticSource, type SearchableItem } from '@astryxdesign/core/Typeahead';
import { VStack } from '@astryxdesign/core/VStack';
import {
  Activity,
  Calendar,
  Command,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusTag } from './StatusTag';

export type NavSectionKey = 'dashboard' | 'patients' | 'appointments' | 'billing';

const SECTION_LABELS: Record<NavSectionKey, string> = {
  dashboard: 'Dashboard',
  patients: 'Patients & Doctors',
  appointments: 'Appointments',
  billing: 'Billing & Payments',
};

function formatRoleLabel(role?: string): string {
  if (!role) return '';
  const upper = role.toUpperCase();
  if (upper.includes('DOCTOR')) return 'Doctor';
  if (upper.includes('PATIENT')) return 'Patient';
  if (upper.includes('BILLING')) return 'Billing';
  if (upper.includes('ADMIN')) return 'Admin';
  return role;
}

interface CommandAux {
  group: string;
  description: string;
}

interface AppLayoutProps {
  activeSection: NavSectionKey;
  onSelectSection: (section: NavSectionKey) => void;
  colorMode: 'light' | 'dark';
  onToggleColorMode: () => void;
  children: ReactNode;
}

export function AppLayout({
  activeSection,
  onSelectSection,
  colorMode,
  onToggleColorMode,
  children,
}: AppLayoutProps) {
  const { user, isPatient, logout } = useAuth();
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const searchSource = useMemo(() => {
    const items: SearchableItem<CommandAux>[] = [
      {
        id: 'nav-dashboard',
        label: 'Dashboard',
        auxiliaryData: { group: 'Navigation', description: 'Overview of visits, doctors & balance' },
      },
      {
        id: 'nav-appointments',
        label: 'Appointments',
        auxiliaryData: { group: 'Navigation', description: 'Book, manage, and complete visits' },
      },
      {
        id: 'nav-patients',
        label: isPatient ? 'Doctors & Health Records' : 'Patients & Doctors',
        auxiliaryData: { group: 'Navigation', description: 'Patient profiles, specialists & EHR' },
      },
      {
        id: 'nav-billing',
        label: 'Billing & Payments',
        auxiliaryData: { group: 'Navigation', description: 'Invoices, statements & payments' },
      },
      {
        id: 'pref-theme',
        label: `Switch to ${colorMode === 'light' ? 'Dark' : 'Light'} Mode`,
        auxiliaryData: { group: 'Preferences', description: 'Change appearance' },
      },
      {
        id: 'session-logout',
        label: 'Sign out',
        auxiliaryData: { group: 'Account', description: 'End current session' },
      },
    ];
    return createStaticSource(items);
  }, [colorMode, isPatient]);

  function handleCommandSelect(commandId: string) {
    if (commandId === 'nav-dashboard') onSelectSection('dashboard');
    else if (commandId === 'nav-patients') onSelectSection('patients');
    else if (commandId === 'nav-appointments') onSelectSection('appointments');
    else if (commandId === 'nav-billing') onSelectSection('billing');
    else if (commandId === 'pref-theme') onToggleColorMode();
    else if (commandId === 'session-logout') logout();
    setIsPaletteOpen(false);
  }

  const sideNav = (
    <SideNav
      collapsible
      header={
        <SideNavHeading
          heading="ApexCare"
          icon={<Icon icon={Activity} size="sm" color="accent" />}
        />
      }
      footer={
        <VStack gap={2} padding={2}>
          <HStack gap={2} align="center">
            <Avatar name={user?.name ?? 'User'} size="sm" />
            <VStack gap={0.5}>
              <Text type="label" size="sm">
                {user?.name ?? 'Signed In'}
              </Text>
              <Text type="supporting" size="2xs" color="secondary">
                {formatRoleLabel(user?.role)}
              </Text>
            </VStack>
          </HStack>
          <Button
            label="Sign out"
            variant="ghost"
            size="sm"
            icon={<Icon icon={LogOut} size="sm" />}
            onClick={logout}
          />
        </VStack>
      }
    >
      <SideNavSection title="Care Portal">
        <SideNavItem
          label="Dashboard"
          icon={<Icon icon={LayoutDashboard} size="sm" />}
          isSelected={activeSection === 'dashboard'}
          onClick={() => onSelectSection('dashboard')}
        />
        <SideNavItem
          label="Appointments"
          icon={<Icon icon={Calendar} size="sm" />}
          isSelected={activeSection === 'appointments'}
          onClick={() => onSelectSection('appointments')}
        />
        <SideNavItem
          label={isPatient ? 'Doctors & Records' : 'Patients & Doctors'}
          icon={<Icon icon={Users} size="sm" />}
          isSelected={activeSection === 'patients'}
          onClick={() => onSelectSection('patients')}
        />
        <SideNavItem
          label="Billing & Payments"
          icon={<Icon icon={Receipt} size="sm" />}
          isSelected={activeSection === 'billing'}
          onClick={() => onSelectSection('billing')}
        />
      </SideNavSection>
    </SideNav>
  );

  const topNav = (
    <TopNav
      heading={
        <HStack gap={3} align="center">
          <Breadcrumbs label="Navigation">
            <BreadcrumbItem onClick={() => onSelectSection('dashboard')}>ApexCare</BreadcrumbItem>
            <BreadcrumbItem isCurrent>{SECTION_LABELS[activeSection]}</BreadcrumbItem>
          </Breadcrumbs>
          {user?.role ? <StatusTag status={formatRoleLabel(user.role)} /> : null}
        </HStack>
      }
      endContent={
        <HStack gap={2} align="center">
          <Button
            label="Search (⌘K)"
            variant="secondary"
            size="sm"
            icon={<Icon icon={Command} size="sm" />}
            onClick={() => setIsPaletteOpen(true)}
          />
          <Button
            label={colorMode === 'light' ? 'Dark' : 'Light'}
            variant="ghost"
            size="sm"
            icon={<Icon icon={colorMode === 'light' ? Moon : Sun} size="sm" />}
            onClick={onToggleColorMode}
          />
        </HStack>
      }
    />
  );

  return (
    <>
      <AppShell sideNav={sideNav} topNav={topNav} contentPadding={5} variant="surface">
        {children}
      </AppShell>

      <CommandPalette
        isOpen={isPaletteOpen}
        onOpenChange={setIsPaletteOpen}
        searchSource={searchSource}
        onValueChange={handleCommandSelect}
        label="Quick Search"
        emptySearchText="No matching pages found."
        input={
          <CommandPaletteInput
            label="Search ApexCare"
            placeholder="Jump to Appointments, Patients, Doctors, Billing..."
          />
        }
        renderItem={(item) => (
          <VStack gap={0.5}>
            <Text type="label" size="sm">
              {item.label}
            </Text>
            {item.auxiliaryData?.description ? (
              <Text type="supporting" size="2xs" color="secondary">
                {item.auxiliaryData.description}
              </Text>
            ) : null}
          </VStack>
        )}
      />
    </>
  );
}
