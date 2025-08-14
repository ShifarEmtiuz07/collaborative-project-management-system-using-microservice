import { Module } from '@nestjs/common';
import { AuthServiceService } from './auth-service.service';
import { AuthController } from './auth-service.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from 'libs/shared-entities/src/lib/user.entity';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { TaskEntity } from 'libs/shared-entities/src/lib/task.entity';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ANALYTICS_SERVICE } from './constants';


@Module({
  imports: [

    ClientsModule.register([
      {
        name: ANALYTICS_SERVICE,
        transport: Transport.RMQ,
        options: {
          urls: ['amqp://localhost:5672'], // or rabbitmq:5672 in Docker
          queue: 'analytics_queue',
          queueOptions: {
            durable: false,
          },
        },
      },
    ]),



    TypeOrmModule.forFeature([UserEntity, TaskEntity]),

    JwtModule.registerAsync({
      imports: [ConfigModule.forRoot()],


      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
      }),
      inject: [ConfigService],
    }),
    HttpModule,],

  controllers: [AuthController],
  providers: [AuthServiceService],
  exports: [JwtModule],
})
export class AuthServiceModule { }
