import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Section } from '@astryxdesign/core/Section';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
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
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { Calendar, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { ApiError, type Appointment, type Doctor } from '../types/api';

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function AppointmentsPage() {
  const { user, isPatient } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ status: 'success' | 'error' | 'warning'; title: string; description: string } | null>(null);

  const [isBookOpen, setIsBookOpen] = useState(false);
  const [bookPatientId, setBookPatientId] = useState(user?.userId ?? 'u1');
  const [bookDoctorId, setBookDoctorId] = useState<string>('d1');
  const [bookDate, setBookDate] = useState('2026-12-01');
  const [bookTime, setBookTime] = useState('14:00');
  const [bookReason, setBookReason] = useState('General consultation');
  const [bookError, setBookError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  const [checkoutApt, setCheckoutApt] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [fee, setFee] = useState('150');
  const [isCompleting, setIsCompleting] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const [aptRes, docRes] = await Promise.allSettled([
      isPatient && user?.userId
        ? apiClient.getAppointments({ patientId: user.userId })
        : apiClient.getAppointments(),
      apiClient.getDoctors(),
    ]);
    if (aptRes.status === 'fulfilled') setAppointments(aptRes.value);
    if (docRes.status === 'fulfilled') {
      setDoctors(docRes.value);
      if (docRes.value.length > 0 && !bookDoctorId) {
        setBookDoctorId(docRes.value[0].id);
      }
    }
    if (aptRes.status === 'rejected') {
      setFeedback({
        status: 'error',
        title: 'Unable to load appointments',
        description: 'Please refresh and try again.',
      });
    }
    setIsLoading(false);
  }, [isPatient, user?.userId, bookDoctorId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    setBookError(null);
    const selectedDoc = doctors.find((d) => d.id === bookDoctorId);
    setIsBooking(true);
    try {
      const created = await apiClient.bookAppointment({
        patientId: isPatient ? (user?.userId ?? 'u1') : (bookPatientId.trim() || 'u1'),
        doctorId: bookDoctorId || 'd1',
        doctorName: selectedDoc?.name ?? 'Dr. Sarah Jenkins',
        specialty: selectedDoc?.specialty ?? 'Cardiology',
        date: bookDate.trim(),
        time: bookTime.trim(),
        reason: bookReason.trim() || 'Routine checkup',
        fee: selectedDoc?.fee ?? 150,
      });
      setAppointments((prev) => [created, ...prev]);
      setIsBookOpen(false);
      setFeedback({
        status: 'success',
        title: 'Appointment confirmed',
        description: `Booked with ${created.doctorName} on ${created.date} at ${created.time}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBookError('This specialist is already booked at that time. Please select another time slot.');
      } else {
        setBookError(err instanceof Error ? err.message : 'Unable to book appointment.');
      }
    } finally {
      setIsBooking(false);
    }
  }

  async function handleComplete(e: FormEvent) {
    e.preventDefault();
    if (!checkoutApt) return;
    setIsCompleting(true);
    setFeedback(null);
    try {
      await apiClient.completeAppointment(checkoutApt.id, {
        diagnosis: diagnosis.trim() || 'Routine Assessment',
        notes: notes.trim() || 'Consultation completed.',
        fee: Number(fee) || checkoutApt.fee || 150,
      });
      setCheckoutApt(null);
      setDiagnosis('');
      setNotes('');
      setFeedback({
        status: 'success',
        title: 'Consultation completed',
        description: 'Medical record and billing statement have been updated.',
      });
      await loadData();
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Could not complete consultation',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setIsCompleting(false);
    }
  }

  async function handleCancel(id: string) {
    try {
      await apiClient.cancelAppointment(id);
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'Cancelled' } : a)),
      );
      setFeedback({
        status: 'warning',
        title: 'Appointment cancelled',
        description: 'The appointment slot has been released.',
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Cancellation failed',
        description: err instanceof Error ? err.message : 'Unable to cancel appointment',
      });
    }
  }

  const filtered = appointments.filter(
    (a) => statusFilter === 'ALL' || a.status.toUpperCase() === statusFilter,
  );

  const doctorOptions =
    doctors.length > 0
      ? doctors.map((d) => ({
          value: d.id,
          label: `${d.name} (${d.specialty})`,
          description: `${CURRENCY.format(d.fee ?? 150)} · ${d.nextAvailable}`,
        }))
      : [
          { value: 'd1', label: 'Dr. Sarah Jenkins (Cardiology)', description: '$150.00' },
          { value: 'd2', label: 'Dr. Marcus Vance (Internal Medicine)', description: '$120.00' },
          { value: 'd3', label: 'Dr. Emily Chen (Dermatology)', description: '$140.00' },
        ];

  return (
    <VStack gap={5}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} weight="bold">
            Appointments
          </Heading>
          <Text type="supporting" color="secondary">
            Schedule specialist visits, manage upcoming consultations, and review past visits.
          </Text>
        </VStack>
        <Button
          label="Book appointment"
          variant="primary"
          size="sm"
          icon={<Icon icon={Plus} size="sm" />}
          onClick={() => {
            setBookError(null);
            setIsBookOpen(true);
          }}
        />
      </HStack>

      {feedback ? (
        <Banner
          status={feedback.status}
          title={feedback.title}
          description={feedback.description}
          onDismiss={() => setFeedback(null)}
        />
      ) : null}

      <SegmentedControl
        label="Filter appointments by status"
        value={statusFilter}
        onChange={setStatusFilter}
      >
        <SegmentedControlItem value="ALL" label={`All (${appointments.length})`} />
        <SegmentedControlItem value="UPCOMING" label="Upcoming" />
        <SegmentedControlItem value="COMPLETED" label="Completed" />
        <SegmentedControlItem value="CANCELLED" label="Cancelled" />
      </SegmentedControl>

      <Section padding={4}>
        {isLoading ? (
          <Spinner size="md" label="Loading appointments..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No appointments found"
            description="Book a new consultation or switch filters to view other visits."
            icon={<Icon icon={Calendar} size="lg" />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Specialist &amp; Reason</TableHeaderCell>
                <TableHeaderCell>Date &amp; Time</TableHeaderCell>
                <TableHeaderCell>Fee</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Actions</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((apt) => (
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
                    <Text type="code" size="sm">
                      {CURRENCY.format(apt.fee ?? 150)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <StatusTag status={apt.status} />
                  </TableCell>
                  <TableCell>
                    <HStack gap={1.5}>
                      {apt.status === 'Upcoming' ? (
                        <>
                          {!isPatient ? (
                            <Button
                              label="Complete"
                              size="sm"
                              variant="primary"
                              icon={<Icon icon={CheckCircle2} size="sm" />}
                              onClick={() => {
                                setCheckoutApt(apt);
                                setFee(String(apt.fee ?? 150));
                              }}
                            />
                          ) : null}
                          <Button
                            label="Cancel"
                            size="sm"
                            variant="destructive"
                            icon={<Icon icon={Trash2} size="sm" />}
                            onClick={() => void handleCancel(apt.id)}
                          />
                        </>
                      ) : (
                        <Text type="supporting" size="2xs" color="secondary">
                          {apt.diagnosis || 'Closed'}
                        </Text>
                      )}
                    </HStack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Dialog isOpen={isBookOpen} onOpenChange={setIsBookOpen} width={480} padding={5} purpose="form">
        <form onSubmit={handleBook}>
          <VStack gap={4}>
            <Heading level={2} weight="semibold">
              Book Appointment
            </Heading>
            {bookError ? (
              <Banner status="error" title="Time slot unavailable" description={bookError} />
            ) : null}
            {!isPatient ? (
              <TextInput
                label="Patient ID"
                value={bookPatientId}
                onChange={setBookPatientId}
                isRequired
                placeholder="u1"
              />
            ) : null}
            <Selector
              label="Specialist"
              options={doctorOptions}
              value={bookDoctorId}
              onChange={setBookDoctorId}
            />
            <Grid columns={2} gap={3}>
              <TextInput label="Date (YYYY-MM-DD)" value={bookDate} onChange={setBookDate} isRequired />
              <TextInput label="Time (HH:mm)" value={bookTime} onChange={setBookTime} isRequired />
            </Grid>
            <TextInput label="Reason for Visit" value={bookReason} onChange={setBookReason} />
            <HStack justify="end" gap={2}>
              <Button label="Cancel" variant="ghost" onClick={() => setIsBookOpen(false)} />
              <Button label="Confirm Appointment" type="submit" variant="primary" isLoading={isBooking} />
            </HStack>
          </VStack>
        </form>
      </Dialog>

      <Dialog
        isOpen={Boolean(checkoutApt)}
        onOpenChange={(open) => {
          if (!open) setCheckoutApt(null);
        }}
        width={480}
        padding={5}
        purpose="form"
      >
        {checkoutApt ? (
          <form onSubmit={handleComplete}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2} weight="semibold">
                  Complete Consultation
                </Heading>
                <Text type="supporting" color="secondary" size="sm">
                  {checkoutApt.doctorName} · {checkoutApt.date} {checkoutApt.time}
                </Text>
              </VStack>
              <TextInput
                label="Diagnosis"
                value={diagnosis}
                onChange={setDiagnosis}
                isRequired
                placeholder="Primary clinical diagnosis"
              />
              <TextArea
                label="Visit Notes & Prescription"
                value={notes}
                onChange={setNotes}
                placeholder="Summary of examination and follow-up instructions..."
              />
              <TextInput label="Consultation Fee (USD)" value={fee} onChange={setFee} inputMode="decimal" />
              <HStack justify="end" gap={2}>
                <Button label="Cancel" variant="ghost" onClick={() => setCheckoutApt(null)} />
                <Button label="Save & Complete" type="submit" variant="primary" isLoading={isCompleting} />
              </HStack>
            </VStack>
          </form>
        ) : null}
      </Dialog>
    </VStack>
  );
}
