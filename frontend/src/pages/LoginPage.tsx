import { useState, type FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Center } from '@astryxdesign/core/Center';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import {
  Activity,
  Calendar,
  FileHeart,
  LogIn,
  Moon,
  Receipt,
  ShieldCheck,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../types/api';

interface LoginPageProps {
  colorMode: 'light' | 'dark';
  onToggleColorMode: () => void;
}

const QUICK_ACCOUNTS = [
  {
    label: 'Patient',
    identity: 'PT-894120',
    password: 'password123',
    summary: 'Eleanor Vance · Visits, records & bills',
  },
  {
    label: 'Doctor',
    identity: 'dr.julian.vance@metrogeneral.org',
    password: 'password123',
    summary: 'Dr. Sarah Jenkins · Schedule & patient EHR',
  },
  {
    label: 'Billing',
    identity: 'revcycle.jvance@apexcare.org',
    password: 'password123',
    summary: 'Julian Vance · Invoices & payments',
  },
  {
    label: 'Admin',
    identity: 'sec.admin@apexcare.net',
    password: 'password123',
    summary: 'Hospital Admin · Full clinic management',
  },
] as const;

export function LoginPage({ colorMode, onToggleColorMode }: LoginPageProps) {
  const { login } = useAuth();
  const [identity, setIdentity] = useState('dr.julian.vance@metrogeneral.org');
  const [password, setPassword] = useState('password123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    if (!identity.trim()) {
      setErrorMessage('Please enter your Patient ID or email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(identity.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to sign in right now. Please check your credentials and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Center minHeight="100dvh" padding={6}>
      <VStack gap={6} width="100%" maxWidth={1020}>
        <HStack justify="between" align="center" wrap="wrap" gap={3}>
          <HStack gap={2} align="center">
            <Icon icon={Activity} size="md" color="accent" />
            <Heading level={1} weight="bold">
              ApexCare Medical Center
            </Heading>
          </HStack>
          <Button
            label={colorMode === 'light' ? 'Dark' : 'Light'}
            variant="secondary"
            size="sm"
            icon={<Icon icon={colorMode === 'light' ? Moon : Sun} size="sm" />}
            onClick={onToggleColorMode}
          />
        </HStack>

        <Grid columns={{ minWidth: 340 }} gap={6} align="start">
          <Card padding={6} variant="muted">
            <VStack gap={4}>
              <HStack gap={2} align="center">
                <StatusDot variant="success" label="Online" />
                <Text type="label" size="sm" color="secondary">
                  24/7 Digital Patient &amp; Clinician Portal
                </Text>
              </HStack>

              <Heading level={2} type="display-3" weight="bold">
                Connected care for patients and clinicians.
              </Heading>

              <Text color="secondary">
                Schedule specialist consultations, review electronic health records, manage
                prescriptions, and settle medical statements in one unified clinical workspace.
              </Text>

              <Divider />

              <MetadataList columns={2} title="Portal Services">
                <MetadataListItem
                  label="Appointments"
                  icon={<Icon icon={Calendar} size="sm" color="accent" />}
                >
                  <Text size="sm">Real-time specialist booking</Text>
                </MetadataListItem>
                <MetadataListItem
                  label="Health Records"
                  icon={<Icon icon={FileHeart} size="sm" color="accent" />}
                >
                  <Text size="sm">Private clinical history</Text>
                </MetadataListItem>
                <MetadataListItem
                  label="Care Team"
                  icon={<Icon icon={Stethoscope} size="sm" color="accent" />}
                >
                  <Text size="sm">Board-certified specialists</Text>
                </MetadataListItem>
                <MetadataListItem
                  label="Billing"
                  icon={<Icon icon={Receipt} size="sm" color="accent" />}
                >
                  <Text size="sm">Clear itemized statements</Text>
                </MetadataListItem>
              </MetadataList>
            </VStack>
          </Card>

          <Card padding={6}>
            <form onSubmit={handleSubmit}>
              <VStack gap={4}>
                <VStack gap={1}>
                  <HStack gap={2} align="center">
                    <Icon icon={ShieldCheck} size="sm" color="accent" />
                    <Heading level={2} weight="semibold">
                      Sign in to your account
                    </Heading>
                  </HStack>
                  <Text type="supporting" color="secondary">
                    Use your Patient ID or clinic email to access your portal.
                  </Text>
                </VStack>

                {errorMessage ? (
                  <Banner
                    status="error"
                    title="Sign in failed"
                    description={errorMessage}
                    onDismiss={() => setErrorMessage(null)}
                  />
                ) : null}

                <TextInput
                  label="Patient ID or Email"
                  value={identity}
                  onChange={setIdentity}
                  placeholder="PT-894120 or name@apexcare.org"
                  isRequired
                  autoComplete="username"
                />

                <TextInput
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter your password"
                  isRequired
                  autoComplete="current-password"
                />

                <Button
                  label="Sign in"
                  type="submit"
                  variant="primary"
                  icon={<Icon icon={LogIn} size="sm" />}
                  isLoading={isSubmitting}
                />

                <Divider label="Quick Access Accounts" />

                <Grid columns={2} gap={2}>
                  {QUICK_ACCOUNTS.map((acct) => (
                    <Card key={acct.label} padding={3} variant="muted">
                      <VStack gap={2}>
                        <HStack justify="between" align="center">
                          <Text type="label" size="sm">
                            {acct.label}
                          </Text>
                          <Token label={acct.label} size="sm" color="blue" />
                        </HStack>
                        <Text type="supporting" color="secondary" size="2xs">
                          {acct.summary}
                        </Text>
                        <Button
                          label={`Continue as ${acct.label}`}
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setIdentity(acct.identity);
                            setPassword(acct.password);
                            setErrorMessage(null);
                          }}
                        />
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>
            </form>
          </Card>
        </Grid>
      </VStack>
    </Center>
  );
}
