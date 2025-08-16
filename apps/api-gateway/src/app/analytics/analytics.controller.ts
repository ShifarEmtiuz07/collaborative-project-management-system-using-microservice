import { Controller, Get, Inject, OnModuleInit, Query, UseGuards } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { AuthGuard } from 'libs/common/src/guard/auth.guard';
import { Roles } from 'libs/common/src/guard/roles.decorator';
import { RolesGuard } from 'libs/common/src/guard/roles.guard';
import { firstValueFrom, Observable } from 'rxjs';
import { ActiveUsersRequest, ActiveUsersResponse, ANALYTICS_PACKAGE_NAME, ANALYTICS_SERVICE_NAME, AnalyticsServiceClient, AvgTimePerTaskResponse, CompletionRateResponse, Empty } from 'types/proto/analytics';

@Controller('analytics')
export class AnalyticsController implements OnModuleInit {

  private analyticsService: AnalyticsServiceClient;
  constructor(@Inject(ANALYTICS_PACKAGE_NAME) private client: ClientGrpc) { }
  onModuleInit() {

    this.analyticsService = this.client.getService<AnalyticsServiceClient>(ANALYTICS_SERVICE_NAME);
  }

  @Roles('hr', 'admin','teamLead')
  @UseGuards(RolesGuard)
  @UseGuards(AuthGuard)
  @Get('active-users')
  getActiveUsers(@Query('days') days?: string): Promise<ActiveUsersResponse> {
    const parsedDays = days ? parseInt(days, 10) : undefined;
    return firstValueFrom(
      this.analyticsService.getActiveUsers({ days: parsedDays })
    );
  }





  @Roles('hr', 'admin','teamLead')
  @UseGuards(RolesGuard)
  @UseGuards(AuthGuard)
  @Get('completion-rate')
  async getCompletionRate(request: Empty): Promise<CompletionRateResponse> {
    return await firstValueFrom(this.analyticsService.getCompletionRate(request));

  }

  
  @Roles('hr', 'admin','teamLead')
  @UseGuards(RolesGuard)
  @UseGuards(AuthGuard)
  @Get('avg-time-seconds')
  async getAverageTimePerTask(request: Empty): Promise<AvgTimePerTaskResponse> {
    return await firstValueFrom(this.analyticsService.getAverageTimePerTask(request));

  }
}
