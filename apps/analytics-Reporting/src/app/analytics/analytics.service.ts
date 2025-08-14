import { Injectable } from '@nestjs/common';
import { CreateAnalyticsDto } from './dto/create-analytics.dto';
import { UpdateAnalyticsDto } from './dto/update-analytics.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnalyticsEvent } from 'libs/shared-entities/src/lib/analytics-event.entity';
import { CompletionRateResponse } from 'types/proto/analytics';

@Injectable()
export class AnalyticsService {
  // create(createAnalyticsDto: CreateAnalyticsDto) {
  //   return 'This action adds a new analytics';
  // }

  // findAll() {
  //   return `This action returns all analytics`;
  // }

  // findOne(id: number) {
  //   return `This action returns a #${id} analytics`;
  // }

  // update(id: number, updateAnalyticsDto: UpdateAnalyticsDto) {
  //   return `This action updates a #${id} analytics`;
  // }

  // remove(id: number) {
  //   return `This action removes a #${id} analytics`;
  // }

  constructor(
@InjectRepository(AnalyticsEvent)
private readonly analyticsRepo:Repository<AnalyticsEvent>
  ){}


  async getActiveUsers(windowHours = 24): Promise<number> {
    const hours = Math.max(1, Math.min(windowHours, 24 * 30)); // clamp to 30 days
    const { count } = await this.analyticsRepo
      .createQueryBuilder('e')
      .select('COUNT(DISTINCT e.userId)', 'count')
      .where('e.userId IS NOT NULL')
      .andWhere('e.timestamp >= NOW() - INTERVAL :hours HOUR', { hours })
      .getRawOne<{ count: string }>();
    return parseInt(count || '0', 10);
  }

  async getCompletionRate(request): Promise<CompletionRateResponse> {
    const raw = await this.analyticsRepo
      .createQueryBuilder('e')
      .select(
        `SUM(CASE WHEN e."eventType" = 'task_completed' THEN 1 ELSE 0 END)::float / NULLIF(SUM(CASE WHEN e."eventType" = 'task_created' THEN 1 ELSE 0 END), 0) * 100`,
        'rate',
      )
      .getRawOne<{ rate: string | null }>();

      const completionRate=raw?.rate ? parseFloat(raw.rate) : 0;
    return completionRate;
    
    }

  /**
   * Average time from first assignment to first completion per task.
   * If you want "created -> completed", swap to 'task_created'.
   */
  async getAverageTimePerTaskSeconds(): Promise<number | null> {
    // Per task: get min(assigned timestamp) and min(completed timestamp), then avg diff
    const raw = await this.analyticsRepo.query(`
      WITH firsts AS (
        SELECT
          task_id,
          MIN(CASE WHEN event_type = 'task_assigned' THEN timestamp END) AS first_assigned,
          MIN(CASE WHEN event_type = 'task_completed' THEN timestamp END) AS first_completed
        FROM analytics_events
        WHERE task_id IS NOT NULL
        GROUP BY task_id
      )
      SELECT AVG(EXTRACT(EPOCH FROM (first_completed - first_assigned))) AS avg_seconds
      FROM firsts
      WHERE first_assigned IS NOT NULL AND first_completed IS NOT NULL
    `);
    const val = raw?.[0]?.avg_seconds;
    if (val === null || val === undefined) return null;
    return parseFloat(val);
  }
}

