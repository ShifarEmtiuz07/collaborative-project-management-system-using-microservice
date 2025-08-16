/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { ANALYTICS_PACKAGE_NAME } from './../../../types/proto/analytics';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: ANALYTICS_PACKAGE_NAME,
      protoPath: join(__dirname, 'proto/analytics.proto'),
      url: 'localhost:5005', // or 'analytics-service:5005' in Docker
    },
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: ['amqp://localhost:5672'], // or rabbitmq:5672 in Docker
      queue: 'analytics_queue',
      queueOptions: {
        durable: false,
      },
    },
  });

  await app.startAllMicroservices();
  

  Logger.log('Analytics and Reporting service is running with gRPC and RabbitMQ');
}

bootstrap();
