import { Controller, Get, Inject, OnModuleInit, Query } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { ActiveUsersRequest, ANALYTICS_PACKAGE_NAME, ANALYTICS_SERVICE_NAME, AnalyticsServiceClient, CompletionRateResponse, Empty } from 'types/proto/analytics';

@Controller('analytics')
export class AnalyticsController implements OnModuleInit  {

     private analyticsService: AnalyticsServiceClient;
        constructor(@Inject(ANALYTICS_PACKAGE_NAME) private client: ClientGrpc) { }
        onModuleInit() {
    
            this.analyticsService = this.client.getService<AnalyticsServiceClient>(ANALYTICS_SERVICE_NAME);
        }


async activeUsers(@Query('hours') hours: string = '24') {
  const request: ActiveUsersRequest = { windowHours: parseInt(hours, 10) || 24 };
  const count = await this.analyticsService.getActiveUsers(request);
  return { count };
}

  @Get('completion-rate')
  async completionRate(request:Empty): Promise<CompletionRateResponse> {
   return  await this.analyticsService.getCompletionRate(request);
    
  }

  @Get('avg-time-seconds')
  async avgTime() {
    const avgSeconds = await this.analyticsService.getAverageTimePerTaskSeconds();
    return { avgSeconds };
  }
}
