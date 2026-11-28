import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Section } from '@astryxdesign/core/Section';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { FileCode2, KeyRound, Send } from 'lucide-react';
import { StatusTag } from '../components/StatusTag';
import { apiClient, getStoredToken } from '../services/apiClient';
import type { SoapPatientStatus, TokenValidationResponse } from '../types/api';

export function SoaInspectorPage() {
  const [soapPatientId, setSoapPatientId] = useState('u1');
  const [soapResult, setSoapResult] = useState<SoapPatientStatus | null>(null);
  const [wsdlXml, setWsdlXml] = useState<string | null>(null);
  const [tokenClaims, setTokenClaims] = useState<TokenValidationResponse | null>(null);
  const [isLoadingSoap, setIsLoadingSoap] = useState(false);
  const [isLoadingWsdl, setIsLoadingWsdl] = useState(false);
  const [isValidatingJwt, setIsValidatingJwt] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSoapQuery() {
    setErrorMessage(null);
    setIsLoadingSoap(true);
    try {
      const res = await apiClient.querySoapPatientStatus(soapPatientId.trim() || 'u1');
      setSoapResult(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'SOAP call failed.');
    } finally {
      setIsLoadingSoap(false);
    }
  }

  async function handleFetchWsdl() {
    setErrorMessage(null);
    setIsLoadingWsdl(true);
    try {
      const xml = await apiClient.fetchWsdl();
      setWsdlXml(xml);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'WSDL fetch failed.');
    } finally {
      setIsLoadingWsdl(false);
    }
  }

  async function handleValidateJwt() {
    setErrorMessage(null);
    setIsValidatingJwt(true);
    try {
      const claims = await apiClient.validateToken();
      setTokenClaims(claims);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'JWT validation failed.');
    } finally {
      setIsValidatingJwt(false);
    }
  }

  const currentToken = getStoredToken();

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1} weight="bold">
          SOA Protocol &amp; Security Inspector
        </Heading>
        <Text type="supporting" color="secondary">
          Live SOAP XML WSDL client (/ws), JWT Claim Verifier (/api/auth/validate), and OpenAPI Gateway inspection
        </Text>
      </VStack>

      {errorMessage ? (
        <Banner
          status="error"
          title="Protocol error"
          description={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      ) : null}

      <Grid columns={{ minWidth: 360 }} gap={4}>
        <Section padding={4}>
          <VStack gap={4}>
            <Heading level={2} weight="semibold">
              Legacy SOAP Insurance Verification (/ws)
            </Heading>
            <HStack gap={2} align="end" wrap="wrap">
              <TextInput
                label="Patient ID"
                value={soapPatientId}
                onChange={setSoapPatientId}
                placeholder="u1"
                width={200}
              />
              <Button
                label="Send SOAP Envelope"
                variant="primary"
                icon={<Icon icon={Send} size="sm" />}
                isLoading={isLoadingSoap}
                onClick={() => void handleSoapQuery()}
              />
              <Button
                label="Load WSDL"
                variant="secondary"
                icon={<Icon icon={FileCode2} size="sm" />}
                isLoading={isLoadingWsdl}
                onClick={() => void handleFetchWsdl()}
              />
            </HStack>

            {soapResult ? (
              <VStack gap={3}>
                <Card padding={3} variant="muted">
                  <MetadataList columns={2}>
                    <MetadataListItem label="Patient Name">
                      <Text type="label">{soapResult.name}</Text>
                    </MetadataListItem>
                    <MetadataListItem label="SOAP Status">
                      <StatusTag status={soapResult.status} />
                    </MetadataListItem>
                    <MetadataListItem label="Insurance Verified">
                      <StatusTag status={soapResult.insuranceVerified ? 'VERIFIED' : 'UNREGISTERED'} />
                    </MetadataListItem>
                    <MetadataListItem label="Eligibility Code">
                      <Text type="code" size="sm">
                        {soapResult.eligibilityCode}
                      </Text>
                    </MetadataListItem>
                  </MetadataList>
                </Card>

                <CodeBlock
                  title="SOAP 1.1 XML Response"
                  language="xml"
                  size="sm"
                  code={soapResult.rawResponse}
                />
              </VStack>
            ) : null}

            {wsdlXml ? (
              <CodeBlock
                title="GET /ws/patients.wsdl"
                language="xml"
                size="sm"
                code={wsdlXml}
              />
            ) : null}
          </VStack>
        </Section>

        <Section padding={4}>
          <VStack gap={4}>
            <HStack justify="between" align="center">
              <Heading level={2} weight="semibold">
                JWT Token &amp; Claims Verifier
              </Heading>
              <Button
                label="Validate via Auth Service"
                variant="secondary"
                size="sm"
                icon={<Icon icon={KeyRound} size="sm" />}
                isLoading={isValidatingJwt}
                onClick={() => void handleValidateJwt()}
              />
            </HStack>

            {currentToken ? (
              <CodeBlock
                title="Active Bearer Token (Session)"
                language="plaintext"
                size="sm"
                code={currentToken}
              />
            ) : null}

            {tokenClaims ? (
              <VStack gap={3}>
                <Card padding={3} variant="muted">
                  <MetadataList columns={2}>
                    <MetadataListItem label="Signature Status">
                      <StatusTag status={tokenClaims.valid ? 'VERIFIED' : 'ERROR'} />
                    </MetadataListItem>
                    <MetadataListItem label="Role Claim">
                      <StatusTag status={tokenClaims.role} />
                    </MetadataListItem>
                    <MetadataListItem label="User ID">
                      <Text type="code" size="sm">
                        {tokenClaims.userId}
                      </Text>
                    </MetadataListItem>
                    <MetadataListItem label="Subject">
                      <Text type="code" size="sm">
                        {tokenClaims.username}
                      </Text>
                    </MetadataListItem>
                  </MetadataList>
                </Card>
                <CodeBlock
                  title="GET /api/auth/validate Response"
                  language="json"
                  size="sm"
                  code={JSON.stringify(tokenClaims, null, 2)}
                />
              </VStack>
            ) : (
              <Text type="supporting" color="secondary" size="sm">
                Click &quot;Validate via Auth Service&quot; to verify signature integrity, subject, role, and expiration directly against `/api/auth/validate`.
              </Text>
            )}
          </VStack>
        </Section>
      </Grid>
    </VStack>
  );
}
