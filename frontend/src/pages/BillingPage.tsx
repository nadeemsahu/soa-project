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
import { CreditCard, Plus, Receipt } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { Bill } from '../types/api';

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

  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [genAptId, setGenAptId] = useState(() => `a${Date.now().toString().slice(-4)}`);
  const [genPatientId, setGenPatientId] = useState('u1');
  const [genFee, setGenFee] = useState('200');
  const [genDiagnosis, setGenDiagnosis] = useState('Clinical Consultation');
  const [isGenerating, setIsGenerating] = useState(false);

  const loadBills = useCallback(async () => {
    setIsLoading(true);
    try {
      const data =
        isPatient && user?.userId
          ? await apiClient.getPatientBills(user.userId)
          : await apiClient.getAllBills();
      setBills(data);
    } catch {
      setFeedback({
        status: 'error',
        title: 'Unable to load statements',
        description: 'Please refresh and try again.',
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
        title: 'Payment recorded',
        description: `Statement paid in full (${CURRENCY.format(updated.totalAmount)}).`,
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Payment failed',
        description: err instanceof Error ? err.message : 'Unable to process payment',
      });
    } finally {
      setPayingId(null);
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
        notes: 'Standard clinic invoice',
      });
      setBills((prev) => [created, ...prev]);
      setIsGenerateOpen(false);
      setGenAptId(`a${Date.now().toString().slice(-4)}`);
      setFeedback({
        status: 'success',
        title: 'Invoice created',
        description: `Total ${CURRENCY.format(created.totalAmount)} (includes 5% facility fee).`,
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Could not create invoice',
        description: err instanceof Error ? err.message : 'Please check the appointment details.',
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
            Billing &amp; Payments
          </Heading>
          <Text type="supporting" color="secondary">
            Review itemized consultation statements and settle outstanding balances.
          </Text>
        </VStack>
        {!isPatient ? (
          <Button
            label="Create invoice"
            variant="primary"
            size="sm"
            icon={<Icon icon={Plus} size="sm" />}
            onClick={() => setIsGenerateOpen(true)}
          />
        ) : null}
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
              Amount Due
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(totalPending)}
            </Heading>
            <Text type="supporting" size="2xs" color="secondary">
              {bills.filter((b) => b.status === 'Pending').length} pending statement(s)
            </Text>
          </VStack>
        </Card>
        <Card padding={4}>
          <VStack gap={1.5}>
            <Text type="supporting" size="sm" color="secondary">
              Total Paid ({paidRate}%)
            </Text>
            <Heading level={2} weight="bold">
              {CURRENCY.format(totalPaid)}
            </Heading>
            <ProgressBar
              label="Statements paid"
              value={paidRate}
              max={100}
              variant={paidRate >= 50 ? 'success' : 'warning'}
            />
          </VStack>
        </Card>
        <Card padding={4}>
          <VStack gap={1}>
            <Text type="supporting" size="sm" color="secondary">
              Total Statements
            </Text>
            <Heading level={2} weight="bold">
              {bills.length}
            </Heading>
            <Text type="supporting" size="2xs" color="secondary">
              Includes 5% clinic facility fee
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Section padding={4}>
        {isLoading ? (
          <Spinner size="md" label="Loading statements..." />
        ) : bills.length === 0 ? (
          <EmptyState
            title="No statements yet"
            description="Billing statements appear here after completed consultations."
            icon={<Icon icon={Receipt} size="lg" />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Statement</TableHeaderCell>
                <TableHeaderCell>Subtotal</TableHeaderCell>
                <TableHeaderCell>Facility Fee (5%)</TableHeaderCell>
                <TableHeaderCell>Total</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Action</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell>
                    <VStack gap={0.5}>
                      <Text type="label" size="sm">
                        {bill.description}
                      </Text>
                      <Text type="supporting" size="2xs" color="secondary">
                        {bill.date} · Ref {bill.id}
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
                        label="Pay Now"
                        size="sm"
                        variant="primary"
                        icon={<Icon icon={CreditCard} size="sm" />}
                        isLoading={payingId === bill.id}
                        onClick={() => void handlePayBill(bill.id)}
                      />
                    ) : (
                      <Text type="supporting" size="2xs" color="secondary">
                        Paid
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
              Create Invoice
            </Heading>
            <Grid columns={2} gap={3}>
              <TextInput label="Appointment Reference" value={genAptId} onChange={setGenAptId} isRequired />
              <TextInput label="Patient ID" value={genPatientId} onChange={setGenPatientId} isRequired />
            </Grid>
            <TextInput label="Consultation Fee (USD)" value={genFee} onChange={setGenFee} inputMode="decimal" isRequired />
            <TextInput label="Description" value={genDiagnosis} onChange={setGenDiagnosis} isRequired />
            <HStack justify="end" gap={2}>
              <Button label="Cancel" variant="ghost" onClick={() => setIsGenerateOpen(false)} />
              <Button label="Create Invoice" type="submit" variant="primary" isLoading={isGenerating} />
            </HStack>
          </VStack>
        </form>
      </Dialog>
    </VStack>
  );
}
