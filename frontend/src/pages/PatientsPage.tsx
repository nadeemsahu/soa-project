import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { Drawer } from '@astryxdesign/core/Drawer';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Section } from '@astryxdesign/core/Section';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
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
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { FileText, Plus, ShieldAlert, Stethoscope, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { ApiError, type Doctor, type MedicalRecord, type Patient } from '../types/api';

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function PatientsPage() {
  const { user, isPatient } = useAuth();
  const [viewMode, setViewMode] = useState<'patients' | 'doctors'>('patients');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ status: 'success' | 'error'; title: string; description: string } | null>(null);

  const [lookupPatientId, setLookupPatientId] = useState(isPatient ? 'u2' : 'u1');

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('32');
  const [newGender, setNewGender] = useState('Female');
  const [newBloodGroup, setNewBloodGroup] = useState('O+');
  const [newAllergies, setNewAllergies] = useState('None');
  const [newEmail, setNewEmail] = useState('');
  const [isSavingPatient, setIsSavingPatient] = useState(false);

  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordDiagnosis, setRecordDiagnosis] = useState('');
  const [recordNotes, setRecordNotes] = useState('');
  const [isAddingRecord, setIsAddingRecord] = useState(false);

  const loadDirectory = useCallback(async () => {
    setIsLoading(true);
    const [patRes, docRes] = await Promise.allSettled([
      apiClient.getPatients(),
      apiClient.getDoctors(),
    ]);
    if (patRes.status === 'fulfilled') setPatients(patRes.value);
    if (docRes.status === 'fulfilled') setDoctors(docRes.value);
    if (patRes.status === 'rejected' && docRes.status === 'rejected') {
      setFeedback({
        status: 'error',
        title: 'Failed to load Patient Service (:8082)',
        description: patRes.reason instanceof Error ? patRes.reason.message : 'Service unreachable',
      });
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  async function openPatientEhr(patient: Patient) {
    setSelectedPatient(patient);
    setRecords([]);
    setRecordError(null);
    setIsLoadingRecords(true);
    try {
      const data = await apiClient.getPatientRecords(patient.id);
      setRecords(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setRecordError(`HTTP 403 Forbidden — ${err.message}`);
      } else {
        setRecordError(err instanceof Error ? err.message : 'Unable to load medical records.');
      }
    } finally {
      setIsLoadingRecords(false);
    }
  }

  async function handleIdorTest() {
    if (!lookupPatientId.trim()) return;
    setFeedback(null);
    try {
      const patient = await apiClient.getPatientById(lookupPatientId.trim());
      await openPatientEhr(patient);
      setFeedback({
        status: 'success',
        title: `Authorized access to ${patient.id}`,
        description: `Patient Service granted access for role ${user?.role}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setFeedback({
          status: 'error',
          title: 'HTTP 403 Forbidden (IDOR Blocked)',
          description: err.message,
        });
      } else {
        setFeedback({
          status: 'error',
          title: 'Lookup failed',
          description: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }
  }

  async function handleRegisterPatient(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    setIsSavingPatient(true);
    try {
      const created = await apiClient.registerPatient({
        name: newName.trim(),
        age: Number(newAge) || 30,
        gender: newGender.trim() || 'Other',
        bloodGroup: newBloodGroup.trim() || 'O+',
        allergies: newAllergies.trim() || 'None',
        email: newEmail.trim(),
      });
      setPatients((prev) => [created, ...prev]);
      setIsRegisterOpen(false);
      setNewName('');
      setNewEmail('');
      setFeedback({
        status: 'success',
        title: 'Patient registered',
        description: `Created patient record ${created.id} (${created.name}) with HTTP 201 Created.`,
      });
    } catch (err) {
      setFeedback({
        status: 'error',
        title: 'Registration failed',
        description: err instanceof Error ? err.message : 'Could not register patient',
      });
    } finally {
      setIsSavingPatient(false);
    }
  }

  async function handleAddRecord(e: FormEvent) {
    e.preventDefault();
    if (!selectedPatient || !recordDiagnosis.trim()) return;
    setIsAddingRecord(true);
    try {
      const saved = await apiClient.addMedicalRecord(selectedPatient.id, {
        date: new Date().toISOString().slice(0, 10),
        doctorName: user?.name ?? 'Attending Clinician',
        diagnosis: recordDiagnosis.trim(),
        notes: recordNotes.trim() || 'Clinical observation logged.',
      });
      setRecords((prev) => [saved, ...prev]);
      setRecordDiagnosis('');
      setRecordNotes('');
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Failed to append medical record.');
    } finally {
      setIsAddingRecord(false);
    }
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredPatients = patients.filter(
    (p) =>
      !normalizedSearch ||
      p.name.toLowerCase().includes(normalizedSearch) ||
      p.id.toLowerCase().includes(normalizedSearch) ||
      p.bloodGroup.toLowerCase().includes(normalizedSearch),
  );
  const filteredDoctors = doctors.filter(
    (d) =>
      !normalizedSearch ||
      d.name.toLowerCase().includes(normalizedSearch) ||
      d.specialty.toLowerCase().includes(normalizedSearch),
  );

  return (
    <VStack gap={5}>
      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1} weight="bold">
            Patients, Doctors &amp; EHR
          </Heading>
          <Text type="supporting" color="secondary">
            Backed by Patient Service (:8082) with Gateway JWT claim propagation &amp; IDOR enforcement
          </Text>
        </VStack>
        <Button
          label="Register patient"
          variant="primary"
          size="sm"
          icon={<Icon icon={UserPlus} size="sm" />}
          onClick={() => setIsRegisterOpen(true)}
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

      <Card padding={4} variant="muted">
        <HStack gap={3} align="end" wrap="wrap">
          <TextInput
            label="IDOR Security & Record Lookup (Patient ID)"
            value={lookupPatientId}
            onChange={setLookupPatientId}
            placeholder="e.g. u1 or u2"
            width={260}
          />
          <Button
            label="Fetch & Verify Access"
            variant="secondary"
            icon={<Icon icon={ShieldAlert} size="sm" />}
            onClick={() => void handleIdorTest()}
          />
          <Text type="supporting" color="secondary" size="sm">
            {isPatient
              ? `Signed in as ${user?.userId} (PATIENT): querying u2 triggers HTTP 403 IDOR protection.`
              : `Signed in as ${user?.role}: authorized for clinical cross-patient EHR access.`}
          </Text>
        </HStack>
      </Card>

      <HStack justify="between" align="center" wrap="wrap" gap={3}>
        <SegmentedControl
          label="Directory view"
          value={viewMode}
          onChange={(val) => setViewMode(val as 'patients' | 'doctors')}
        >
          <SegmentedControlItem
            value="patients"
            label={`Patients (${patients.length})`}
            icon={<Icon icon={Users} size="sm" />}
          />
          <SegmentedControlItem
            value="doctors"
            label={`Doctors (${doctors.length})`}
            icon={<Icon icon={Stethoscope} size="sm" />}
          />
        </SegmentedControl>

        <TextInput
          label="Search directory"
          isLabelHidden
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Filter by name, ID, blood group, or specialty..."
          hasClear
          width={300}
        />
      </HStack>

      <Section padding={4}>
        {isLoading ? (
          <Spinner size="md" label="Loading directory from Patient Service..." />
        ) : viewMode === 'patients' ? (
          filteredPatients.length === 0 ? (
            <EmptyState
              title="No matching patients"
              description="Adjust your search filter or register a new patient record."
              icon={<Icon icon={Users} size="lg" />}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>ID</TableHeaderCell>
                  <TableHeaderCell>Patient Name</TableHeaderCell>
                  <TableHeaderCell>Demographics</TableHeaderCell>
                  <TableHeaderCell>Blood Group</TableHeaderCell>
                  <TableHeaderCell>Allergies</TableHeaderCell>
                  <TableHeaderCell>EHR</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Text type="code" size="sm">
                        {p.id}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <HStack gap={2} align="center">
                        <Avatar name={p.name} size="sm" />
                        <VStack gap={0.5}>
                          <Text type="label" size="sm">
                            {p.name}
                          </Text>
                          <Text type="supporting" size="2xs" color="secondary">
                            {p.email}
                          </Text>
                        </VStack>
                      </HStack>
                    </TableCell>
                    <TableCell>
                      <Text size="sm">
                        {p.age} yrs · {p.gender}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Token label={p.bloodGroup} color="red" size="sm" />
                    </TableCell>
                    <TableCell>
                      <Text size="sm" color="secondary">
                        {p.allergies || 'None'}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Button
                        label="Inspect EHR"
                        size="sm"
                        variant="secondary"
                        icon={<Icon icon={FileText} size="sm" />}
                        onClick={() => void openPatientEhr(p)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : filteredDoctors.length === 0 ? (
          <EmptyState
            title="No doctors found"
            description="No clinicians match the current filter."
            icon={<Icon icon={Stethoscope} size="lg" />}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>ID</TableHeaderCell>
                <TableHeaderCell>Clinician</TableHeaderCell>
                <TableHeaderCell>Specialty</TableHeaderCell>
                <TableHeaderCell>Experience</TableHeaderCell>
                <TableHeaderCell>Consultation Fee</TableHeaderCell>
                <TableHeaderCell>Next Available</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDoctors.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <Text type="code" size="sm">
                      {doc.id}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <HStack gap={2} align="center">
                      <Avatar name={doc.name} size="sm" />
                      <VStack gap={0.5}>
                        <Text type="label" size="sm">
                          {doc.name}
                        </Text>
                        <Text type="supporting" size="2xs" color="secondary">
                          {doc.email}
                        </Text>
                      </VStack>
                    </HStack>
                  </TableCell>
                  <TableCell>
                    <Token label={doc.specialty} color="blue" size="sm" />
                  </TableCell>
                  <TableCell>
                    <Text size="sm">{doc.experience}</Text>
                  </TableCell>
                  <TableCell>
                    <Text type="code" size="sm">
                      {CURRENCY.format(doc.fee ?? 0)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text type="supporting" size="sm" color="secondary">
                      {doc.nextAvailable}
                    </Text>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Dialog isOpen={isRegisterOpen} onOpenChange={setIsRegisterOpen} width={480} padding={5} purpose="form">
        <form onSubmit={handleRegisterPatient}>
          <VStack gap={4}>
            <Heading level={2} weight="semibold">
              Register New Patient
            </Heading>
            <TextInput label="Full Name" value={newName} onChange={setNewName} isRequired placeholder="David Miller" />
            <Grid columns={2} gap={3}>
              <TextInput label="Age" value={newAge} onChange={setNewAge} inputMode="numeric" />
              <TextInput label="Gender" value={newGender} onChange={setNewGender} />
            </Grid>
            <Grid columns={2} gap={3}>
              <TextInput label="Blood Group" value={newBloodGroup} onChange={setNewBloodGroup} />
              <TextInput label="Allergies" value={newAllergies} onChange={setNewAllergies} />
            </Grid>
            <TextInput label="Email" type="email" value={newEmail} onChange={setNewEmail} isRequired placeholder="david.miller@example.com" />
            <HStack justify="end" gap={2}>
              <Button label="Cancel" variant="ghost" onClick={() => setIsRegisterOpen(false)} />
              <Button label="Create Patient" type="submit" variant="primary" isLoading={isSavingPatient} />
            </HStack>
          </VStack>
        </form>
      </Dialog>

      <Drawer
        isOpen={Boolean(selectedPatient)}
        onOpenChange={(open) => {
          if (!open) setSelectedPatient(null);
        }}
        label="Patient EHR Inspector"
        width={500}
        padding={5}
      >
        {selectedPatient ? (
          <VStack gap={4}>
            <HStack gap={3} align="center">
              <Avatar name={selectedPatient.name} size="lg" />
              <VStack gap={0.5}>
                <Heading level={2} weight="semibold">
                  {selectedPatient.name}
                </Heading>
                <Text type="supporting" color="secondary" size="sm">
                  {selectedPatient.email}
                </Text>
              </VStack>
            </HStack>

            <Card padding={3} variant="muted">
              <MetadataList columns={2}>
                <MetadataListItem label="Patient ID">
                  <Text type="code" size="sm">
                    {selectedPatient.id}
                  </Text>
                </MetadataListItem>
                <MetadataListItem label="Blood Group">
                  <Token label={selectedPatient.bloodGroup} color="red" size="sm" />
                </MetadataListItem>
                <MetadataListItem label="Demographics">
                  <Text size="sm">
                    {selectedPatient.age} yrs · {selectedPatient.gender}
                  </Text>
                </MetadataListItem>
                <MetadataListItem label="Allergies">
                  <Text size="sm">{selectedPatient.allergies || 'None'}</Text>
                </MetadataListItem>
              </MetadataList>
            </Card>

            {recordError ? (
              <Banner status="error" title="EHR Access Notice" description={recordError} />
            ) : null}

            {isLoadingRecords ? (
              <Spinner size="md" label="Fetching EHR history..." />
            ) : records.length === 0 && !recordError ? (
              <EmptyState
                title="No medical records"
                description="No clinical consultations have been logged for this patient yet."
              />
            ) : (
              <VStack gap={3}>
                {records.map((rec) => (
                  <Card key={rec.id} padding={3} variant="muted">
                    <VStack gap={1}>
                      <HStack justify="between" align="center">
                        <Text type="label" size="sm">
                          {rec.diagnosis}
                        </Text>
                        <Text type="code" size="2xs" color="secondary">
                          {rec.date}
                        </Text>
                      </HStack>
                      <Text size="sm">{rec.notes}</Text>
                      <Text type="supporting" size="2xs" color="secondary">
                        Clinician: {rec.doctorName}
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </VStack>
            )}

            {!isPatient && !recordError ? (
              <>
                <Divider label="Append Clinical Record" />
                <form onSubmit={handleAddRecord}>
                  <VStack gap={3}>
                    <TextInput
                      label="Diagnosis"
                      value={recordDiagnosis}
                      onChange={setRecordDiagnosis}
                      isRequired
                      placeholder="e.g. Routine Cardiovascular Clearance"
                    />
                    <TextArea
                      label="Clinical Notes"
                      value={recordNotes}
                      onChange={setRecordNotes}
                      placeholder="Observations, prescriptions, and follow-up plan..."
                    />
                    <Button
                      label="Save EHR Entry"
                      type="submit"
                      variant="primary"
                      size="sm"
                      icon={<Icon icon={Plus} size="sm" />}
                      isLoading={isAddingRecord}
                    />
                  </VStack>
                </form>
              </>
            ) : null}
          </VStack>
        ) : null}
      </Drawer>
    </VStack>
  );
}
