import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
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
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { CreditCard, Plus, Receipt, ShieldAlert } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { ApiError, type Bill } from '../types/api';

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function BillingPage() {
  const { user, isPatient } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ status: 'success' | 'error'; title: string; description: string } | null>(null);
  const [idorPatientId, setIdorPatientId] = useState(isPatient ? 'u2' : 'u1');

  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [genAptId, setGenAptId] = useState(() => `a${Date.now().toString().slice(-4)}`);
  const [genPatientId, setGenPatientId] = useState('u1');
  const [genFee, setGenFee] = useState('200');
  const [genDiagnosis, setGenDiagnosis] = useState('Hypertension Assessment');
  const [isGenerating, setIsGenerating] = useState(false);

  const loadBills = useCallback(async () => {
    setIsLoading(true);
    try {
      const data =
        isPatient && user?.userId
          ? await apiClient.getPatientBills(user.userId)
          : await apiClient.getAllBills();
      setBills(data);
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Unable to load Billing Service (:8084)',
        description: err instanceof Error ? err.message : 'Service unreachable',
      });
    } finally {
      setIsLoading(false);
    }
  }, [isPatient, user?.userId]);

  useEffect(() => {
    void loadBills();
  }, [loadBills]);

  async function handlePayBill(billId: string) {
    setPayingId(billId);
    setFeedback(null);
    try {
      const updated = await apiClient.payBill(billId);
      setBills((prev) => prev.map((b) => (b.id === billId ? updated : b)));
      setFeedback({
        status: 'success',
        title: `Invoice ${billId} paid`,
        description: `Status transitioned to Paid for ${CURRENCY.format(updated.totalAmount)}.`,
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Payment failed',
        description: err instanceof Error ? err.message : 'Could not update bill status',
      });
    } finally {
      setPayingId(null);
    }
  }

  async function handleIdorCheck() {
    if (!idorPatientId.trim()) return;
    setFeedback(null);
    try {
      const result = await apiClient.getPatientBills(idorPatientId.trim());
      setBills(result);
      setFeedback({
        status: 'success',
        title: `Loaded ${result.length} invoice(s) for patient ${idorPatientId}`,
        description: 'Authorization check passed.',
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setFeedback({
          status: 'error',
          title: 'HTTP 403 Forbidden (Billing IDOR Blocked)',
          description: err.message,
        });
      } else {
        setFeedback({
          status: 'error',
          title: 'Billing lookup failed',
          description: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }
  }

  async function handleGenerateBill(e: FormEvent) {
    e.preventDefault();
    setIsGenerating(true);
    setFeedback(null);
    try {
      const created = await apiClient.generateBill({
        appointmentId: genAptId.trim(),
        patientId: genPatientId.trim(),
        doctorId: 'd1',
        doctorName: 'Dr. Sarah Jenkins',
        date: new Date().toISOString().slice(0, 10),
        fee: Number(genFee) || 200,
        diagnosis: genDiagnosis.trim() || 'Clinical Consultation',
        notes: 'Generated via ApexCare Billing Console',
      });
      setBills((prev) => [created, ...prev]);
      setIsGenerateOpen(false);
      setGenAptId(`a${Date.now().toString().slice(-4)}`);
      setFeedback({
        status: 'success',
        title: `Invoice ${created.id} generated (HTTP 201)`,
        description: `Subtotal ${CURRENCY.format(created.amount)} + 5% tax (${CURRENCY.format(created.tax)}) = ${CURRENCY.format(created.totalAmount)}.`,
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Invoice generation failed',
        description: err instanceof Error ? err.message : 'Duplicate appointment or service error',
      });
    } finally {
      setIsGenerating(false);
    }
  }

  const totalPending = bills
    .filter((b) => b.status === 'Pending')
    .reduce((sum, b) => sum + (b.totalAmount ?? 0), 0);
  const totalPaid = bills
    .filter((b) => b.status === 'Paid')
    .reduce((sum, b) => sum + (b.totalAmount ?? 0), 0);
  const grandTotal = totalPending + totalPaid;
  const paidRate = grandTotal > 0 ? Math.round((totalPaid / grandTotal) * 100) : 0;

  return (
    <VStack gap={5}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} weight="bold">
            Billing &amp; Revenue Cycle
          </Heading>
          <Text type="supporting" color="secondary">
            Billing Service (:8084) · Automated 5% Facility Tax, Idempotent Event Consumer &amp; IDOR Guard
          </Text>
        </VStack>
        <Button
          label="Generate invoice"
          variant="primary"
          size="sm"
          icon={<Icon icon={Plus} size="sm" />}
          onClick={() => setIsGenerateOpen(true)}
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

      <Grid columns={{ minWidth: 240 }} gap={4}>
        <Card padding={4}>
          <VStack gap={1}>
            <Text type="supporting" size="sm" color="secondary">
              Outstanding Balance
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(totalPending)}
            </Heading>
            <Text type="supporting" size="2xs" color="secondary">
              {bills.filter((b) => b.status === 'Pending').length} pending invoice(s)
            </Text>
          </VStack>
        </Card>
        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" size="sm" color="secondary">
              Total Collected ({paidRate}%)
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(totalPaid)}
            </Heading>
            <ProgressBar
              label="Invoice collection rate"
              value={paidRate}
              max={100}
              variant={paidRate >= 50 ? 'success' : 'warning'}
            />
          </VStack>
        </Card>
        <Card padding={4} variant="muted">
          <HStack gap={2} align="end">
            <TextInput
              label="Patient Bills Lookup (IDOR Test)"
              value={idorPatientId}
              onChange={setIdorPatientId}
              width={160}
            />
            <Button
              label="Query"
              size="sm"
              variant="secondary"
              icon={<Icon icon={ShieldAlert} size="sm" />}
              onClick={() => void handleIdorCheck()}
            />
          </HStack>
        </Card>
      </Grid>

      <Section padding={4}>
        {isLoading ? (
          <Spinner size="md" label="Loading invoices..." />
        ) : bills.length === 0 ? (
          <EmptyState
            title="No invoices available"
            description="Complete an appointment or generate an invoice to populate the ledger."
            icon={<Icon icon={Receipt} size="lg" />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Bill ID</TableHeaderCell>
                <TableHeaderCell>Appointment</TableHeaderCell>
                <TableHeaderCell>Patient</TableHeaderCell>
                <TableHeaderCell>Description</TableHeaderCell>
                <TableHeaderCell>Subtotal</TableHeaderCell>
                <TableHeaderCell>Tax (5%)</TableHeaderCell>
                <TableHeaderCell>Total</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Action</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell>
                    <Text type="code" size="sm">
                      {bill.id}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {bill.appointmentId}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {bill.patientId}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <VStack gap={0.5}>
                      <Text size="sm">{bill.description}</Text>
                      <Text type="supporting" size="2xs" color="secondary">
                        {bill.date}
                      </Text>
                    </VStack>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {CURRENCY.format(bill.amount ?? 0)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {CURRENCY.format(bill.tax ?? 0)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {CURRENCY.format(bill.totalAmount ?? 0)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <StatusTag status={bill.status} />
                  </TableCell>
                  <TableCell>
                    {bill.status !== 'Paid' ? (
                      <Button
                        label="Mark Paid"
                        size="sm"
                        variant="primary"
                        icon={<Icon icon={CreditCard} size="sm" />}
                        isLoading={payingId === bill.id}
                        onClick={() => void handlePayBill(bill.id)}
                      />
                    ) : (
                      <Text type="supporting" size="2xs" color="secondary">
                        Settled
                      </Text>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Dialog isOpen={isGenerateOpen} onOpenChange={setIsGenerateOpen} width={460} padding={5} purpose="form">
        <form onSubmit={handleGenerateBill}>
          <VStack gap={4}>
            <Heading level={2} weight="semibold">
              Generate Invoice (5% Tax Auto-Calculated)
            </Heading>
            <Grid columns={2} gap={3}>
              <TextInput label="Appointment ID" value={genAptId} onChange={setGenAptId} isRequired />
              <TextInput label="Patient ID" value={genPatientId} onChange={setGenPatientId} isRequired />
            </Grid>
            <TextInput label="Consultation Fee (USD)" value={genFee} onChange={setGenFee} inputMode="decimal" isRequired />
            <TextInput label="Diagnosis / Line Item" value={genDiagnosis} onChange={setGenDiagnosis} isRequired />
            <HStack justify="end" gap={2}>
              <Button label="Cancel" variant="ghost" onClick={() => setIsGenerateOpen(false)} />
              <Button label="Generate Bill" type="submit" variant="primary" isLoading={isGenerating} />
            </HStack>
          </VStack>
        </form>
      </Dialog>
    </VStack>
  );
}
