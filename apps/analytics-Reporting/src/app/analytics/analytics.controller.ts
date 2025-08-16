
import { Controller, Injectable, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';

import { InjectRepository } from '@nestjs/typeorm';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { AnalyticsEvent } from './../../../../../libs/shared-entities/src/lib/analytics-event.entity';
import { AnalyticsService } from './analytics.service';
import { ActiveUsersResponse, AnalyticsServiceController, AnalyticsServiceControllerMethods, AvgTimePerTaskResponse, CompletionRateResponse, Empty } from 'types/proto/analytics';

type AnalyticsEventDto = {
  userId?: number | null;
  taskId?: number | null;
  eventType:
    | 'user_login'
    | 'user_request'
    | 'task_created'
    | 'task_assigned'
    | 'task_completed';
  payload?: Record<string, any>;
  timestamp?: string | number | Date;
};

@Controller('analytics')
@AnalyticsServiceControllerMethods()
export class AnalyticsController implements AnalyticsServiceController {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository(AnalyticsEvent)
    private readonly repo: Repository<AnalyticsEvent>,
    private readonly analyticsService:AnalyticsService
  ) {}

  @EventPattern('user.login')
  async onUserLogin(@Payload() data: AnalyticsEventDto) {
    await this.saveEvent({ ...data, eventType: 'user_login' });
  }

  @EventPattern('user.request')
  async onUserRequest(@Payload() data: AnalyticsEventDto) {
    await this.saveEvent({ ...data, eventType: 'user_request' });
  }

  @EventPattern('task.created')
  async onTaskCreated(@Payload() data: AnalyticsEventDto) {
    await this.saveEvent({ ...data, eventType: 'task_created' });
  }

  @EventPattern('task.assigned')
  async onTaskAssigned(@Payload() data: AnalyticsEventDto) {
    await this.saveEvent({ ...data, eventType: 'task_assigned' });
  }

  @EventPattern('task.completed')
  async onTaskCompleted(@Payload() data: AnalyticsEventDto) {
    await this.saveEvent({ ...data, eventType: 'task_completed' });
  }

  private async saveEvent(data: AnalyticsEventDto) {
    const event = this.repo.create({
      userId: data.userId ?? null,
      taskId: data.taskId ?? null,
      eventType: data.eventType,
      payload: data.payload ?? null,
      timestamp: data.timestamp ? new Date(data.timestamp) : undefined,
    });
    await this.repo.save(event);
  }



  async getActiveUsers(days):Promise<ActiveUsersResponse> {
 
    const count=await this.analyticsService.getActiveUsers(days);
       return { count: count.count };
  }

  
  async getCompletionRate(request:Empty): Promise<CompletionRateResponse>{
   return await this.analyticsService.getCompletionRate(request);
     
  }

 
  async getAverageTimePerTask(request:Empty): Promise<AvgTimePerTaskResponse> {
  return await this.analyticsService.getAverageTimePerTask();
   
  }
}
