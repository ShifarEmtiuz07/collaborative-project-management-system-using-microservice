// import { PROJECT_PACKAGE_NAME } from './../../../types/proto/project';
// /**
//  * This is not a production server yet!
//  * This is only a minimal backend to get started.
//  */

// import { Logger } from '@nestjs/common';
// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app/app.module';
// import { MicroserviceOptions, Transport } from '@nestjs/microservices';
// import { join } from 'path';

// async function bootstrap() {
//   const app = await NestFactory.createMicroservice<MicroserviceOptions>(
//     AppModule,
    
//       {
//       transport: Transport.GRPC,
//       options: {
//         package: PROJECT_PACKAGE_NAME,
//         protoPath: join(__dirname, 'proto/project.proto'),
//          url:'localhost:5001',    //'localhost:5001' for local                   //'projects-service:5001', for docker
//       },
//     },
 
  
//   );
//   await app.listen();
//   Logger.log('Project Application is running on gRPC channel');
// }

// bootstrap();




import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { PROJECT_PACKAGE_NAME } from './../../../types/proto/project';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // gRPC microservice
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: PROJECT_PACKAGE_NAME,
      protoPath: join(__dirname, 'proto/project.proto'),
      url: 'localhost:5001', // or 'projects-service:5001' in Docker
    },
  });

  // RabbitMQ microservice
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: ['amqp://localhost:5672'], // or rabbitmq:5672 in Docker
      queue: 'project_queue',
      queueOptions: {
        durable: false,
      },
    },
  });

  await app.startAllMicroservices();
  // await app.listen(3000);

  Logger.log('Project Application is running with gRPC and RabbitMQ');
}

bootstrap();




// import { Logger } from '@nestjs/common';
// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app/app.module';
// import { MicroserviceOptions, Transport } from '@nestjs/microservices';
// import { TASK_PACKAGE_NAME } from 'types/proto/task';
// import { join } from 'path';

// async function bootstrap() {
//   // Create the main microservice with gRPC
//   const app = await NestFactory.createMicroservice<MicroserviceOptions>(
//     AppModule,
//     {
//       transport: Transport.GRPC,
//       options: {
//         package: TASK_PACKAGE_NAME,
//         protoPath: join(__dirname, 'proto/task.proto'),
//         url: 'localhost:5003', // or 'task-service:5003' for Docker
//       },
//     },
//   );

//   // Attach RabbitMQ as an additional microservice
//   app.connectMicroservice<MicroserviceOptions>({
//     transport: Transport.RMQ,
//     options: {
//       urls: ['amqp://localhost:5672'], // or 'amqp://rabbitmq:5672' in Docker
//       queue: 'notification_queue',
//       queueOptions: {
//         durable: false,
//       },
//     },
//   });

//   // Start both protocols
//   await app.startAllMicroservices();
//   Logger.log('Task Application is running with gRPC and RabbitMQ');
// }

// bootstrap();
