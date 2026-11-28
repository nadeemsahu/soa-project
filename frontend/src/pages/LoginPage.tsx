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
  Database,
  FileCode2,
  KeyRound,
  LogIn,
  Moon,
  Network,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../types/api';

interface LoginPageProps {
  colorMode: 'light' | 'dark';
  onToggleColorMode: () => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Patient',
    identity: 'PT-894120',
    password: 'password123',
    role: 'ROLE_PATIENT',
    summary: 'Eleanor Vance · IDOR-scoped EHR & billing',
  },
  {
    label: 'Doctor',
    identity: 'dr.julian.vance@metrogeneral.org',
    password: 'password123',
    role: 'ROLE_DOCTOR',
    summary: 'Dr. Sarah Jenkins · Full EHR & orchestration',
  },
  {
    label: 'Billing Staff',
    identity: 'revcycle.jvance@apexcare.org',
    password: 'password123',
    role: 'ROLE_BILLING_STAFF',
    summary: 'Julian Vance · Revenue cycle & 5% tax',
  },
  {
    label: 'Admin',
    identity: 'sec.admin@apexcare.net',
    password: 'password123',
    role: 'ROLE_ADMIN',
    summary: 'Security Admin · Full SOA console',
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
      setErrorMessage('Enter a username, patient ID, or email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(identity.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'Authentication failed. Verify API Gateway (:8080) and Auth Service (:8081) are running.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Center minHeight="100dvh" padding={6}>
      <VStack gap={6} width="100%" maxWidth={1040}>
        <HStack justify="between" align="center" wrap="wrap" gap={3}>
          <HStack gap={2} align="center">
            <Icon icon={Activity} size="md" color="accent" />
            <Heading level={1} weight="bold">
              ApexCare Operations
            </Heading>
            <Token label="SOA v1.0" color="blue" size="sm" />
          </HStack>
          <HStack gap={2} align="center">
            <Button
              label="Swagger UI"
              variant="ghost"
              size="sm"
              href="http://localhost:8080/swagger-ui.html"
            />
            <Button
              label={colorMode === 'light' ? 'Dark' : 'Light'}
              variant="secondary"
              size="sm"
              icon={<Icon icon={colorMode === 'light' ? Moon : Sun} size="sm" />}
              onClick={onToggleColorMode}
            />
          </HStack>
        </HStack>

        <Grid columns={{ minWidth: 340 }} gap={6} align="start">
          <VStack gap={4}>
            <Card padding={6} variant="muted">
              <VStack gap={4}>
                <HStack gap={2} align="center">
                  <StatusDot variant="success" label="Gateway Ready" />
                  <Text type="label" size="sm" color="secondary">
                    Spring Cloud 2023.0.3 · Java 21 · Meta Astryx
                  </Text>
                </HStack>

                <Heading level={2} type="display-3" weight="bold">
                  Clinical Operations &amp; Microservice Command Center
                </Heading>

                <Text color="secondary">
                  Unified healthcare platform orchestrating patient electronic health records,
                  conflict-safe appointment scheduling, legacy SOAP insurance verification, and
                  event-driven Kafka billing through a single JWT-secured API Gateway.
                </Text>

                <Divider />

                <MetadataList columns={2} title="Platform Architecture">
                  <MetadataListItem
                    label="Edge Gateway"
                    icon={<Icon icon={Network} size="sm" color="accent" />}
                  >
                    <Text type="code" size="sm">
                      :8080 (lb:// Eureka)
                    </Text>
                  </MetadataListItem>
                  <MetadataListItem
                    label="Security Layer"
                    icon={<Icon icon={KeyRound} size="sm" color="accent" />}
                  >
                    <Text size="sm">HMAC-SHA256 JWT + IDOR</Text>
                  </MetadataListItem>
                  <MetadataListItem
                    label="SOA Protocols"
                    icon={<Icon icon={FileCode2} size="sm" color="accent" />}
                  >
                    <Text size="sm">REST + SOAP WSDL + Kafka</Text>
                  </MetadataListItem>
                  <MetadataListItem
                    label="Persistence"
                    icon={<Icon icon={Database} size="sm" color="accent" />}
                  >
                    <Text size="sm">PostgreSQL / H2 JPA</Text>
                  </MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>
          </VStack>

          <Card padding={6}>
            <form onSubmit={handleSubmit}>
              <VStack gap={4}>
                <VStack gap={1}>
                  <HStack gap={2} align="center">
                    <Icon icon={ShieldCheck} size="sm" color="accent" />
                    <Heading level={2} weight="semibold">
                      Sign in via JWT Auth Service
                    </Heading>
                  </HStack>
                  <Text type="supporting" color="secondary">
                    Authenticates through API Gateway (:8080) and propagates verified role claims downstream.
                  </Text>
                </VStack>

                {errorMessage ? (
                  <Banner
                    status="error"
                    title="Authentication error"
                    description={errorMessage}
                    onDismiss={() => setErrorMessage(null)}
                  />
                ) : null}

                <TextInput
                  label="Identity (Patient ID, Email, or Role)"
                  value={identity}
                  onChange={setIdentity}
                  placeholder="PT-894120 or dr.julian.vance@metrogeneral.org"
                  isRequired
                  autoComplete="username"
                />

                <TextInput
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="Enter password"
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

                <Divider label="Demo Clinical Roles (password123)" />

                <Grid columns={2} gap={2}>
                  {DEMO_ACCOUNTS.map((acct) => (
                    <Card key={acct.role} padding={3} variant="muted">
                      <VStack gap={2}>
                        <HStack justify="between" align="center">
                          <Text type="label" size="sm">
                            {acct.label}
                          </Text>
                          <Token label={acct.role.replace('ROLE_', '')} size="sm" color="blue" />
                        </HStack>
                        <Text type="supporting" color="secondary" size="2xs">
                          {acct.summary}
                        </Text>
                        <Button
                          label={`Use ${acct.label}`}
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
