import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { MetricReader, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { AppConfig } from './config.js';
import { logger } from './logger.js';

export class Observability {
  private static sdk: NodeSDK | null = null;

  static async initialize(): Promise<void> {
    if (this.sdk) {
      return;
    }

    try {
      const traceExporter = new OTLPTraceExporter({
        url: AppConfig.otel.exporterOtlpEndpoint
          ? `${AppConfig.otel.exporterOtlpEndpoint}/v1/traces`
          : 'http://localhost:4317/v1/traces',
        headers: AppConfig.otel.exporterOtlpHeaders
          ? Object.fromEntries(
              AppConfig.otel.exporterOtlpHeaders.split(',').map((h) => h.split(':'))
            )
          : {},
      });

      const metricExporter = new OTLPMetricExporter({
        url: AppConfig.otel.exporterOtlpEndpoint
          ? `${AppConfig.otel.exporterOtlpEndpoint}/v1/metrics`
          : 'http://localhost:4317/v1/metrics',
        headers: AppConfig.otel.exporterOtlpHeaders
          ? Object.fromEntries(
              AppConfig.otel.exporterOtlpHeaders.split(',').map((h) => h.split(':'))
            )
          : {},
      });

      this.sdk = new NodeSDK({
        resource: new Resource({
          [SemanticResourceAttributes.SERVICE_NAME]: AppConfig.otel.serviceName,
          [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: AppConfig.env,
        }),
        traceExporter,
        metricReader: new PeriodicExportingMetricReader({
          exporter: metricExporter,
          exportIntervalMillis: 5000,
        }),
        instrumentations: [
          getNodeAutoInstrumentations({
            '@opentelemetry/instrumentation-fs': {
              enabled: AppConfig.isDev,
            },
          }),
        ],
      });

      await this.sdk.start();
      logger.info('✅ OpenTelemetry initialized successfully');
    } catch (error) {
      logger.error('❌ Failed to initialize OpenTelemetry:', error);
      throw error;
    }
  }

  static async shutdown(): Promise<void> {
    if (this.sdk) {
      await this.sdk.shutdown();
      logger.info('🔌 OpenTelemetry shutdown complete');
    }
  }
}

export default Observability;
