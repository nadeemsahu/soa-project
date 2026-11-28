import { useCallback, useEffect, useState } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Section } from '@astryxdesign/core/Section';
import { Spinner } from '@astryxdesign/core/Spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { ArrowRight, Calendar, RefreshCw } from 'lucide-react';
import type { NavSectionKey } from '../components/AppLayout';
import { StatusTag } from '../components/StatusTag';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { Appointment, Bill, Doctor } from '../types/api';

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

interface DashboardPageProps {
  onNavigate: (section: NavSectionKey) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user, isPatient } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorBanner(null);

    const [aptRes, billRes, docRes] = await Promise.allSettled([
      isPatient && user?.userId
        ? apiClient.getAppointments({ patientId: user.userId })
        : apiClient.getAppointments(),
      isPatient && user?.userId
        ? apiClient.getPatientBills(user.userId)
        : apiClient.getAllBills(),
      apiClient.getDoctors(),
    ]);

    if (aptRes.status === 'fulfilled') setAppointments(aptRes.value);
    if (billRes.status === 'fulfilled') setBills(billRes.value);
    if (docRes.status === 'fulfilled') setDoctors(docRes.value);

    if (aptRes.status === 'rejected' && billRes.status === 'rejected' && docRes.status === 'rejected') {
      setErrorBanner('Unable to load clinic data right now. Please refresh in a moment.');
    }

    setIsLoading(false);
  }, [isPatient, user?.userId]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const upcomingCount = appointments.filter((a) => a.status === 'Upcoming').length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;
  const pendingTotal = bills
    .filter((b) => b.status === 'Pending')
    .reduce((sum, b) => sum + (b.totalAmount ?? b.amount ?? 0), 0);
  const paidTotal = bills
    .filter((b) => b.status === 'Paid')
    .reduce((sum, b) => sum + (b.totalAmount ?? b.amount ?? 0), 0);
  const totalRevenue = pendingTotal + paidTotal;
  const paidPct = totalRevenue > 0 ? Math.round((paidTotal / totalRevenue) * 100) : 0;

  return (
    <VStack gap={5}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} weight="bold">
            Welcome back, {user?.name}
          </Heading>
          <Text type="supporting" color="secondary">
            Here is your current clinical schedule, care team availability, and billing summary.
          </Text>
        </VStack>
        <HStack gap={2}>
          <Button
            label="Refresh"
            variant="ghost"
            size="sm"
            icon={<Icon icon={RefreshCw} size="sm" />}
            isLoading={isLoading}
            onClick={() => void loadDashboard()}
          />
          <Button
            label="Book appointment"
            variant="primary"
            size="sm"
            icon={<Icon icon={Calendar} size="sm" />}
            onClick={() => onNavigate('appointments')}
          />
        </HStack>
      </HStack>

      {errorBanner ? (
        <Banner
          status="warning"
          title="Connection notice"
          description={errorBanner}
          onDismiss={() => setErrorBanner(null)}
        />
      ) : null}

      <Grid columns={{ minWidth: 220 }} gap={4}>
        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Upcoming Visits
            </Text>
            <Heading level={2} weight="bold">
              {upcomingCount}
            </Heading>
            <Text type="supporting" color="secondary" size="2xs">
              {completedCount} completed visits
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Balance Due
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(pendingTotal)}
            </Heading>
            <Text type="supporting" color="secondary" size="2xs">
              {bills.filter((b) => b.status === 'Pending').length} open statement(s)
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Settled Payments ({paidPct}%)
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(paidTotal)}
            </Heading>
            <ProgressBar
              label="Payments settled"
              value={paidPct}
              max={100}
              variant={paidPct >= 50 ? 'success' : 'warning'}
            />
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Available Specialists
            </Text>
            <Heading level={2} weight="bold">
              {doctors.length}
            </Heading>
            <Text type="supporting" color="secondary" size="2xs">
              Accepting new consultations
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 340 }} gap={4}>
        <Section padding={4}>
          <VStack gap={3}>
            <HStack justify="between" align="center">
              <Heading level={3} weight="semibold">
                Upcoming &amp; Recent Appointments
              </Heading>
              <Button
                label="View all"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowRight} size="sm" />}
                onClick={() => onNavigate('appointments')}
              />
            </HStack>

            {isLoading && appointments.length === 0 ? (
              <Spinner size="md" label="Loading appointments..." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Doctor</TableHeaderCell>
                    <TableHeaderCell>Date &amp; Time</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointments.slice(0, 6).map((apt) => (
                    <TableRow key={apt.id}>
                      <TableCell>
                        <VStack gap={0.5}>
                          <Text type="label" size="sm">
                            {apt.doctorName}
                          </Text>
                          <Text type="supporting" size="2xs" color="secondary">
                            {apt.specialty} · {apt.reason}
                          </Text>
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <Text type="code" size="sm">
                          {apt.date} {apt.time}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <StatusTag status={apt.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                  {appointments.length === 0 ? (
                    <TableRow>
                      <TableCell>
                        <Text type="supporting" color="secondary">
                          No appointments scheduled yet.
                        </Text>
                      </TableCell>
                      <TableCell />
                      <TableCell />
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            )}
          </VStack>
        </Section>

        <Section padding={4}>
          <VStack gap={3}>
            <HStack justify="between" align="center">
              <Heading level={3} weight="semibold">
                Specialists Directory
              </Heading>
              <Button
                label="Browse all"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowRight} size="sm" />}
                onClick={() => onNavigate('patients')}
              />
            </HStack>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Doctor</TableHeaderCell>
                  <TableHeaderCell>Specialty</TableHeaderCell>
                  <TableHeaderCell>Fee</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <HStack gap={2} align="center">
                        <Avatar name={doc.name} size="sm" />
                        <VStack gap={0.5}>
                          <Text type="label" size="sm">
                            {doc.name}
                          </Text>
                          <Text type="supporting" size="2xs" color="secondary">
                            {doc.nextAvailable}
                          </Text>
                        </VStack>
                      </HStack>
                    </TableCell>
                    <TableCell>
                      <Token label={doc.specialty} color="blue" size="sm" />
                    </TableCell>
                    <TableCell>
                      <Text type="code" size="sm">
                        {CURRENCY.format(doc.fee ?? 0)}
                      </Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </VStack>
        </Section>
      </Grid>
    </VStack>
  );
}
