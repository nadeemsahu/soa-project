import { useCallback, useEffect, useState } from 'react';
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
import { StatusDot } from '@astryxdesign/core/StatusDot';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { NavSectionKey } from '../components/AppLayout';
import { StatusTag } from '../components/StatusTag';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { Appointment, Bill, Doctor, ServiceHealth } from '../types/api';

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
  const [health, setHealth] = useState<ServiceHealth[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorBanner(null);

    const [aptRes, billRes, docRes, healthRes] = await Promise.allSettled([
      isPatient && user?.userId
        ? apiClient.getAppointments({ patientId: user.userId })
        : apiClient.getAppointments(),
      isPatient && user?.userId
        ? apiClient.getPatientBills(user.userId)
        : apiClient.getAllBills(),
      apiClient.getDoctors(),
      apiClient.checkAllServicesHealth(),
    ]);

    if (aptRes.status === 'fulfilled') setAppointments(aptRes.value);
    if (billRes.status === 'fulfilled') setBills(billRes.value);
    if (docRes.status === 'fulfilled') setDoctors(docRes.value);
    if (healthRes.status === 'fulfilled') setHealth(healthRes.value);

    const failed = [aptRes, billRes, docRes].filter((r) => r.status === 'rejected');
    if (failed.length === 3) {
      setErrorBanner(
        'API Gateway (:8080) or downstream microservices are currently unreachable. Start Eureka, Gateway, and domain services to populate live data.',
      );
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
  const collectionPct = totalRevenue > 0 ? Math.round((paidTotal / totalRevenue) * 100) : 0;
  const totalServices = health.length || 4;
  const upServices = health.filter((s) => s.status === 'UP').length;

  return (
    <VStack gap={5}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} weight="bold">
            Operations Overview
          </Heading>
          <Text type="supporting" color="secondary">
            Signed in as {user?.name} ({user?.role}) · Routed via Spring Cloud API Gateway (:8080)
          </Text>
        </VStack>
        <Button
          label="Refresh telemetry"
          variant="secondary"
          size="sm"
          icon={<Icon icon={RefreshCw} size="sm" />}
          isLoading={isLoading}
          onClick={() => void loadDashboard()}
        />
      </HStack>

      {errorBanner ? (
        <Banner
          status="warning"
          title="Backend connectivity notice"
          description={errorBanner}
          onDismiss={() => setErrorBanner(null)}
        />
      ) : null}

      <Grid columns={{ minWidth: 220 }} gap={4}>
        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Upcoming Appointments
            </Text>
            <Heading level={2} weight="bold">
              {upcomingCount}
            </Heading>
            <Text type="supporting" color="secondary" size="2xs">
              {completedCount} completed consultations
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Revenue Collection ({collectionPct}%)
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(paidTotal)}
            </Heading>
            <ProgressBar
              label="Revenue collection progress"
              value={collectionPct}
              max={100}
              variant={collectionPct >= 50 ? 'success' : 'warning'}
            />
            <Text type="supporting" color="secondary" size="2xs">
              Pending: {CURRENCY.format(pendingTotal)}
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Active Clinicians
            </Text>
            <Heading level={2} weight="bold">
              {doctors.length}
            </Heading>
            <Text type="supporting" color="secondary" size="2xs">
              Registered in Patient Service (:8082)
            </Text>
          </VStack>
        </Card>

        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" color="secondary" size="sm">
              Microservice Health
            </Text>
            <Heading level={2} weight="bold">
              {upServices} / {totalServices} UP
            </Heading>
            <ProgressBar
              label="Microservice availability"
              value={upServices}
              max={totalServices}
              variant={upServices === totalServices ? 'success' : 'warning'}
            />
            <Text type="supporting" color="secondary" size="2xs">
              Load-balanced via Eureka (:8761)
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 340 }} gap={4}>
        <Section padding={4}>
          <VStack gap={3}>
            <HStack justify="between" align="center">
              <Heading level={3} weight="semibold">
                Microservice Health Registry
              </Heading>
              <Button
                label="Open SOA Lab"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowRight} size="sm" />}
                onClick={() => onNavigate('soa')}
              />
            </HStack>

            {isLoading && health.length === 0 ? (
              <Spinner size="md" label="Probing microservices..." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Service</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Latency</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {health.map((svc) => (
                    <TableRow key={svc.key}>
                      <TableCell>
                        <VStack gap={0.5}>
                          <Text type="label" size="sm">
                            {svc.label}
                          </Text>
                          <Text type="code" size="2xs" color="secondary">
                            {svc.endpoint}
                          </Text>
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <HStack gap={1.5} align="center">
                          <StatusDot
                            variant={svc.status === 'UP' ? 'success' : 'error'}
                            label={svc.status}
                          />
                          <StatusTag status={svc.status} />
                        </HStack>
                      </TableCell>
                      <TableCell>
                        <Text type="code" size="sm">
                          {svc.latencyMs} ms
                        </Text>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </VStack>
        </Section>

        <Section padding={4}>
          <VStack gap={3}>
            <HStack justify="between" align="center">
              <Heading level={3} weight="semibold">
                Recent Appointments
              </Heading>
              <Button
                label="Manage all"
                variant="ghost"
                size="sm"
                icon={<Icon icon={ArrowRight} size="sm" />}
                onClick={() => onNavigate('appointments')}
              />
            </HStack>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Doctor</TableHeaderCell>
                  <TableHeaderCell>Schedule</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.slice(0, 5).map((apt) => (
                  <TableRow key={apt.id}>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text type="label" size="sm">
                          {apt.doctorName}
                        </Text>
                        <Text type="supporting" size="2xs" color="secondary">
                          {apt.specialty} · Patient {apt.patientId}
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
                        No appointments loaded yet.
                      </Text>
                    </TableCell>
                    <TableCell />
                    <TableCell />
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </VStack>
        </Section>
      </Grid>
    </VStack>
  );
}
