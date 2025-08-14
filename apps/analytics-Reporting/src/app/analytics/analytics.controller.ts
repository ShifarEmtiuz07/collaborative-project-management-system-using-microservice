// import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
// import { AnalyticsService } from './analytics.service';
// import { CreateAnalyticsDto } from './dto/create-analytics.dto';
// import { UpdateAnalyticsDto } from './dto/update-analytics.dto';

// @Controller('analytics')
// export class AnalyticsController {
//   constructor(private readonly analyticsService: AnalyticsService) {}

//   @Post()
//   create(@Body() createAnalyticsDto: CreateAnalyticsDto) {
//     return this.analyticsService.create(createAnalyticsDto);
//   }

//   @Get()
//   findAll() {
//     return this.analyticsService.findAll();
//   }

//   @Get(':id')
//   findOne(@Param('id') id: string) {
//     return this.analyticsService.findOne(+id);
//   }

//   @Patch(':id')
//   update(@Param('id') id: string, @Body() updateAnalyticsDto: UpdateAnalyticsDto) {
//     return this.analyticsService.update(+id, updateAnalyticsDto);
//   }

//   @Delete(':id')
//   remove(@Param('id') id: string) {
//     return this.analyticsService.remove(+id);
//   }
// }



import { Injectable, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';

import { InjectRepository } from '@nestjs/typeorm';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { AnalyticsEvent } from './../../../../../libs/shared-entities/src/lib/analytics-event.entity';
import { AnalyticsService } from './analytics.service';
import { CompletionRateResponse, Empty } from 'types/proto/analytics';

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

@Injectable()
export class AnalyticsController {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository(AnalyticsEvent)
    private readonly repo: Repository<AnalyticsEvent>,
    private readonly analyticsService:AnalyticsService
  ) {}

  /* -------------------- RMQ Consumers (events in) -------------------- */

  // Bind your publishers to send to queue (e.g., 'analytics.events') with routing keys:
  //   'user.login', 'task.created', 'task.assigned', 'task.completed'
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



  async activeUsers(windowHours) {
    const count = await this.analyticsService.getActiveUsers(parseInt(windowHours, 10) || 24);
    return { count };
  }

  
  async completionRate(request:Empty): Promise<CompletionRateResponse>{
    const completionRate: = await this.analyticsService.getCompletionRate(request);
    return { completionRate };
  }

 
  async avgTime() {
    const avgSeconds = await this.analyticsService.getAverageTimePerTaskSeconds();
    return { avgSeconds };
  }
}
