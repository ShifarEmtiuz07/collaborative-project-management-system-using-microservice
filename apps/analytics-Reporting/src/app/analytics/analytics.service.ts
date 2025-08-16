import { Injectable } from '@nestjs/common';
import { CreateAnalyticsDto } from './dto/create-analytics.dto';
import { UpdateAnalyticsDto } from './dto/update-analytics.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { AnalyticsEvent } from 'libs/shared-entities/src/lib/analytics-event.entity';
import { AvgTimePerTaskResponse, CompletionRateResponse } from 'types/proto/analytics';

@Injectable()
export class AnalyticsService {


  constructor(
@InjectRepository(AnalyticsEvent)
private readonly analyticsRepo:Repository<AnalyticsEvent>
  ){}


async getActiveUsers(days?: number) {
 
  const validDays =  !days || isNaN(days) ? 1 : Math.max(1, Math.min(days, 30));

  const result = await this.analyticsRepo
    .createQueryBuilder('e')
    .select('COUNT(DISTINCT e.userId)', 'count')
    .where('e.userId IS NOT NULL')
    .andWhere('e.timestamp >= NOW() - make_interval(days => :days)', { days: validDays })
    .getRawOne();

  const count = parseInt(result?.count || '0', 10);

  return { count };
}

  async getCompletionRate(request): Promise<CompletionRateResponse> {
    const raw = await this.analyticsRepo
      .createQueryBuilder('e')
      .select(
        `SUM(CASE WHEN e."eventType" = 'task_completed' THEN 1 ELSE 0 END)::float / NULLIF(SUM(CASE WHEN e."eventType" = 'task_created' THEN 1 ELSE 0 END), 0) * 100`,
        'rate',
      )
      .getRawOne<{ rate: string | null }>();

      const completionRate=raw?.rate ? parseFloat(parseFloat(raw.rate).toFixed(2)) : 0;
    return {completionRate};
    
    }



async getAverageTimePerTask(): Promise<AvgTimePerTaskResponse> {

  const events = await this.analyticsRepo.find({
    select: ['taskId', 'eventType', 'timestamp'],
    where: { taskId: Not(IsNull()), eventType: In(['task_assigned', 'task_completed']) },
    order: { timestamp: 'ASC' },
  });

  
  const taskTimes: Record<string, { assigned?: Date; completed?: Date }> = {};
  let totalSeconds = 0;
  let count = 0;

  for (const e of events) {
    const taskId = e.taskId.toString();
    if (!taskTimes[taskId]) taskTimes[taskId] = {};

    if (e.eventType === 'task_assigned' && !taskTimes[taskId].assigned) {
      taskTimes[taskId].assigned = e.timestamp;
    }

    if (e.eventType === 'task_completed' && !taskTimes[taskId].completed) {
      taskTimes[taskId].completed = e.timestamp;
    }

    const t = taskTimes[taskId];
    if (t.assigned && t.completed && !t['_counted']) {
      totalSeconds += (t.completed.getTime() - t.assigned.getTime()) / 1000;
      count += 1;
      t['_counted'] = true; // mark as counted to avoid double counting
    }
  }

  const avgSeconds = count ? parseFloat((totalSeconds / count).toFixed(2)) : 0;
  return { avgSeconds };
}



}

