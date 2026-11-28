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
  FileCode2,
  LayoutDashboard,
  LogOut,
  Moon,
  Receipt,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusTag } from './StatusTag';

export type NavSectionKey = 'dashboard' | 'patients' | 'appointments' | 'billing' | 'soa';

const SECTION_LABELS: Record<NavSectionKey, string> = {
  dashboard: 'Operations Overview',
  patients: 'Patients & EHR',
  appointments: 'Appointments & Orchestration',
  billing: 'Billing & Revenue Cycle',
  soa: 'SOAP & JWT Lab',
};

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
  const { user, logout } = useAuth();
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
        label: 'Operations Overview',
        auxiliaryData: { group: 'Navigation', description: 'Live KPIs & microservice health' },
      },
      {
        id: 'nav-patients',
        label: 'Patients, Doctors & EHR',
        auxiliaryData: { group: 'Navigation', description: 'Directory, medical records & IDOR tester' },
      },
      {
        id: 'nav-appointments',
        label: 'Appointments & Consultation Pipeline',
        auxiliaryData: { group: 'Navigation', description: '409 conflict booking & orchestration' },
      },
      {
        id: 'nav-billing',
        label: 'Billing & Revenue Cycle',
        auxiliaryData: { group: 'Navigation', description: '5% tax invoices & payment ledger' },
      },
      {
        id: 'nav-soa',
        label: 'SOA Protocol & SOAP WSDL Inspector',
        auxiliaryData: { group: 'Navigation', description: 'SOAP /ws XML & JWT claim verifier' },
      },
      {
        id: 'pref-theme',
        label: `Switch to ${colorMode === 'light' ? 'Dark' : 'Light'} Mode`,
        auxiliaryData: { group: 'Session', description: 'Toggle Astryx color mode' },
      },
      {
        id: 'session-logout',
        label: 'Sign out of ApexCare',
        auxiliaryData: { group: 'Session', description: 'Clear JWT session token' },
      },
    ];
    return createStaticSource(items);
  }, [colorMode]);

  function handleCommandSelect(commandId: string) {
    if (commandId === 'nav-dashboard') onSelectSection('dashboard');
    else if (commandId === 'nav-patients') onSelectSection('patients');
    else if (commandId === 'nav-appointments') onSelectSection('appointments');
    else if (commandId === 'nav-billing') onSelectSection('billing');
    else if (commandId === 'nav-soa') onSelectSection('soa');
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
                {user?.userId}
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
      <SideNavSection title="Clinical Operations">
        <SideNavItem
          label="Overview"
          icon={<Icon icon={LayoutDashboard} size="sm" />}
          isSelected={activeSection === 'dashboard'}
          onClick={() => onSelectSection('dashboard')}
        />
        <SideNavItem
          label="Patients & EHR"
          icon={<Icon icon={Users} size="sm" />}
          isSelected={activeSection === 'patients'}
          onClick={() => onSelectSection('patients')}
        />
        <SideNavItem
          label="Appointments"
          icon={<Icon icon={Calendar} size="sm" />}
          isSelected={activeSection === 'appointments'}
          onClick={() => onSelectSection('appointments')}
        />
        <SideNavItem
          label="Billing & Invoices"
          icon={<Icon icon={Receipt} size="sm" />}
          isSelected={activeSection === 'billing'}
          onClick={() => onSelectSection('billing')}
        />
      </SideNavSection>

      <SideNavSection title="SOA Architecture">
        <SideNavItem
          label="SOAP & JWT Lab"
          icon={<Icon icon={FileCode2} size="sm" />}
          isSelected={activeSection === 'soa'}
          onClick={() => onSelectSection('soa')}
        />
      </SideNavSection>
    </SideNav>
  );

  const topNav = (
    <TopNav
      heading={
        <HStack gap={3} align="center">
          <Breadcrumbs label="Workspace navigation">
            <BreadcrumbItem onClick={() => onSelectSection('dashboard')}>ApexCare</BreadcrumbItem>
            <BreadcrumbItem isCurrent>{SECTION_LABELS[activeSection]}</BreadcrumbItem>
          </Breadcrumbs>
          {user?.role ? <StatusTag status={user.role} /> : null}
        </HStack>
      }
      endContent={
        <HStack gap={2} align="center">
          <Button
            label="Quick Jump (⌘K)"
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
          <Button
            label="Swagger UI"
            variant="secondary"
            size="sm"
            href="http://localhost:8080/swagger-ui.html"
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
        label="ApexCare Command Palette"
        emptySearchText="No matching clinical commands found."
        input={
          <CommandPaletteInput
            label="Search clinical commands"
            placeholder="Jump to a workspace or action..."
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
