import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AnalyticsModule } from './analytics/analytics.module';
import { DatabaseModule } from 'libs/common/src/Database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsEvent } from 'libs/shared-entities/src/lib/analytics-event.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AnalyticsEvent]),AnalyticsModule,DatabaseModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}


